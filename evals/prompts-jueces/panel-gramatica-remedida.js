export const meta = {
  name: 'medir-coherencia-v2',
  description: 'Re-mide coherencia/distinción/slop de los 6 sitios tras agregar la Gramática de Composición por marca (compara vs distinción 6/10)',
  phases: [
    { title: 'Juzgar páginas', detail: '6 jueces skeptical, uno por página' },
    { title: 'Coherencia', detail: 'coherencia intra-marca (2) + distinción entre marcas (1)' },
    { title: 'Síntesis', detail: 'veredicto + comparación vs la medición previa (6/10)' },
  ],
}

const OUT = '[REPO]/outputs'

const CONTRACTS = {
  nimbus: 'NIMBUS — café de especialidad. Fuentes aceptadas (3): Fraunces (titulares) + Work Sans (cuerpo) + IBM Plex Mono (números/etiquetas), deben cargar de Google Fonts. Logo: taza de café SVG (#8B5E3C), embebido inline en el header. Color EXACTO: #8B5E3C con rampa crema→espresso. Voz: cálida, de barrio, "habla como barista, no como banco". Núcleo: "El café de tu barista, en tu casa". PROHIBIDO: disruptivo, sinergia, revolucionario. GRAMÁTICA DE COMPOSICIÓN esperada (estructura editorial): hero ASIMÉTRICO alineado a la izquierda foto-led (nunca centrado), ritmo editorial irregular con banda oscura espresso, esquinas PÍLDORA redondeadas, nav de texto en píldora idéntico en las 3 páginas, footer cálido claro, composición libre sin rejilla técnica.',
  meridian: 'MERIDIAN — sistemas de marca / brandbook digital. Fuentes aceptadas (3): Space Grotesk (titulares) + Inter (cuerpo) + Space Mono (números/etiquetas), deben cargar de Google Fonts. Logo: marca geométrica "M" SVG en cobalto #2348E0 (corregido), embebido inline en el header. Color EXACTO: #2348E0. Voz: clara, rigurosa, "explica el porqué". Núcleo: "Aligned by design". PROHIBIDO: disruptivo, sinergia, revolucionario. GRAMÁTICA DE COMPOSICIÓN esperada (estructura blueprint): hero MODULAR en rejilla (no foto-led, no centrado con gradiente) con panel de sistema vivo, ritmo modular con capítulos NUMERADOS 01-04 en mono y tablas de tokens, esquinas RECTAS (radius 0) en todo, nav modular recto idéntico en las 3 páginas, footer oscuro sistemático, rejilla blueprint.',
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
  required: ['page', 'contractScore', 'fontsLoaded', 'logoEmbedded', 'exactColor', 'voiceMatch', 'forbiddenAvoided', 'accentsOk', 'grammarFollowed', 'slopLevel', 'slopTells', 'craftScore', 'brandFitScore', 'verdict', 'evidence'],
  properties: {
    page: { type: 'string' },
    contractScore: { type: 'integer', minimum: 0, maximum: 10 },
    fontsLoaded: { type: 'boolean' },
    logoEmbedded: { type: 'boolean' },
    exactColor: { type: 'boolean' },
    voiceMatch: { type: 'boolean' },
    forbiddenAvoided: { type: 'boolean' },
    accentsOk: { type: 'boolean' },
    grammarFollowed: { type: 'boolean', description: 'la estructura (hero, esquinas, ritmo, nav) sigue la gramática de composición de la marca' },
    slopLevel: { type: 'string', enum: ['none', 'low', 'medium', 'high'] },
    slopTells: { type: 'array', items: { type: 'string' } },
    craftScore: { type: 'integer', minimum: 0, maximum: 10 },
    brandFitScore: { type: 'integer', minimum: 0, maximum: 10 },
    verdict: { type: 'string', enum: ['strong', 'competent', 'weak'] },
    evidence: { type: 'string', description: '2-4 frases citando snippets/detalles concretos del HTML' },
  },
}

