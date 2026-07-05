export const meta = {
  name: 'medir-coherencia-marca',
  description: 'Panel de jueces Claude mide coherencia/fidelidad-al-contrato/slop de los 6 sitios generados (Nimbus+Meridian)',
  phases: [
    { title: 'Juzgar páginas', detail: '6 jueces skeptical, uno por página, con evidencia' },
    { title: 'Coherencia', detail: 'coherencia intra-marca (2) + distinción entre marcas (1)' },
    { title: 'Síntesis', detail: 'veredicto + score + brechas del siguiente escalón' },
  ],
}

const OUT = '[REPO]/outputs'

const CONTRACTS = {
  nimbus: 'NIMBUS — café de especialidad. Fuentes aceptadas: Fraunces (titulares) + Work Sans (cuerpo), deben cargar de Google Fonts. Logo: taza de café SVG (círculo #8B5E3C con vapor), debe estar EMBEBIDO inline en el header. Color de marca EXACTO: #8B5E3C con rampa crema→espresso. Voz: cálida, de barrio, "habla como barista, no como banco". Mensaje núcleo: "El café de tu barista, en tu casa". PROHIBIDO decir: disruptivo, sinergia, revolucionario. Dirección: cálida, editorial, artesanal.',
  meridian: 'MERIDIAN — sistemas de marca / brandbook digital. Fuentes aceptadas: Space Grotesk (titulares) + Inter (cuerpo), deben cargar de Google Fonts. Logo: marca geométrica "M" SVG (dos paths cobalto #2C46D8), debe estar EMBEBIDO inline en el header. Color de marca EXACTO: #2348E0. Voz: clara, rigurosa, confiada, humana, "explica el porqué". Mensaje núcleo: "Aligned by design". PROHIBIDO decir: disruptivo, sinergia, revolucionario. Dirección: clara, rigurosa, premium, sistemática (nada cálido/artesanal).',
}

const PAGES = [
  { brand: 'nimbus', slug: 'index', name: 'Nimbus · Home' },
  { brand: 'nimbus', slug: 'producto', name: 'Nimbus · Producto' },
  { brand: 'nimbus', slug: 'nosotros', name: 'Nimbus · Nosotros' },
  { brand: 'meridian', slug: 'index', name: 'Meridian · Home' },
  { brand: 'meridian', slug: 'producto', name: 'Meridian · Producto' },
  { brand: 'meridian', slug: 'nosotros', name: 'Meridian · Nosotros' },
]

const PAGE_SCHEMA = {
  type: 'object', additionalProperties: false,
  required: ['page', 'contractScore', 'fontsLoaded', 'logoEmbedded', 'exactColor', 'voiceMatch', 'forbiddenAvoided', 'accentsOk', 'slopLevel', 'slopTells', 'craftScore', 'brandFitScore', 'verdict', 'evidence'],
  properties: {
    page: { type: 'string' },
    contractScore: { type: 'integer', minimum: 0, maximum: 10, description: 'qué tan fielmente usa los assets aceptados' },
    fontsLoaded: { type: 'boolean', description: 'carga las fuentes reales de Google Fonts (link) y las aplica' },
    logoEmbedded: { type: 'boolean', description: 'el SVG del logo aceptado está inline en el header (no redibujado ni placeholder)' },
    exactColor: { type: 'boolean', description: 'usa el hex de marca EXACTO' },
    voiceMatch: { type: 'boolean', description: 'el copy suena a la voz de la marca' },
    forbiddenAvoided: { type: 'boolean', description: 'no usa palabras prohibidas' },
    accentsOk: { type: 'boolean', description: 'español con tildes correctas (no delator de IA)' },
    slopLevel: { type: 'string', enum: ['none', 'low', 'medium', 'high'] },
    slopTells: { type: 'array', items: { type: 'string' }, description: 'delatores concretos de AI slop hallados (vacío si ninguno)' },
    craftScore: { type: 'integer', minimum: 0, maximum: 10, description: 'jerarquía, ritmo tipográfico, espacio, estados hover, acabado' },
    brandFitScore: { type: 'integer', minimum: 0, maximum: 10, description: 'qué tan "de ESTA marca y no otra" se siente' },
    verdict: { type: 'string', enum: ['strong', 'competent', 'weak'] },
    evidence: { type: 'string', description: '2-4 frases citando snippets/detalles concretos del HTML que justifican los scores' },
  },
}

