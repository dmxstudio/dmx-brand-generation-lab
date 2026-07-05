# Código

Copias de referencia de las dos piezas clave. El código completo del producto vive en el prototipo: [dmxstudio/dmx-aistudio-prototype](https://github.com/dmxstudio/dmx-aistudio-prototype).

## `compileBrandContract.ts`

**El win real.** Ensambla los datos aceptados del brief→estilo en un bloque visible que la generación usa exacto: fuentes reales como `<link>` de Google Fonts, rampa de color derivada del hex de marca, logo SVG inline, y la voz. Es lo que da coherencia entre páginas generadas de forma independiente — todas reciben el mismo contrato. No comparte componentes; comparte datos.

Extraído de `src/lib/bookData.ts` del prototipo.

## `codex-bridge.ts`

El puente local que conecta la app con **Codex CLI por OAuth (no API key)**. Es un middleware de Vite en `/api/generate` que ejecuta `codex exec --json --output-schema` con:

- `model_reasoning_effort=high` + `model_reasoning_summary=detailed` (captura el razonamiento visible).
- `CODEX_HOME` aislado (estado/logs propios; la cuota es de la cuenta que hace login).
- Un lock en serie (la sesión OAuth no admite llamadas concurrentes).
- `spawn(..., { detached:true })` + kill del árbol de procesos al timeout (Codex es agéntico y deja hijos zombi si matas solo al padre).

No contiene credenciales: los tokens viven en `CODEX_HOME` (fuera del repo, en `.gitignore`).

> ⚠️ **Seguridad — dev-only.** El endpoint acepta `prompt`/`schema` arbitrarios y ejecuta `codex exec`. Está bien para uso local interno, pero **como patrón exportable no es seguro**: no tiene autenticación, ni límite de tamaño de body, ni aislamiento del proceso más allá de `CODEX_HOME` + sandbox read-only. No lo expongas en red sin agregar auth, rate-limit y validación de entrada.
