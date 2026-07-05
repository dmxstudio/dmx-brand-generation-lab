// ─────────────────────────────────────────────────────────────────────────
// EXCERPT DE REFERENCIA — no es ejecutable por sí solo.
// Es la función REAL del producto, extraída de src/lib/bookData.ts del
// prototipo (https://github.com/dmxstudio/dmx-aistudio-prototype). Depende de
// tipos/helpers que NO están en este archivo:
//   BrandSection, buildBookTokens(), buildBookFonts(), buildBookConfig()
// Se incluye para mostrar QUÉ es el "contrato de marca" — el win del ensayo.
//
// ⚠️ GRIETA METODOLÓGICA RECONOCIDA: los experimentos de este repo NO importan
// esta función. Los runners en ../experimentos/ contienen un PORT autónomo de
// esta misma lógica (rampa de color, link de Google Fonts, logo, voz) para
// poder correr sin el prototipo. Validan la IDEA del contrato, no este código
// exacto. Ver ../experimentos/README.md.
// ─────────────────────────────────────────────────────────────────────────

// Google Fonts CSS2 @import URL desde los nombres de fuente declarados (todos del catálogo Google).
function googleFontsUrl(fonts: string[]): string {
  if (!fonts.length) return ''
  const fam = fonts.map((f) => `family=${f.trim().replace(/\s+/g, '+')}:wght@400;500;600;700`).join('&')
  return `https://fonts.googleapis.com/css2?${fam}&display=swap`
}

// EL CONTRATO DE MARCA: reúne los datos ACEPTADOS del pipeline (voz, fuentes reales de Google Fonts,
// tokens de color, logo) en un bloque visible que la generación del sitio debe usar EXACTO. Es lo que
// da coherencia entre páginas generadas de forma independiente: todas reciben el MISMO contrato →
// mismas fuentes cargadas, mismos hex, mismo logo, misma voz. No comparte componentes — comparte datos.
export function compileBrandContract(branding: BrandSection[], projectName: string): string {
  const all = branding.flatMap((s) => s.fields)
  const v = (id: string) => all.find((f) => f.id === id)?.value?.trim() ?? ''
  const gf = googleFontsUrl(buildBookFonts(branding))
  const tokens = buildBookTokens(branding)
  const tokenBlock = Object.entries(tokens).map(([k, val]) => `  ${k}: ${val};`).join('\n')
  const mark = buildBookConfig(branding, projectName).mark
  const paletteRows = (all.find((f) => f.id === 'cd-palette')?.rows ?? []) as Array<Record<string, string>>
  const palette = paletteRows.filter((r) => r.hex).map((r) => `${r.name} ${r.hex}`).join(' · ') || v('cd-palette')
  const L: string[] = [`## CONTRATO DE MARCA — ${projectName} (datos aceptados; úsalos EXACTO, no reinventes)`, '']

  if (gf) {
    L.push('### Fuentes — CÁRGALAS de verdad en el <head> (Google Fonts):',
      `<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="${gf}" rel="stylesheet">`)
    if (v('font-display')) L.push(`- Titulares: "${v('font-display')}"`)
    if (v('font-text')) L.push(`- Cuerpo: "${v('font-text')}"`)
    L.push('')
  }
  if (tokenBlock || v('cd-brand-hex')) {
    L.push('### Color — usa estos tokens/hex EXACTOS:')
    if (tokenBlock) L.push('```css', ':root {', tokenBlock, '}', '```')
    if (v('cd-brand-hex')) L.push(`- Color de marca: ${v('cd-brand-hex')}`)
    if (palette) L.push(`- Paleta nombrada: ${palette}`)
    L.push('')
  }
  if (mark) L.push('### Logo — EMBÉBELO inline tal cual (no lo redibujes) en el header:', mark, '')
  L.push('### Voz — escribe TODO el copy con esta voz:')
  const voice: Array<[string, string]> = [
    ['Esencia', v('bf-essence')], ['Voz', v('vt-voicedef')], ['Tono', v('vt-tonedef')],
    ['Principios', v('vt-principles')], ['PROHIBIDO decir', v('vt-forbidden')], ['Mensaje núcleo', v('msg-core')],
  ]
  for (const [k, val] of voice) if (val) L.push(`- ${k}: ${val}`)
  return L.join('\n')
}