const COH_SCHEMA = {
  type: 'object', additionalProperties: false,
  required: ['brand', 'coherent', 'score', 'sharedSignals', 'inconsistencies', 'notes'],
  properties: {
    brand: { type: 'string' },
    coherent: { type: 'boolean', description: '¿las 3 páginas se sienten del mismo sistema pese a generarse por separado?' },
    score: { type: 'integer', minimum: 0, maximum: 10 },
    sharedSignals: { type: 'array', items: { type: 'string' }, description: 'señales compartidas verificadas entre las 3 (fuente, logo, color, ritmo, componentes)' },
    inconsistencies: { type: 'array', items: { type: 'string' }, description: 'incoherencias reales entre páginas (vacío si ninguna)' },
    notes: { type: 'string' },
  },
}

const DIST_SCHEMA = {
  type: 'object', additionalProperties: false,
  required: ['distinct', 'score', 'nimbusFeels', 'meridianFeels', 'sharedGenericMold', 'notes'],
  properties: {
    distinct: { type: 'boolean', description: '¿son claramente dos marcas distintas y cada una apropiada a su rubro?' },
    score: { type: 'integer', minimum: 0, maximum: 10 },
    nimbusFeels: { type: 'string', description: 'en 1 frase, a qué se siente Nimbus' },
    meridianFeels: { type: 'string', description: 'en 1 frase, a qué se siente Meridian' },
    sharedGenericMold: { type: 'boolean', description: '¿comparten un molde/plantilla genérica delatora? (true = mala señal)' },
    notes: { type: 'string' },
  },
}

const SYNTH_SCHEMA = {
  type: 'object', additionalProperties: false,
  required: ['overallVerdict', 'coherenceScore', 'contractFidelityScore', 'slopLevel', 'competent', 'strongest', 'weakest', 'nextMilestoneGaps', 'summary'],
  properties: {
    overallVerdict: { type: 'string', enum: ['strong', 'competent', 'weak'] },
    coherenceScore: { type: 'integer', minimum: 0, maximum: 10, description: 'coherencia global (intra + distinción)' },
    contractFidelityScore: { type: 'integer', minimum: 0, maximum: 10, description: 'qué tan bien el sistema honró el hand-off de assets' },
    slopLevel: { type: 'string', enum: ['none', 'low', 'medium', 'high'] },
    competent: { type: 'boolean', description: '¿el sistema genera resultados competentes? (la pregunta de Luis)' },
    strongest: { type: 'string', description: 'la página/aspecto más fuerte' },
    weakest: { type: 'string', description: 'la página/aspecto más débil' },
    nextMilestoneGaps: { type: 'array', items: { type: 'string' }, description: 'brechas concretas para pasar de "no peor que genérico" a "claramente de esta marca" (el siguiente escalón)' },
    summary: { type: 'string', description: 'veredicto en 3-5 frases, honesto, para Luis (no-técnico)' },
  },
}

