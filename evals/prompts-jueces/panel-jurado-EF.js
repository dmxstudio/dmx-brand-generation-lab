export const meta = {
  name: 'jurado-ef-antiruido',
  description: 'Jurado recalibrado (penaliza ruido/exceso) compara A/E/F por marca: ¿E o F superan a A? ¿primitivas (F) > solo-restraint (E), o YAGNI?',
  phases: [
    { title: 'Calidad por marca', detail: '2 jueces rankean A/E/F penalizando ruido' },
    { title: 'Distinción E vs F', detail: '2 jueces: distinción entre marcas en E y en F' },
    { title: 'Síntesis', detail: 'primitivas ¿valen su costo o YAGNI?' },
  ],
}

const OUT = '[REPO]/outputs/experiment'
const str = { type: 'string' }
const int10 = { type: 'integer', minimum: 0, maximum: 10 }
const obj = (p) => ({ type: 'object', additionalProperties: false, required: Object.keys(p), properties: p })
const enumAEF = { type: 'string', enum: ['A', 'E', 'F'] }
const armScore = obj({ clean: int10, brandfit: int10, noise: { type: 'integer', minimum: 0, maximum: 10, description: '0=limpio y editado, 10=ruidoso/exceso de datos — SE PENALIZA' }, overall: int10 })
const QUALITY = obj({ brand: str, A: armScore, E: armScore, F: armScore,
  best: enumAEF, primitivesBeatRestraint: { type: 'boolean', description: 'F (primitivas) es mejor que E (solo restraint)' },
  bestBeatsBaseline: { type: 'boolean', description: 'el mejor (E o F) supera a A, el ganador actual' }, notes: str })
const DIST = obj({ arm: str, distinct: { type: 'boolean' }, score: int10, structuralDivergence: { type: 'boolean' }, sharedGenericMold: { type: 'boolean' }, notes: str })
const SYNTH = obj({
  primitivesVerdict: { type: 'string', enum: ['YAGNI: el restraint bastó', 'valen su costo', 'no concluyente'] },
  bestArmNimbus: enumAEF, bestArmMeridian: enumAEF,
  anythingBeatsA: { type: 'boolean' },
  distinctionE: int10, distinctionF: int10,
  agreesWithLuisAwinsWasNoise: { type: 'boolean', description: 'Luis dijo que A ganó a B/C porque B/C tenían ruido/exceso; ¿el arreglo (restraint) lo confirma — E/F limpios ya no pierden por ruido?' },
  recommendation: str,
  summary: { type: 'string', description: 'honesto para Luis: ¿construir la librería de primitivas o el restraint solo ya resolvía? ¿algún arm listo para cablear?' } })

phase('Calidad por marca')
const quality = await parallel(['nimbus', 'meridian'].map((brand) => () =>
  agent(
    `Eres un DIRECTOR DE ARTE exigente, con criterio de estudio profesional. Te doy TRES versiones de la home de la misma marca (${brand}): A, E, F. Léelas y rankéalas por CALIDAD REAL, con esta rúbrica CRÍTICA: premia RESTRAINT, edición, jerarquía, aire y que se sienta de ESTA marca; PENALIZA FUERTE el ruido — exceso de datos, dashboards/consolas con métricas y tablas de relleno, densidad sin propósito, "wireframe HD". Un sitio limpio, editado y con carácter GANA a uno lleno de cosas. (Contexto: en una ronda previa dos versiones muy densas se sintieron ruidosas y una versión más simple les ganó; no te dejes impresionar por "más secciones/más datos".) Puntúa cada arm en clean/brandfit/noise/overall, elige el mejor, di si F supera a E y si el mejor supera a A. Archivos (Read):\nA: ${OUT}/${brand}-A.html\nE: ${OUT}/${brand}-E.html\nF: ${OUT}/${brand}-F.html`,
    { label: `calidad·${brand}`, phase: 'Calidad por marca', schema: QUALITY },
  ).then((v) => (v ? { brand, ...v } : null))
))

phase('Distinción E vs F')
const dist = await parallel([['E'], ['F']].map(([arm]) => () =>
  agent(
    `Juez de DISTINCIÓN de marca, escéptico. Dos home pages de dos marcas distintas (un café artesanal y un servicio técnico de sistemas de marca). ¿Qué tan distintas son a nivel de ESQUELETO/estructura, no solo color/tipografía? Juzga el código, no la narrativa. Archivos (Read):\nSITIO 1: ${OUT}/nimbus-${arm}.html\nSITIO 2: ${OUT}/meridian-${arm}.html`,
    { label: `distinción·${arm}`, phase: 'Distinción E vs F', schema: DIST },
  ).then((v) => (v ? { arm, ...v } : null))
))

phase('Síntesis')
const bundle = JSON.stringify({ calidad: quality.filter(Boolean), distincion: dist.filter(Boolean) }, null, 2)
const synthesis = await agent(
  `Sintetizador ESCÉPTICO. Experimento: A = contrato base (ganador actual, limpio pero genérico). E = A + gramática derivada + RESTRAINT (regla de edición: ≤5 secciones, aire, prohibido el data-dump). F = E + un vocabulario de PRIMITIVAS de composición DMX (cada sección = una primitiva con restraint incorporado). E y F comparten gramática y restraint; la ÚNICA diferencia es el vocabulario de primitivas. Pregunta central de Luis: ¿las primitivas (F) aportan sobre solo-restraint (E), o son YAGNI (el restraint ya resolvía el ruido)? Y ¿algún arm supera a A? Contexto determinista: A/E/F todos ~20KB, 5 secciones, 0 tablas (el restraint eliminó el exceso de datos que hacía ruidosos a los arms densos previos de 40-51KB). E y F casi idénticos en señales, F un poco más rico en color en Meridian (25 vs 16 tonos).\n\nNO inflames. Responde: veredicto de primitivas (YAGNI o valen), mejor arm por marca, si algo supera a A, distinción E vs F, si se confirma que el ruido era el problema (no la falta de estructura), y la recomendación honesta: ¿vale construir la librería de primitivas, o el restraint como regla basta?\n\nVEREDICTOS:\n${bundle}`,
  { label: 'síntesis', phase: 'Síntesis', schema: SYNTH, effort: 'high' },
)
return { synthesis, calidad: quality.filter(Boolean), distincion: dist.filter(Boolean) }
