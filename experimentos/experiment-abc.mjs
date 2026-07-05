import { writeFileSync, mkdirSync } from 'node:fs'

const OUT = './outputs'
const BRIDGE = 'http://localhost:5173/api/generate'
mkdirSync(OUT, { recursive: true })

// —— rampa de color exacta (igual que buildBookTokens) ——
const hexToHsl = (hex) => { const m=/^#?([0-9a-f]{6})$/i.exec(hex.trim()); if(!m) return null
  const n=parseInt(m[1],16),r=((n>>16)&255)/255,g=((n>>8)&255)/255,b=(n&255)/255
  const mx=Math.max(r,g,b),mn=Math.min(r,g,b); let h=0,s=0; const l=(mx+mn)/2
  if(mx!==mn){const d=mx-mn; s=l>0.5?d/(2-mx-mn):d/(mx+mn); h=(mx===r?(g-b)/d+(g<b?6:0):mx===g?(b-r)/d+2:(r-g)/d+4)*60} return [h,s,l] }
const hslToHex = (h,s,l)=>{l=Math.max(0,Math.min(1,l)); const c=(1-Math.abs(2*l-1))*s,x=c*(1-Math.abs(((h/60)%2)-1)),m=l-c/2
  const [r,g,b]=h<60?[c,x,0]:h<120?[x,c,0]:h<180?[0,c,x]:h<240?[0,x,c]:h<300?[x,0,c]:[c,0,x]
  const to=v=>Math.round((v+m)*255).toString(16).padStart(2,'0'); return `#${to(r)}${to(g)}${to(b)}` }
const rampTokens = (hex)=>{ const hsl=hexToHsl(hex); if(!hsl) return ''; const [h,s,base]=hsl
  const ramp={'50':0.965,'100':0.92,'200':0.84,'300':0.72,'400':0.6,'500':base,'600':Math.max(0.3,base-0.12),'700':Math.max(0.24,base-0.22),'800':Math.max(0.18,base-0.3),'900':Math.max(0.13,base-0.4)}
  const t={}; for(const k in ramp) t[`--brand-${k}`]=hslToHex(h,s,ramp[k])
  return [...Object.entries(t).map(([k,v])=>`  ${k}: ${v};`),`  --brand: ${t['--brand-500']};`,`  --brand-ink: ${t['--brand-700']};`,`  --accent: ${t['--brand-500']};`].join('\n') }
const gfUrl = (fonts)=>`https://fonts.googleapis.com/css2?${fonts.map(f=>`family=${f.replace(/\s+/g,'+')}:wght@400;500;600;700`).join('&')}&display=swap`

// —— contrato BASE (A): datos aceptados, SIN gramática ——
const baseContract = (b)=>[
  `## CONTRATO DE MARCA — ${b.name} (datos aceptados; úsalos EXACTO)`,'',
  '### Fuentes (Google Fonts — cárgalas en el <head>):',
  `<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="${gfUrl(b.fonts)}" rel="stylesheet">`,
  `- Titulares: "${b.display}" · Cuerpo: "${b.text}" · Mono: "${b.mono}"`,'',
  '### Color (tokens/hex EXACTOS):','```css',':root {',rampTokens(b.hex),
  `  --font-display: '${b.display}', system-ui, sans-serif;`,`  --font-text: '${b.text}', system-ui, sans-serif;`,`  --font-mono: '${b.mono}', ui-monospace, monospace;`,'}','```',
  `- Color de marca: ${b.hex} · Paleta: ${b.palette}`,'',
  '### Logo (EMBÉBELO inline tal cual en el header):',b.logo,'',
  '### Voz (escribe el copy con esta voz):',...b.voice.map(([k,v])=>`- ${k}: ${v}`),
].join('\n')

