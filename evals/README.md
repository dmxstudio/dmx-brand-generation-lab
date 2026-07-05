# evals/ — evidencia auditable de los jueces

Los scores del proyecto (distinción 3→6→8, A = 9/9, "slop bajo", etc.) vienen de **paneles de jueces**. Aquí está la evidencia cruda para que cualquiera los **audite**, no solo confíe. Esta carpeta existe como respuesta directa a una crítica válida: la versión anterior del repo vendía scores sin versionar prompts, rúbricas ni salidas.

## Léelo antes de creer los números

- **Los jueces son agentes de Claude (Opus)** ejecutados como paneles paralelos — **no** evaluadores humanos ni un servicio externo. Son **opiniones de modelo, no verdad**.
- **No hay ground-truth humano etiquetado.** La calibración se hizo cruzando con el ojo del dueño del estudio, que en varios casos **contradijo al jurado**: el jurado premiaba estructura densa/distinta; el ojo prefería lo limpio. Cuando se recalibró la rúbrica para penalizar el ruido, el veredicto cambió — señal de que **el instrumento es maleable**, no un patrón oro.
- **La generación (Codex) no es determinista** y no tiene seed. Reproducir da resultados distintos. Esto son los outputs de **una** corrida.

Por eso la conclusión del repo se enuncia como **"decidimos no construir X"**, no como **"está probado"**.

## Contenido

- `prompts-jueces/` — el script de cada panel: el **prompt exacto** de cada juez, el **JSON Schema** de salida (structured output) y la **rúbrica**. Son scripts de orquestación (formato interno del harness); léelos por el texto de los prompts y los schemas.
- `salidas-crudas/` — el **JSON crudo** que devolvió cada panel: todos los veredictos por juez, con la evidencia que citó (líneas de código, valores CSS).

| Panel | Qué mide | Salida cruda |
|---|---|---|
| `panel-contrato-coherencia` | Fidelidad al contrato, coherencia intra-marca, distinción (=6) | `salida-contrato-coherencia.json` |
| `panel-gramatica-remedida` | Re-medición con gramática (distinción 6→9) | `salida-gramatica-remedida.json` |
| `panel-distincion-ABC` | Distinción por arm A/B/C (3→6→8) | `salida-distincion-ABC.json` |
| `panel-jurado-EF` | Jurado recalibrado A/E/F (A gana 9/9) | `salida-jurado-EF.json` |
| `panel-slop-inicial` | Medición temprana de slop (referencia) | — |

## Limitaciones

1. Jueces = modelo, no humano ni externo. Trátalos como una segunda opinión estructurada, no como prueba.
2. Las métricas deterministas del repo (bytes, hues, sections, hover, esquinas) son **señales débiles** de calidad, no calidad.
3. Rúbrica maleable: cambiarla movió el veredicto. Documentamos ambas versiones (la original y la recalibrada anti-ruido) precisamente por eso.
4. **Los flags crudos no están recalibrados.** Algunas salidas traen booleanos del juez (p.ej. `enforcementHelped: true`) que la narrativa del repo **matiza o contradice** después (el gate nunca disparó, así que no es enforcement probado). Son el veredicto **original** del juez, no la conclusión final del repo — que vive en `README.md` y `BITACORA.md`.