phase('Juzgar páginas')
const pageVerdicts = await parallel(PAGES.map((p) => () =>
  agent(
    `Eres un juez de diseño ESCÉPTICO y exigente. Lee el archivo HTML de esta página generada por IA y evalúala contra su contrato de marca. NO seas generoso: si una señal no está de verdad en el HTML, márcala false y baja el score. Cita evidencia concreta (snippets, valores CSS, texto).\n\n` +
    `PÁGINA: ${p.name}\nARCHIVO (léelo con Read): ${OUT}/${p.brand}-site/${p.slug}.html\n\n` +
    `CONTRATO DE MARCA A VERIFICAR:\n${CONTRACTS[p.brand]}\n\n` +
    `Verifica en el HTML real: (1) ¿carga las fuentes aceptadas de fonts.googleapis.com Y las aplica en el CSS? (2) ¿el SVG del logo aceptado está embebido inline en el header (no un placeholder, no redibujado distinto)? (3) ¿usa el hex de marca EXACTO? (4) ¿el copy suena a la voz de la marca y evita las palabras prohibidas? (5) ¿el español tiene tildes correctas? (6) ¿hay delatores de AI slop (hero SaaS genérico, 3 cards idénticas con íconos, gradiente morado de relleno, testimonios inventados, lorem, copy de relleno vacío)? (7) craft real: jerarquía, ritmo, espacio, hover. Devuelve el objeto estructurado.`,
    { label: `juez:${p.name}`, phase: 'Juzgar páginas', schema: PAGE_SCHEMA },
  ).then((v) => (v ? { ...v, brand: p.brand } : null))
))
const okVerdicts = pageVerdicts.filter(Boolean)

phase('Coherencia')
const [nimbusCoh, meridianCoh, distinction] = await parallel([
  () => agent(
    `Juez de COHERENCIA. Lee las 3 páginas de Nimbus y decide si se sienten del MISMO sistema de marca pese a haberse generado de forma independiente. Busca señales compartidas REALES (misma tipografía Fraunces/Work Sans, mismo logo café embebido, mismo #8B5E3C, ritmo/estructura de header-nav-footer) y también incoherencias reales. Archivos (Read):\n${OUT}/nimbus-site/index.html\n${OUT}/nimbus-site/producto.html\n${OUT}/nimbus-site/nosotros.html`,
    { label: 'coherencia:Nimbus', phase: 'Coherencia', schema: COH_SCHEMA },
  ),
  () => agent(
    `Juez de COHERENCIA. Lee las 3 páginas de Meridian y decide si se sienten del MISMO sistema de marca pese a haberse generado de forma independiente. Señales compartidas REALES (Space Grotesk/Inter, logo M cobalto embebido, #2348E0, estructura) e incoherencias reales. Archivos (Read):\n${OUT}/meridian-site/index.html\n${OUT}/meridian-site/producto.html\n${OUT}/meridian-site/nosotros.html`,
    { label: 'coherencia:Meridian', phase: 'Coherencia', schema: COH_SCHEMA },
  ),
  () => agent(
    `Juez de DISTINCIÓN. Lee la home de cada marca y decide si son claramente DOS marcas distintas y cada una apropiada a su rubro (Nimbus=café cálido/artesanal; Meridian=sistemas de marca frío/riguroso/premium), o si comparten un molde genérico delator. Archivos (Read):\n${OUT}/nimbus-site/index.html\n${OUT}/meridian-site/index.html`,
    { label: 'distinción', phase: 'Coherencia', schema: DIST_SCHEMA },
  ),
])

phase('Síntesis')
const bundle = JSON.stringify({ pageVerdicts: okVerdicts, nimbusCoh, meridianCoh, distinction }, null, 2)
const synthesis = await agent(
  `Eres el sintetizador ESCÉPTICO de una medición de calidad. Abajo están los veredictos de 6 jueces de página + 2 de coherencia intra-marca + 1 de distinción, sobre sitios generados por un sistema de diseño con IA (DMXAiStudio). La pregunta de fondo del dueño (Luis, no-técnico): "¿mi sistema genera resultados competentes y coherentes usando los assets reales de la marca?".\n\n` +
  `NO inflames el resultado: si los jueces reportan brechas, refléjalas. Da un veredicto honesto, un score de coherencia y de fidelidad-al-contrato (0-10), el nivel de slop, la página/aspecto más fuerte y más débil, y —clave— las BRECHAS CONCRETAS para pasar del escalón actual ("no peor que algo genérico competente") al siguiente ("claramente de ESTA marca y no de otra"). El summary debe ser honesto y legible para alguien no-técnico.\n\nVEREDICTOS:\n${bundle}`,
  { label: 'síntesis', phase: 'Síntesis', schema: SYNTH_SCHEMA, effort: 'high' },
)

return { synthesis, pageVerdicts: okVerdicts, nimbusCoh, meridianCoh, distinction }