const BRANDS = {
  nimbus: { name:'Nimbus', hex:'#8B5E3C', fonts:['Fraunces','Work Sans','IBM Plex Mono'], display:'Fraunces', text:'Work Sans', mono:'IBM Plex Mono',
    palette:'Tostado · Crema · Terracota · Espresso · Canela',
    logo:'<svg class="mk" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="15" fill="#8B5E3C"/><g fill="#F5F0E8"><circle cx="16" cy="14" r="2.3"/><circle cx="20" cy="12.4" r="2.9"/><circle cx="24" cy="14" r="2.3"/><rect x="15.8" y="13.6" width="8.4" height="2.8" rx="1.4"/></g><path d="M13.6 20.6h11.8v3.5a4.5 4.5 0 0 1-4.5 4.5h-2.8a4.5 4.5 0 0 1-4.5-4.5z" fill="#F5F0E8"/><path d="M25.4 21.5h1.4a2.4 2.4 0 0 1 0 4.8h-1.4" fill="none" stroke="#F5F0E8" stroke-width="1.7"/></svg>',
    voice:[['Esencia','Calidez artesanal'],['Voz','cálidos, cercanos, de barrio; habla como barista, no como banco'],['PROHIBIDO','disruptivo · sinergia · revolucionario'],['Núcleo','El café de tu barista, en tu casa']],
    business:'Café de especialidad por suscripción, tueste artesanal en tandas pequeñas.',
    styleDirection:'cálida, editorial, artesanal, humana, de barrio; premium sin ser corporativa ni de startup.',
    homeSpec:'HOME (landing): la propuesta de la suscripción, qué hace distinto al tueste, y la invitación a probar.' },
  meridian: { name:'Meridian', hex:'#2348E0', fonts:['Space Grotesk','Inter','Space Mono'], display:'Space Grotesk', text:'Inter', mono:'Space Mono',
    palette:'Cobalto · Papel · Tinta · Línea',
    logo:'<svg class="mk" viewBox="0 0 400 400" aria-hidden="true"><path fill="#2348E0" d="M382.551 170 A185 185 0 0 0 230 17.449 L230 124 L170 124 L170 17.449 A185 185 0 0 0 17.449 170 Z"/><path fill="#2348E0" d="M382.551 230 A185 185 0 0 1 17.449 230 Z"/></svg>',
    voice:[['Esencia','Coherencia, hecha simple'],['Voz','claros, confiados, humanos; explica el porqué'],['PROHIBIDO','disruptivo · sinergia · revolucionario'],['Núcleo','Aligned by design']],
    business:'Servicio de sistemas de marca + brandbook digital en vivo (categoría Frontify/Brandpad).',
    styleDirection:'sistemática, técnica, precisa, premium, rigurosa; se siente como una herramienta de diseño de alto nivel, nada cálida ni artesanal.',
    homeSpec:'HOME (landing): la coherencia de marca como sistema vivo (no un PDF), y las capacidades.' },
}

// —— structured output: la gramática de composición que DERIVA el sistema ——
const str = { type:'string' }
const arr = { type:'array', items:{ type:'string' } }
const obj = (props)=>({ type:'object', additionalProperties:false, required:Object.keys(props), properties:props })
const GRAMMAR_SCHEMA = obj({
  brand_composition_archetype: str,
  layout_behavior: obj({ grid:str, alignment:str, density:str, vertical_rhythm:str }),
  hero_strategy: obj({ allowed:arr, forbidden:arr }),
  section_topology: obj({ preferred_sequence:arr, avoid_sequence:arr }),
  surface_strategy: obj({ backgrounds:str, cards:str, borders:str, depth:str }),
  cta_rhythm: obj({ frequency:str, style:str, avoid:str }),
  rationale: str,
})
const SECTION_PLAN_SCHEMA = obj({
  sections: { type:'array', items: obj({ section_type:str, layout_archetype:str, grammar_rule_applied:str, purpose:str }) },
})

const post = async (prompt, schema)=>{ const r=await fetch(BRIDGE,{method:'POST',headers:{'content-type':'application/json'},
  body:JSON.stringify(schema?{prompt,schema}:{prompt}), signal:AbortSignal.timeout(480000)}); return r.json() }
const clean = (h)=>String(h).replace(/^\s*```(?:html)?\s*/i,'').replace(/\s*```\s*$/i,'').trim()

const grammarToText = (g)=>[
  '### GRAMÁTICA DE COMPOSICIÓN (derivada por el sistema — define el ESQUELETO, síguela):',
  `- Arquetipo: ${g.brand_composition_archetype}`,
  `- Layout: grid ${g.layout_behavior.grid} · alineación ${g.layout_behavior.alignment} · densidad ${g.layout_behavior.density} · ritmo vertical ${g.layout_behavior.vertical_rhythm}`,
  `- Hero PERMITIDO: ${g.hero_strategy.allowed.join(' / ')}`,
  `- Hero PROHIBIDO: ${g.hero_strategy.forbidden.join(' / ')}`,
  `- Secuencia de secciones PREFERIDA: ${g.section_topology.preferred_sequence.join(' → ')}`,
  `- Secuencia a EVITAR: ${g.section_topology.avoid_sequence.join(' → ')}`,
  `- Superficies: fondos ${g.surface_strategy.backgrounds} · tarjetas ${g.surface_strategy.cards} · bordes ${g.surface_strategy.borders} · profundidad ${g.surface_strategy.depth}`,
  `- CTA: frecuencia ${g.cta_rhythm.frequency} · estilo ${g.cta_rhythm.style} · evita ${g.cta_rhythm.avoid}`,
].join('\n')

