# Experimentos

Runners de las rondas y sus outputs versionados como evidencia.

> ⚠️ **Nota metodológica (grieta reconocida):** estos runners contienen un **port autónomo** de la lógica de `compileBrandContract` (rampa de color, `<link>` de Google Fonts, logo, voz) para poder correr sin el prototipo. **No importan la función real del producto** — ver [`../codigo/compileBrandContract.ts`](../codigo/compileBrandContract.ts). Validan la *idea* del contrato, no su código exacto. Además, la generación LLM **no es determinista** (sin seed): estos outputs son de una corrida, no reproducibles bit a bit. Ver [`../ENTORNO.md`](../ENTORNO.md).

## Los arms

| Arm | Método |
|---|---|
| **A** | Contrato de marca base (fuentes/color/logo/voz). Sin gramática. |
| **B** | A + gramática de composición derivada por el sistema. |
| **C** | B + section plan validado (rechaza planes genéricos antes de generar HTML). |
| **E** | Gramática + restraint (≤5 secciones, una idea por sección, aire > densidad). |
| **F** | E + vocabulario de primitivas de composición (cada sección = una primitiva). |

## Archivos

- `experiment-abc.mjs` — genera A, B, C por marca. Deriva la gramática (Codex), propone y valida el section plan, y mide obediencia estructural (rejilla, esquinas, tonos de color).
- `experiment-ef.mjs` — genera E y F reusando la gramática ya derivada; la única variable entre E y F son las primitivas.
- `serve-nocache.py` — sirve `./outputs` en `:8790` con cabeceras `no-cache` (para revisar sin que el navegador cachee versiones viejas).
- `outputs/` — los 10 HTML generados (`{marca}-{A,B,C,E,F}.html`), las gramáticas que derivó el sistema (`*-grammar.json`), los section plans (`*-plan.json`), y las tablas de obediencia (`obedience.json`, `ef-obedience.json`).

## Reproducir

Los runners hacen `POST` a un puente local (`../codigo/codex-bridge.ts`) montado como middleware de Vite en `/api/generate`, que ejecuta `codex exec` (Codex CLI autenticado por OAuth, "Sign in with ChatGPT") con `model_reasoning_effort=high`. Necesitas el prototipo corriendo con ese puente y una sesión de Codex activa.

```bash
# con el puente vivo en :5173 y una sesión Codex activa:
node experiment-abc.mjs nimbus     # o meridian
node experiment-ef.mjs             # ambas marcas
python3 serve-nocache.py           # revisar en http://localhost:8790
```

Las rutas de salida están como `./outputs` (relativas). Los outputs de la corrida original ya están versionados aquí como evidencia — no hace falta re-generar para leer los resultados.
