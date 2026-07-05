export const meta = {
  name: 'medir-abc-distincion',
  description: 'Mide distinción entre marcas por arm (A/B/C) + estructura intra-marca, para saber si la gramática (derivada por el sistema) y el section plan mejoran de verdad o es ruido',
  phases: [
    { title: 'Distinción por arm', detail: '3 jueces ciegos: comparan Nimbus vs Meridian en A, B y C' },
    { title: 'Estructura intra-marca', detail: '2 jueces: ¿la gramática/plan cambió el esqueleto real vs A?' },
    { title: 'Síntesis', detail: '¿sube A→B→C? ¿enforcement > gramática sola? ¿real o ruido?' },
  ],
}

const OUT = '[REPO]/outputs/experiment'

const str = { type: 'string' }
const int10 = { type: 'integer', minimum: 0, maximum: 10 }
const DIST = { type: 'object', additionalProperties: false,
  required: ['distinct', 'score', 'structuralDivergence', 'siteOneSkeleton', 'siteTwoSkeleton', 'sharedGenericMold', 'evidence'],
  properties: { distinct: { type: 'boolean' }, score: int10, structuralDivergence: { type: 'boolean', description: '¿el ESQUELETO (hero, rejilla, orden de secciones, esquinas, ritmo) difiere de verdad, no solo color/fuente?' },
    siteOneSkeleton: str, siteTwoSkeleton: str, sharedGenericMold: { type: 'boolean', description: 'true = malo: comparten plantilla genérica delatora' }, evidence: str } }
const STRUCT = { type: 'object', additionalProperties: false,
  required: ['brand', 'grammarChangedStructure', 'planAddedValue', 'bestVersion', 'livelinessV1', 'livelinessV2', 'livelinessV3', 'notes'],
  properties: { brand: str,
    grammarChangedStructure: { type: 'boolean', description: '¿la v2 tiene un ESQUELETO realmente distinto de la v1 (no solo copy o justificación narrativa)?' },
    planAddedValue: { type: 'boolean', description: '¿la v3 (con plan de secciones) aporta estructura sobre la v2?' },
    bestVersion: { type: 'string', enum: ['v1', 'v2', 'v3'] },
    livelinessV1: int10, livelinessV2: int10, livelinessV3: int10,
    notes: { type: 'string', description: 'lo clave: ¿la gramática cambió la estructura real o solo la narrativa? ¿ruido entre versiones?' } } }
const SYNTH = { type: 'object', additionalProperties: false,
  required: ['distinctionA', 'distinctionB', 'distinctionC', 'distinctionRises', 'enforcementHelped', 'realNotNoise', 'systemDerivedWorks', 'boringSolved', 'verdict', 'recommendation', 'summary'],
  properties: { distinctionA: int10, distinctionB: int10, distinctionC: int10,
    distinctionRises: { type: 'boolean', description: 'A ≤ B ≤ C (la gramática y el plan suben la distinción)' },
    enforcementHelped: { type: 'boolean', description: 'C (grammar+plan validado) mejora sobre B (grammar sola) — la tesis del doc: datos necesitan enforcement' },
    realNotNoise: { type: 'boolean', description: 'la mejora es atribuible a la gramática, no a ruido del modelo entre corridas' },
    systemDerivedWorks: { type: 'boolean', description: 'la gramática la derivó el sistema (Codex desde adjetivos), sin mano de Claude, y aun así produjo el efecto' },
    boringSolved: { type: 'boolean', description: '¿se movió del "wireframe HD monocromo aburrido" hacia algo con vida?' },
    verdict: { type: 'string', enum: ['grammar-first funciona', 'ayuda pero insuficiente', 'no concluyente'] },
    recommendation: str,
    summary: { type: 'string', description: 'honesto para Luis: ¿A/B/C qué demostró? ¿vale cablearlo al producto?' } } }

