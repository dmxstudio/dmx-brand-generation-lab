export const meta = {
  name: 'slop-scorecard',
  description: 'Jueces Claude evalúan AI slop y competencia de los sitios Nimbus y Meridian, y sintetizan un scorecard comparativo',
  phases: [
    { title: 'Juzgar', detail: 'un juez crítico por página (7)' },
    { title: 'Sintetizar', detail: 'scorecard comparativo + veredicto' },
  ],
}

const OUT = '[REPO]/outputs'

const NIMBUS = 'Nimbus Coffee: una cafetería de especialidad. Dirección aprobada = CÁLIDA y EDITORIAL (paleta crema/café/verde suave, tipografía serif, sensación de revista boutique, fotografía humana honesta). NO debe verse como SaaS genérico ni frío.'
const MERIDIAN = 'Meridian: servicio de SISTEMAS DE MARCA + brandbook digital (categoría Frontify/Brandpad/standards.site). Dirección = FRÍA, RIGUROSA, PREMIUM y SISTEMÁTICA (acento cobalto #2348E0, tipografía grotesk geométrica, mucho aire, rejilla precisa). NO debe verse cálido, artesanal ni corporativo genérico.'

const PAGES = [
  { file: `${OUT}/nimbus-site/home.html`, brand: 'Nimbus', role: 'Home (landing)', ctx: NIMBUS },
  { file: `${OUT}/nimbus-site/productos.html`, brand: 'Nimbus', role: 'Productos (catálogo)', ctx: NIMBUS },
  { file: `${OUT}/nimbus-site/producto.html`, brand: 'Nimbus', role: 'Producto (detalle)', ctx: NIMBUS },
  { file: `${OUT}/nimbus-site/nosotros.html`, brand: 'Nimbus', role: 'Nosotros (editorial)', ctx: NIMBUS },
  { file: `${OUT}/meridian-site/home.html`, brand: 'Meridian', role: 'Home (landing del servicio)', ctx: MERIDIAN },
  { file: `${OUT}/meridian-site/producto.html`, brand: 'Meridian', role: 'Producto (brandbook digital)', ctx: MERIDIAN },
  { file: `${OUT}/meridian-site/nosotros.html`, brand: 'Meridian', role: 'Nosotros', ctx: MERIDIAN },
]

const JUDGE_SCHEMA = {
  type: 'object', additionalProperties: false,
  required: ['brand', 'page', 'slop_score', 'brand_fit', 'copy_quality', 'craft', 'verdict', 'strengths', 'weaknesses'],
  properties: {
    brand: { type: 'string' }, page: { type: 'string' },
    slop_score: { type: 'number' }, brand_fit: { type: 'number' }, copy_quality: { type: 'number' }, craft: { type: 'number' },
    verdict: { type: 'string', enum: ['competent', 'mediocre', 'slop'] },
    strengths: { type: 'string' }, weaknesses: { type: 'string' },
  },
}

phase('Juzgar')
const verdicts = (await parallel(PAGES.map((p) => () =>
  agent(
    `Eres un crítico de diseño/marca EXIGENTE y adversarial. Lee el archivo HTML: ${p.file}\n\n` +
    `Es la página "${p.role}" de ${p.ctx}\n\n` +
    `Fue generada por IA. Tu trabajo: cazar AI SLOP y medir competencia — sin inflar notas. Analizas el CÓDIGO (no puedes ver el render): juzga por la estructura HTML, el CSS (paleta, tipografía, espaciado, responsive), y el copy.\n\n` +
    `Puntúa 0-10 (10 = mejor):\n` +
    `- slop_score: 10 = CERO slop; 0 = puro AI slop (hero genérico centrado, gradientes de relleno morado/azul, 3 cards idénticas con íconos, lorem, copy de marketing vacío, decoración sin función, emojis de relleno, testimonios falsos).\n` +
    `- brand_fit: ¿el diseño ENCARNA la dirección de esta marca (arriba)? 10 = apropiado y distintivo; 0 = genérico/equivocado (ej. si Nimbus se ve como SaaS frío, o Meridian se ve cálido/artesanal → nota baja).\n` +
    `- copy_quality: ¿copy real, específico y de marca (no relleno genérico)? En español.\n` +
    `- craft: jerarquía, tipografía, espaciado/aire, estructura semántica, responsive, detalle de acabado.\n` +
    `verdict: 'competent' = un estudio de diseño lo podría entregar; 'mediocre' = aceptable pero soso; 'slop' = AI slop genérico.\n` +
    `strengths y weaknesses: 1-2 frases concretas cada una (cita evidencia del código). Sé honesto y crítico.`,
    { schema: JUDGE_SCHEMA, phase: 'Juzgar', label: `juez:${p.brand}·${p.role.split(' ')[0]}` }
  )
))).filter(Boolean)

phase('Sintetizar')
const scorecard = await agent(
  `Tienes ${verdicts.length} veredictos de jueces exigentes sobre DOS sitios generados por el mismo sistema de IA (DMXAiStudio → Codex), para marcas OPUESTAS:\n` +
  `- Nimbus (café de especialidad, dirección cálida/editorial)\n- Meridian (SaaS de sistemas de marca, dirección fría/cobalto/sistemática)\n\n` +
  `Veredictos (JSON):\n${JSON.stringify(verdicts, null, 2)}\n\n` +
  `Produce un SCORECARD comparativo claro y honesto, en español, con:\n` +
  `1. Tabla de promedios por marca (slop_score, brand_fit, copy_quality, craft) y global.\n` +
  `2. DISTINCIÓN: ¿los dos sitios son genuinamente distintos y apropiados a su marca? (Señal clave de competencia: un sistema que produce el MISMO look genérico para marcas opuestas = slop; uno que las diferencia = competente.)\n` +
  `3. Nivel de AI slop general (bajo/medio/alto) con evidencia.\n` +
  `4. VEREDICTO final: ¿el sistema genera resultados COMPETENTES? Sí/No/Con matices, argumentado.\n` +
  `5. Las 2-3 debilidades más comunes a mejorar.\n` +
  `Sé honesto sobre la limitación: los jueces evaluaron CÓDIGO, no el render visual.`,
  { phase: 'Sintetizar', label: 'scorecard' }
)

return { verdicts, scorecard }