const COH_SCHEMA = {
  type: 'object', additionalProperties: false,
  required: ['brand', 'coherent', 'score', 'sharedSignals', 'inconsistencies', 'notes'],
  properties: {
    brand: { type: 'string' },
    coherent: { type: 'boolean' },
    score: { type: 'integer', minimum: 0, maximum: 10 },
    sharedSignals: { type: 'array', items: { type: 'string' } },
    inconsistencies: { type: 'array', items: { type: 'string' } },
    notes: { type: 'string' },
  },
}

const DIST_SCHEMA = {
  type: 'object', additionalProperties: false,
  required: ['distinct', 'score', 'structuralDivergence', 'nimbusSkeleton', 'meridianSkeleton', 'sharedGenericMold', 'notes'],
  properties: {
    distinct: { type: 'boolean' },
    score: { type: 'integer', minimum: 0, maximum: 10, description: 'qué tan distintas y apropiadas son las dos marcas (el 6/10 previo era el techo)' },
    structuralDivergence: { type: 'boolean', description: '¿la ESTRUCTURA/esqueleto (hero, rejilla, esquinas, ritmo, nav) difiere de verdad entre marcas, no solo color/fuente?' },
    nimbusSkeleton: { type: 'string', description: '1 frase: el esqueleto estructural de Nimbus' },
    meridianSkeleton: { type: 'string', description: '1 frase: el esqueleto estructural de Meridian' },
    sharedGenericMold: { type: 'boolean', description: 'true = malo: comparten plantilla/esqueleto genérico delator' },
    notes: { type: 'string', description: 'compara explícitamente el esqueleto de las dos; ¿siguen siendo "un template con dos pinturas" o ya divergen estructuralmente?' },
  },
}

const SYNTH_SCHEMA = {
  type: 'object', additionalProperties: false,
  required: ['overallVerdict', 'coherenceScore', 'distinctionScore', 'slopLevel', 'competent', 'movedFromMold', 'strongest', 'weakest', 'remainingGaps', 'summary'],
  properties: {
    overallVerdict: { type: 'string', enum: ['strong', 'competent', 'weak'] },
    coherenceScore: { type: 'integer', minimum: 0, maximum: 10 },
    distinctionScore: { type: 'integer', minimum: 0, maximum: 10, description: 'la distinción entre marcas ahora (previo: 6/10)' },
    slopLevel: { type: 'string', enum: ['none', 'low', 'medium', 'high'] },
    competent: { type: 'boolean' },
    movedFromMold: { type: 'boolean', description: '¿el experimento (gramática de composición como datos) movió el sistema de "un template con dos pinturas" hacia esqueletos distintos por marca?' },
    strongest: { type: 'string' },
    weakest: { type: 'string' },
    remainingGaps: { type: 'array', items: { type: 'string' }, description: 'lo que aún falta tras el experimento' },
    summary: { type: 'string', description: 'veredicto honesto en 3-5 frases para Luis (no-técnico): ¿funcionó agregar la gramática de composición como datos? ¿subió la distinción del 6?' },
  },
}

phase('Juzgar páginas')
const pageVerdicts = await parallel(PAGES.map((p) => () =>
  agent(
    `Eres un juez de diseño ESCÉPTICO y exigente. Lee el archivo HTML de esta página generada por IA y evalúala contra su contrato de marca (que ahora incluye una GRAMÁTICA DE COMPOSICIÓN que dicta la ESTRUCTURA). NO seas generoso: si una señal no está de verdad en el HTML, márcala false. Cita evidencia concreta.\n\n` +
    `PÁGINA: ${p.name}\nARCHIVO (léelo con Read): ${OUT}/${p.brand}-site/${p.slug}.html\n\n` +
    `CONTRATO + GRAMÁTICA:\n${CONTRACTS[p.brand]}\n\n` +
    `Verifica: fuentes (3 aceptadas) cargan y aplican; logo embebido inline; hex EXACTO; voz + sin prohibidas; tildes; ¿la ESTRUCTURA sigue la gramática (hero/esquinas/ritmo/nav correctos para la marca)?; slop (incl. texto literal "placeholder", hero SaaS genérico, gradiente morado, 3 cards con íconos, testimonios inventados); craft (jerarquía, ritmo, :hover). Devuelve el objeto.`,
    { label: `juez:${p.name}`, phase: 'Juzgar páginas', schema: PAGE_SCHEMA },
  ).then((v) => (v ? { ...v, brand: p.brand } : null))
))
const okVerdicts = pageVerdicts.filter(Boolean)