const OUTPUT_RULES = [
  '','## Requisitos de salida (DUROS):',
  '- Usa el contrato EXACTO: pega el <link> de Google Fonts, tokens/hex exactos en :root, logo SVG inline, copy con la voz.',
  '- Imágenes: NO escribas el texto "placeholder". Composición visual DISEÑADA en CSS (formas/textura de la marca) que funcione como pieza real.',
  '- Estados :hover y transiciones en nav, botones y enlaces (obligatorio).',
  '- UN documento HTML completo autónomo (<!doctype html>…</html>), CSS inline en <style>, sin <script>. Única URL permitida: el <link> de Google Fonts.',
  '- <nav> con Inicio(index.html)/Producto(producto.html)/Nosotros(nosotros.html). Responsive real.',
  '- Devuelve SOLO el HTML. Sin explicaciones. Sin ```.',
].join('\n')

// —— validación determinística del section plan (C): rechaza esqueletos genéricos ——
const GENERIC = ['centered_gradient','saas_hero','hero_headline_subheadline_cta','logo_cloud','three_card','three_feature','feature_grid','testimonial','pricing_table']
const validatePlan = (plan, g)=>{
  const secs = plan.sections || []
  const reasons = []
  if (secs.length < 4) reasons.push(`solo ${secs.length} secciones (mínimo 4)`)
  const forb = (g.hero_strategy.forbidden||[]).map(x=>x.toLowerCase())
  for (const s of secs) {
    const a = `${s.layout_archetype} ${s.section_type}`.toLowerCase()
    if (GENERIC.some(x=>a.includes(x))) reasons.push(`sección genérica: "${s.section_type}/${s.layout_archetype}"`)
    if (forb.some(x=>x && a.includes(x.replace(/\s+/g,'_')))) reasons.push(`usa un hero PROHIBIDO por la gramática: "${s.layout_archetype}"`)
  }
  return reasons
}

