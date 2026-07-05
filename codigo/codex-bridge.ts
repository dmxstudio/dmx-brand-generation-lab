// Codex bridge — dev/internal only.
// The SPA POSTs { prompt, schema? } to /api/generate; we run the studio's local
// Codex CLI (Sign in with ChatGPT) and return its structured output. No API key.
// Market path later: swap runCodex() for an OpenAI API-key call — same request shape.
import { spawn } from 'node:child_process'
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { Plugin } from 'vite'

// ponytail: global serial lock — the Codex "Sign in with ChatGPT" credential is
// single-session (concurrent `codex exec` runs race its token refresh). Serialize every
// call. Upgrade path: a per-key pool once we move to API keys for the market product.
let chain: Promise<unknown> = Promise.resolve()
function serial<T>(fn: () => Promise<T>): Promise<T> {
  const run = chain.then(fn, fn)
  chain = run.catch(() => {})
  return run
}

const PATH_WITH_BREW = `/opt/homebrew/bin:${process.env.PATH || ''}`

// Isolated Codex state for THIS app: its own auth/config/logs/sessions, kept OUT of the shared
// ~/.codex so this project never touches the account, quota-state, or config used elsewhere on
// the machine. Log in once with `CODEX_HOME=<this dir> codex login` — use a DIFFERENT ChatGPT
// account to also isolate the 5h/weekly usage quota.
const CODEX_HOME = process.env.CODEX_BRIDGE_HOME || join(dirname(fileURLToPath(import.meta.url)), '.codex-home')
try { mkdirSync(CODEX_HOME, { recursive: true }) } catch { /* ignore */ }

// Esfuerzo de razonamiento del modelo Codex: minimal | low | medium | high. Override: CODEX_REASONING_EFFORT.
// En 'high' para máxima calidad del sitio + más razonamiento visible (decisión de Luis).
const REASONING_EFFORT = process.env.CODEX_REASONING_EFFORT || 'high'

// Timeout por generación (ms). Alto para páginas de sitio con razonamiento medium. Override: CODEX_BRIDGE_TIMEOUT_MS.
const TIMEOUT_MS = Number(process.env.CODEX_BRIDGE_TIMEOUT_MS) || 420_000

interface CodexResult { text: string; reasoning: string; usage?: unknown }

// Extrae el RAZONAMIENTO (resumen) y el uso de tokens del stream JSONL de `codex exec --json`.
// Robusto a variantes de nombre de campo: prueba text/summary/content y cae a stringify del item.
function parseStream(stdout: string): { reasoning: string; usage?: unknown } {
  const parts: string[] = []
  let usage: unknown
  for (const line of stdout.split('\n')) {
    const s = line.trim()
    if (!s) continue
    try {
      const e = JSON.parse(s) as { type?: string; item?: Record<string, unknown>; usage?: unknown }
      if (e.type === 'item.completed' && e.item && e.item.type === 'reasoning') {
        const it = e.item
        const txt = (typeof it.text === 'string' && it.text) || (typeof it.summary === 'string' && it.summary) ||
          (Array.isArray(it.summary) ? it.summary.filter((x) => typeof x === 'string').join('\n') : '') ||
          (typeof it.content === 'string' ? it.content : '')
        if (txt) parts.push(txt)
      }
      if (e.type === 'turn.completed' && e.usage) usage = e.usage
    } catch { /* línea no-JSON: ignorar */ }
  }
  return { reasoning: parts.join('\n\n'), usage }
}

function runCodex(prompt: string, schema: unknown, timeoutMs = TIMEOUT_MS): Promise<CodexResult> {
  return new Promise((resolve, reject) => {
    const work = mkdtempSync(join(tmpdir(), 'codex-bridge-'))
    const outFile = join(work, 'out.json')
    const args = ['exec', '--json', '--skip-git-repo-check', '--sandbox', 'read-only', '--ephemeral',
      '-c', `model_reasoning_effort=${REASONING_EFFORT}`, '-c', 'model_reasoning_summary=detailed', '-o', outFile]
    if (schema !== undefined) {
      const schemaFile = join(work, 'schema.json')
      writeFileSync(schemaFile, JSON.stringify(schema))
      args.push('--output-schema', schemaFile)
    }
    args.push('-') // prompt comes from stdin (handles long/multiline safely)

    const child = spawn('codex', args, { cwd: work, env: { ...process.env, PATH: PATH_WITH_BREW, CODEX_HOME }, detached: true })
    let stdout = ''
    let stderr = ''
    const cleanup = () => { try { rmSync(work, { recursive: true, force: true }) } catch { /* ignore */ } }
    // Mata el ÁRBOL de procesos: codex deja procesos hijos vivos si solo matas el padre → zombis que
    // drenan cuota y bloquean la sesión única (single-session). detached:true crea un grupo; kill(-pid) mata todo.
    const killTree = () => { try { if (child.pid) process.kill(-child.pid, 'SIGKILL') } catch { try { child.kill('SIGKILL') } catch { /* ya muerto */ } } }
    const timer = setTimeout(() => { killTree(); cleanup(); reject(new Error(`codex timeout tras ${Math.round(timeoutMs / 1000)}s`)) }, timeoutMs)

    child.stdout.on('data', (d) => { stdout += d.toString() })
    child.stderr.on('data', (d) => { stderr += d.toString() })
    child.on('error', (e) => { clearTimeout(timer); cleanup(); reject(e) })
    child.on('close', (code) => {
      clearTimeout(timer)
      if (code !== 0) { cleanup(); return reject(new Error(`codex exit ${code}: ${stderr.slice(-800)}`)) }
      try {
        const text = readFileSync(outFile, 'utf8')
        const { reasoning, usage } = parseStream(stdout)
        resolve({ text, reasoning, usage })
      } catch (e) { reject(e as Error) }
      finally { cleanup() }
    })
    child.stdin.write(prompt)
    child.stdin.end()
  })
}

export function codexBridge(): Plugin {
  return {
    name: 'codex-bridge',
    configureServer(server) {
      server.config.logger.info(`[codex-bridge] CODEX_HOME aislado: ${CODEX_HOME}`)
      server.middlewares.use('/api/generate', (req, res, next) => {
        if (req.method !== 'POST') return next()
        let body = ''
        req.on('data', (c) => { body += c })
        req.on('end', async () => {
          res.setHeader('content-type', 'application/json')
          try {
            const { prompt, schema } = JSON.parse(body || '{}') as { prompt?: string; schema?: unknown }
            if (!prompt || typeof prompt !== 'string') {
              res.statusCode = 400
              return res.end(JSON.stringify({ ok: false, error: 'missing prompt' }))
            }
            const { text, reasoning, usage } = await serial(() => runCodex(prompt, schema))
            let data: unknown = text
            if (schema !== undefined) { try { data = JSON.parse(text) } catch { /* return raw text if not valid JSON */ } }
            res.end(JSON.stringify({ ok: true, data, reasoning, usage }))
          } catch (e) {
            res.statusCode = 500
            res.end(JSON.stringify({ ok: false, error: (e as Error).message }))
          }
        })
      })
    },
  }
}