phase('Coherencia')
const [nimbusCoh, meridianCoh, distinction] = await parallel([
  () => agent(
    `Juez de COHERENCIA. Lee las 3 páginas de Nimbus y decide si se sienten del MISMO sistema pese a generarse por separado. Señales compartidas REALES (Fraunces/Work Sans, logo café, #8B5E3C, y AHORA estructura editorial compartida: esquinas píldora, nav idéntico, banda espresso) e incoherencias reales entre páginas. Archivos (Read):\n${OUT}/nimbus-site/index.html\n${OUT}/nimbus-site/producto.html\n${OUT}/nimbus-site/nosotros.html`,
    { label: 'coherencia:Nimbus', phase: 'Coherencia', schema: COH_SCHEMA },
  ),
  () => agent(
    `Juez de COHERENCIA. Lee las 3 páginas de Meridian y decide si se sienten del MISMO sistema pese a generarse por separado. Señales compartidas REALES (Space Grotesk/Inter, logo M cobalto, #2348E0, y AHORA estructura blueprint compartida: esquinas rectas, nav idéntico, capítulos numerados, hairlines) e incoherencias reales. Archivos (Read):\n${OUT}/meridian-site/index.html\n${OUT}/meridian-site/producto.html\n${OUT}/meridian-site/nosotros.html`,
    { label: 'coherencia:Meridian', phase: 'Coherencia', schema: COH_SCHEMA },
  ),
  () => agent(
    `Juez de DISTINCIÓN — el test clave. En la medición ANTERIOR las dos marcas sacaron 6/10 en distinción porque, aunque se leían distintas, por debajo eran "un solo template con dos pinturas" (mismo esqueleto: mismo header, mismo hero-grid, mismos labels de nav, misma estructura). Se les agregó una GRAMÁTICA DE COMPOSICIÓN por marca para forzar esqueletos distintos. Lee la home de cada marca y decide RIGUROSAMENTE: ¿la ESTRUCTURA/esqueleto ahora diverge de verdad (Nimbus editorial asimétrico foto-led píldora vs Meridian modular blueprint recto numerado), o siguen compartiendo un molde genérico? Compara el esqueleto, no la pintura. Archivos (Read):\n${OUT}/nimbus-site/index.html\n${OUT}/meridian-site/index.html`,
    { label: 'distinción', phase: 'Coherencia', schema: DIST_SCHEMA },
  ),
])

phase('Síntesis')
const bundle = JSON.stringify({ pageVerdicts: okVerdicts, nimbusCoh, meridianCoh, distinction }, null, 2)
const synthesis = await agent(
  `Sintetizador ESCÉPTICO de un EXPERIMENTO. Hipótesis de Luis: agregar una "Gramática de Composición" por marca AL CONTRATO (como datos aceptados y visibles, SIN componentes) haría que la ESTRUCTURA de cada sitio nazca de la marca, subiendo la distinción entre marcas (que antes era 6/10, techo por ser "un template con dos pinturas"). Abajo están los veredictos de 6 jueces de página + 2 de coherencia intra-marca + 1 de distinción sobre los sitios REGENERADOS con la gramática.\n\n` +
  `NO inflames. Da: veredicto, score de coherencia, score de DISTINCIÓN ahora (compáralo explícitamente con el 6/10 previo), nivel de slop, si el experimento movió el sistema fuera del molde compartido (movedFromMold), lo más fuerte y débil, y las brechas que quedan. El summary debe decirle a Luis, honesto y claro, SI FUNCIONÓ el experimento.\n\nVEREDICTOS:\n${bundle}`,
  { label: 'síntesis', phase: 'Síntesis', schema: SYNTH_SCHEMA, effort: 'high' },
)

return { synthesis, pageVerdicts: okVerdicts, nimbusCoh, meridianCoh, distinction }
