# Bitácora de experimentos — DMXAiStudio

**Fecha:** 2026-07-05
**Decisión final:** consolidar en **A** (contrato de marca + generación ligera). No construir el pipeline de estructura.
**Motor:** Codex CLI (suscripción, OAuth) vía bridge local · reasoning **high** y constante en TODOS los experimentos (no es variable de confusión).
**Marcas de prueba:** Nimbus (café de especialidad, cálido/editorial) y Meridian (sistemas de marca, técnico/sistemático).

---

## Pregunta que perseguíamos

Partimos de una queja real de Luis sobre el output inicial:
1. No se usaban los assets de la marca (fuentes, logos, color).
2. Las páginas internas no eran consistentes entre sí.
3. No había conexión visible del brief al estilo.

Y luego, una vez resuelto eso, la pregunta de fondo: **¿cómo lograr que cada marca se sienta distinta y "de sí misma", no un molde genérico con dos pinturas?**

---

## Ronda 0 — El contrato de marca (EL WIN REAL)

**Qué:** `compileBrandContract()` — un bloque VISIBLE con los datos aceptados Brief→Estilo: fuentes reales como `<link>` de Google Fonts + tokens `--font-*`, rampa de color exacta desde el hex de marca, logo SVG inline, y la voz. Cada página independiente recibe el MISMO contrato.

**Resultado (jurado, 10 agentes):** las 6 páginas usan de verdad los assets (fuentes cargadas, logo embebido, hex exacto, voz, tildes). Coherencia intra-marca 8/8. Fidelidad al contrato 8/10. Slop bajo.
**Pero:** distinción entre marcas baja — "un template con dos pinturas". Mismo esqueleto, solo cambia color/fuente.

**Veredicto:** ✅ El contrato arregló la queja original (assets + coherencia). Este fue el verdadero win, y es lo que sostiene "A".