const obedience = (h, brand)=>({
  bytes: h.length,
  heroAsim: /grid-template-columns:[^;]*(fr[^;]*fr|minmax)/i.test(h) || /text-align:\s*left/i.test(h),
  heroCenter: /(hero|masthead)[^{]*\{[^}]*text-align:\s*center/i.test(h),
  bgGrid: (h.match(/repeating-linear-gradient/gi)||[]).length,
  pill: (h.match(/border-radius:\s*(999|[1-9][0-9]{2})/gi)||[]).length,
  square: (h.match(/border-radius:\s*0\b/gi)||[]).length,
  hover: (h.match(/:hover/gi)||[]).length,
  placeholder: /\bplaceholder\b/i.test(h),
  hues: new Set((h.match(/#[0-9a-f]{6}/gi)||[]).map(x=>x.toLowerCase())).size,
})

const results = {}
for (const key of ['nimbus','meridian']) {
  const b = BRANDS[key]; results[key] = {}
  const base = baseContract(b)
  const ctx = `NEGOCIO: ${b.business}\nDIRECCIÓN DE ESTILO ACEPTADA: ${b.styleDirection}`

  // 1) DERIVAR la gramática (Codex, desde los adjetivos de estilo — NO se la doy hecha)
  console.log(`\n### ${b.name} — derivando gramática de composición (Codex)…`)
  let g = null
  try {
    const gj = await post(`Eres el compilador de estilo del sistema DMXAiStudio. A partir de estos DATOS DE MARCA ACEPTADOS, DERIVA una gramática de composición que traduzca la dirección de estilo en decisiones ESTRUCTURALES concretas y DISTINTIVAS (no genéricas): arquetipo de composición, comportamiento de layout, estrategia de hero (estructuras permitidas y PROHIBIDAS), topología de secciones (secuencia preferida y a evitar), estrategia de superficies, ritmo de CTA. Debe ser específica a ESTA marca y forzar un ESQUELETO distinto de un sitio genérico. NO inventes la marca; deriva la ESTRUCTURA de la dirección dada.\n\n${ctx}\n\nDevuelve el objeto.`, GRAMMAR_SCHEMA)
    if (gj.ok) { g = gj.data; writeFileSync(`${OUT}/${key}-grammar.json`, JSON.stringify(g,null,2)); console.log(`  arquetipo: ${g.brand_composition_archetype}`) }
    else console.log(`  ERROR gramática: ${gj.error}`)
  } catch(e){ console.log(`  EXC gramática: ${e.message}`) }
  const gText = g ? grammarToText(g) : ''

  // 2) A — sin gramática
  console.log(`### ${b.name} — A (sin gramática)…`)
  try { const j=await post([base,'',ctx,'',`## GENERA la HOME (index.html) de ${b.name}:`,b.homeSpec,OUTPUT_RULES].join('\n'))
    if(j.ok){const h=clean(j.data); writeFileSync(`${OUT}/${key}-A.html`,h); results[key].A=obedience(h,key); console.log('  A:',JSON.stringify(results[key].A))} else console.log('  A ERROR',j.error)
  } catch(e){console.log('  A EXC',e.message)}

  // 3) B — con gramática derivada
  console.log(`### ${b.name} — B (+ gramática)…`)
  try { const j=await post([base,'',gText,'',ctx,'',`## GENERA la HOME (index.html) de ${b.name} SIGUIENDO la gramática:`,b.homeSpec,OUTPUT_RULES].join('\n'))
    if(j.ok){const h=clean(j.data); writeFileSync(`${OUT}/${key}-B.html`,h); results[key].B=obedience(h,key); console.log('  B:',JSON.stringify(results[key].B))} else console.log('  B ERROR',j.error)
  } catch(e){console.log('  B EXC',e.message)}

  // 4) C — con gramática + Section Plan validado antes del HTML
  console.log(`### ${b.name} — C (+ section plan validado)…`)
  let plan=null, planTries=0, planReasons=['(sin plan)']
  while (planTries < 2 && g) {
    planTries++
    const extra = planReasons[0]==='(sin plan)' ? '' : `\nTu plan anterior fue RECHAZADO por: ${planReasons.join('; ')}. Corrige: nada genérico, sigue la gramática.`
    try {
      const pj = await post(`Propón un PLAN DE SECCIONES para la home de ${b.name}, siguiendo esta gramática de composición. Cada sección declara qué regla de la gramática aplica. NADA genérico (nada de hero SaaS centrado, logo cloud, 3 feature cards, testimonials, pricing table). Mínimo 4 secciones.\n\n${gText}\n\n${ctx}${extra}\n\nDevuelve el objeto.`, SECTION_PLAN_SCHEMA)
      if(!pj.ok){console.log('  plan ERROR',pj.error); break}
      planReasons = validatePlan(pj.data, g)
      if(planReasons.length===0){ plan=pj.data; console.log(`  plan APROBADO (intento ${planTries}): ${plan.sections.map(s=>s.section_type).join(' → ')}`); break }
      console.log(`  plan RECHAZADO (intento ${planTries}): ${planReasons.join('; ')}`)
    } catch(e){console.log('  plan EXC',e.message); break}
  }
  if(plan) writeFileSync(`${OUT}/${key}-plan.json`, JSON.stringify(plan,null,2))
  const planText = plan ? '### PLAN DE SECCIONES APROBADO (genera EXACTAMENTE en este orden, cada una con su arquetipo):\n'+plan.sections.map((s,i)=>`${i+1}. ${s.section_type} — ${s.layout_archetype} (${s.grammar_rule_applied}): ${s.purpose}`).join('\n') : ''
  try { const j=await post([base,'',gText,'',planText,'',ctx,'',`## GENERA la HOME (index.html) de ${b.name} siguiendo la gramática Y el plan de secciones EXACTO:`,b.homeSpec,OUTPUT_RULES].join('\n'))
    if(j.ok){const h=clean(j.data); writeFileSync(`${OUT}/${key}-C.html`,h); results[key].C={...obedience(h,key), planApproved: !!plan, planTries}; console.log('  C:',JSON.stringify(results[key].C))} else console.log('  C ERROR',j.error)
  } catch(e){console.log('  C EXC',e.message)}
}

writeFileSync(`${OUT}/obedience.json`, JSON.stringify(results,null,2))
console.log('\n=== EXPERIMENTO A/B/C LISTO ===')
console.log(JSON.stringify(results,null,2))
