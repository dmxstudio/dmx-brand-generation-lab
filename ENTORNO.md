# Entorno de la corrida

Los resultados de este repo se generaron con:

- **Node** `v26.4.0`. Los runners **no usan dependencias npm** (solo `fetch`/`fs` nativos), por eso no hay lockfile.
- **Codex CLI** `codex-cli 0.142.5`, autenticado por OAuth ("Sign in with ChatGPT").
- **Modelo:** el que sirve la suscripción de Codex por defecto — el puente no fija un modelo específico.
- **Reasoning:** `model_reasoning_effort=high`, constante en todos los arms (no es variable de confusión).
- **Fecha de la corrida:** 2026-07-05.

## Por qué no es determinista

La generación con un LLM agéntico **no es reproducible bit a bit**: no hay seed, el modelo del proveedor puede cambiar, y `codex exec` toma decisiones distintas entre corridas. Fijar versiones ayuda a la trazabilidad pero **no garantiza** reproducir los mismos HTML ni los mismos scores.

Por eso los outputs (`experimentos/outputs/`) y las salidas de jueces (`evals/salidas-crudas/`) están **versionados como evidencia de una corrida**, no como algo que un `make verify` regenere idéntico. Correr los runners de nuevo produce resultados distintos — esa es una limitación inherente, documentada, no un descuido.