phase('Distinción por arm')
// jueces CIEGOS al arm: solo comparan dos homes, no saben si llevan gramática (evita sesgo)
const armFiles = [['A', 'A'], ['B', 'B'], ['C', 'C']]
const dists = await parallel(armFiles.map(([arm]) => () =>
  agent(
    `Juez de DISTINCIÓN de marca, escéptico. Te doy dos home pages generadas por IA de dos marcas distintas (una es un café de especialidad artesanal; la otra, un servicio técnico de sistemas de marca). Decide RIGUROSAMENTE qué tan distintas son a nivel de ESQUELETO/estructura (hero, rejilla, orden y tipo de secciones, esquinas, ritmo, superficies), no solo color/tipografía. ¿Divergen estructuralmente o comparten una plantilla genérica con dos pinturas? Compara el DOM/CSS real, no la narrativa. Archivos (Read):\nSITIO 1: ${OUT}/nimbus-${arm}.html\nSITIO 2: ${OUT}/meridian-${arm}.html`,
    { label: `distinción·${arm}`, phase: 'Distinción por arm', schema: DIST },
  ).then((v) => (v ? { arm, ...v } : null))
))

phase('Estructura intra-marca')
// jueces leen las 3 versiones de UNA marca (v1/v2/v3 = A/B/C) y evalúan si la estructura cambió de verdad
const structs = await parallel(['nimbus', 'meridian'].map((brand) => () =>
  agent(
    `Juez de ESTRUCTURA, escéptico. Te doy tres versiones (v1, v2, v3) de la home de la MISMA marca, generadas con distinto método. Evalúa si el ESQUELETO real cambia entre versiones (hero, orden y tipo de secciones, rejilla, esquinas, densidad, superficies) o si es la misma estructura con distinto copy. La v3 debería tener un plan de secciones más deliberado. Juzga el CÓDIGO, no la justificación narrativa que el sitio pueda dar de sí mismo. También puntúa qué tan "vivo/no-aburrido" se ve cada uno (0-10) — un sitio monocromo tipo wireframe HD puntúa bajo. Archivos (Read):\nv1: ${OUT}/${brand}-A.html\nv2: ${OUT}/${brand}-B.html\nv3: ${OUT}/${brand}-C.html`,
    { label: `estructura·${brand}`, phase: 'Estructura intra-marca', schema: STRUCT },
  ).then((v) => (v ? { brand, ...v } : null))
))

phase('Síntesis')
const OBED = 'Señales deterministas (obediencia estructural) medidas en el código: Nimbus A→B→C rejilla 1/0/2, píldora 2/4/2, tonos 11/13/11, bytes 20k/28k/32k. Meridian A→B→C rejilla 1/1/0, píldora 0/0/0, tonos 13/23/34, bytes 26k/51k/40k. Ambos section plans de C se aprobaron al primer intento sin caer en genérico.'
const bundle = JSON.stringify({ distincionPorArm: dists.filter(Boolean), estructuraIntraMarca: structs.filter(Boolean) }, null, 2)
const synthesis = await agent(
  `Sintetizador ESCÉPTICO de un experimento controlado A/B/C. Diseño: A = contrato de marca base (datos aceptados, sin gramática). B = A + una "gramática de composición" DERIVADA POR EL SISTEMA (Codex la infirió solo de adjetivos de estilo como "cálida" vs "sistemática" — Claude NO la escribió). C = B + un "section plan" que el modelo propone, el sistema VALIDA/rechaza si es genérico, y solo entonces genera HTML (el "IR mínimo" con enforcement).\n\nDos preguntas de fondo de Luis: (1) ¿la gramática como DATOS mejora la distinción estructural entre marcas, y el enforcement (C) mejora sobre la gramática sola (B)? — la tesis del documento: "datos sin validación son solo prompt". (2) ¿funciona SIN la mano de Claude, o sea con la gramática derivada por el sistema?\n\nNO inflames. Con los veredictos de 3 jueces de distinción (uno por arm, ciegos al método) + 2 jueces de estructura intra-marca + las señales deterministas, responde: distinción A/B/C, si sube, si el enforcement ayudó, si es real o ruido, si la derivación-por-sistema funcionó, si se resolvió lo "aburrido/monocromo", el verdicto y la recomendación honesta (¿cablearlo al producto o no?).\n\n${OBED}\n\nVEREDICTOS:\n${bundle}`,
  { label: 'síntesis', phase: 'Síntesis', schema: SYNTH, effort: 'high' },
)

return { synthesis, distincionPorArm: dists.filter(Boolean), estructuraIntraMarca: structs.filter(Boolean) }