Arreglos baratos aplicados de paso: nombrar la fuente mono en el contrato, eliminar el texto "placeholder", forzar estados `:hover`, corregir el hex del logo de Meridian (#2C46D8 → #2348E0).

---

## Ronda 1 — Gramática de composición (B, C)

**Hipótesis:** si el gap es estructural, agregar una "gramática de composición" por marca (arquetipo de hero, ritmo de secciones, superficies, esquinas) subiría la distinción. La gramática la **derivó el sistema** (Codex, desde adjetivos de estilo) — no fue escrita a mano.

- **B** = contrato + gramática derivada.
- **C** = B + un "section plan" que el modelo propone, el sistema valida/rechaza si es genérico, y solo entonces genera HTML.

**Resultado (jurado ciego):** distinción **A=3 → B=6 → C=8**, monótona en las 2 marcas. Verificado en el código (Nimbus todo redondo vs Meridian `border-radius:0`, capítulos numerados). `systemDerivedWorks: true` (funcionó sin mano de Claude). Meridian: tonos de color 13→23→34 (menos monocromo).

**Dos asteriscos honestos (los halló la síntesis sola):**
1. El **gate de rechazo nunca disparó** (ambos planes pasaron al primer intento). La mejora B→C es "existe un plan y el HTML lo sigue", NO "el gate atajó un genérico". El enforcement no quedó probado en datos.
2. Techo 8/10, no 10: las 3 armas comparten ADN generador (rampa de tokens, header sticky). La gramática diversifica el cuerpo, no el genoma.

**Veredicto de Luis (con los ojos):** ❌ **A gana.** B y C tienen "exceso de datos, se percibe como ruido, visualmente no suman". El jurado premió la distinción; el ojo de Luis vio que la distinción vino a costa de la calidad.

**Lección de método:** los jueces de IA tienen sesgo a "más estructura = mejor" — justo el sesgo malo cuando el problema es el exceso.

---

## Ronda 2 — Restraint vs Primitivas (E, F)

**Hipótesis:** ¿el arreglo del ruido son las **primitivas de composición** (la tesis del doc), o basta con **restraint** (una regla de edición)? Experimento controlado: la única variable entre E y F son las primitivas (misma gramática, mismo restraint).

- **E** = gramática + **restraint** (≤5 secciones, una idea por sección, aire > densidad, prohibido el data-dump). Sin primitivas.
- **F** = E + vocabulario de **primitivas DMX** (EditorialSpread/Bleed/Frame/ProofBand para Nimbus; TechnicalGrid/ProcessRail/SystemMap/MetricMatrix para Meridian), cada sección = una primitiva.

**Resultado determinista:** el restraint **mató el ruido** — Meridian pasó de 51KB (C) a 20KB (E/F), 0 tablas, 5 secciones. E y F casi idénticos en señales.

**Resultado (jurado recalibrado, penaliza ruido):**

| overall /10 | A | E | F |
|---|---|---|---|
| Nimbus | **9** | 5 | 6 |
| Meridian | **9** | 6 | 5 |

- **Primitivas = YAGNI.** F no supera a E de forma consistente. No construir la librería.
- **Ningún arm supera a A.** El restraint quitó el ruido y **aun así E/F perdieron.**

**Veredicto de Luis (con los ojos):**
- **E:** "estructura mucho más profesional, pero pierde todo el uniqueness de la marca, no respeta lineamientos de estilo, a media página se queda incompleta. **No tiene alma.**"
- **F:** "random, no sirve."

**Hallazgo clave:** el ruido no era el único problema. Incluso limpios, E/F se leen como **chrome de UI simulada** (matrices, token-rows, system-maps, dashboards), no como sitio de marca **diseñado**. Lo que hace ganar a A no es solo "menos datos" — es **prosa con voz de marca + ilustración CSS editorial**, no chrome técnico.

---

## Limitaciones y confusores

Este registro es un **ensayo honesto, no un experimento reproducible**. Las salvedades, explícitas:

1. **Jueces = modelo, no humano.** Los paneles son agentes de Claude (Opus): opiniones estructuradas, no ground-truth. Prompts y salidas crudas en [`evals/`](evals/). El ojo humano contradijo al jurado varias veces; recalibrar la rúbrica para penalizar ruido cambió el veredicto — el instrumento es maleable.
2. **No determinista.** La generación (Codex, sin seed) no se reproduce idéntica. `ENTORNO.md` fija versiones, no resultados.
3. **Confusor en Meridian.** La gramática que derivó el sistema pedía explícitamente "consola / dashboard / tokens / tablas" (`experimentos/outputs/meridian-grammar.json`). Que Meridian saliera como dashboard **no prueba** "la estructura mata el alma"; en parte, esa gramática pidió un dashboard. La señal se apoya más en Nimbus, cuya gramática editorial también empeoró el resultado.
4. **El "gate" no es enforcement.** El validador del section plan solo hacía match de strings genéricos y **nunca disparó** (ambos planes pasaron al primer intento). Su valor quedó sin probar; llamarlo "enforcement" sobrevende.
5. **Los runners no ejecutan el contrato real.** Contienen un *port autónomo* de la lógica de `compileBrandContract` (para correr sin el prototipo). Para un repo cuya tesis es "el contrato es el producto", es una grieta reconocida: los experimentos validan la **idea** del contrato, no el código exacto del producto.
6. **Métricas mecánicas ≠ calidad.** bytes, hues, sections, hover son señales débiles. La conclusión descansa sobre todo en el ojo humano.

Por eso la conclusión se enuncia como **decisión ("no construir")**, no como prueba.

---

## Conclusión

1. **El contrato de marca (assets + voz) fue el control correcto.** Ese es el producto. Lo demás fue over-engineering.
2. **Cada capa de máquina estructural (gramática → plan → primitivas) le quita el alma** y empuja el output hacia wireframe/dashboard. Señal consistente en 3 rondas + el ojo de Luis + jurado recalibrado (con las salvedades de arriba).
3. **Tensión alma vs distinción estructural.** El ojo pone el alma arriba → **la distinción debe venir del CONTENIDO** (ilustración, voz, paleta), **no del esqueleto**. A ya distingue por su CSS-art de café + voz de barista, no por su layout.

### Qué construir
- Estilo-A: contrato de marca (fuentes/color/logo/voz) + generación ligera.
- Guardarraíles: garantizar que la página no salga incompleta y que respete los lineamientos de estilo.
- Restraint como regla barata (útil como límite, insuficiente como palanca).

### Qué NO construir (que se observó dañino o innecesario)
- ❌ Gramática de composición como capa obligatoria.
- ❌ Section-plan con enforcement (el gate nunca se probó necesario).
- ❌ Librería de primitivas de composición (YAGNI confirmado).
- ❌ El "Design OS" enterprise (fine-tuning, matriz BYOM, Figma Code Connect, visual regression, 40 archivos).

### Dirección futura (si se retoma)
Ir por el **contenido, no la estructura**: más ilustración + voz + riqueza de paleta sobre la estructura limpia de A. Distinción por contenido.

---

## Reproducir

- Bridge: `dmx-aistudio-prototype/codex-bridge.ts` (middleware Vite en `/api/generate`), reasoning `high` (`CODEX_REASONING_EFFORT`).
- Runners: `scratchpad/experiment-abc.mjs` (A/B/C) y `scratchpad/experiment-ef.mjs` (E/F).
- Contrato: `src/lib/bookData.ts` → `compileBrandContract()`; cableado en `src/screens/Visualizer.tsx`.
- Servidor de salida (no-cache): `scratchpad/serve-nocache.py` en :8790.

## Archivos de salida

- `outputs/experiment/{nimbus,meridian}-{A,B,C,E,F}.html` — las 10 páginas generadas.
- `outputs/experiment/{nimbus,meridian}-grammar.json` — gramáticas que derivó el sistema (visibles).
- `outputs/experiment/{nimbus,meridian}-{E,F}-plan.json` — section plans.
- **Ganador consolidado:** `nimbus-A.html` y `meridian-A.html`.
