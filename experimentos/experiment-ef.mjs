import { writeFileSync, readFileSync, mkdirSync } from 'node:fs'

const OUT = './outputs'
const BRIDGE = 'http://localhost:5173/api/generate'
mkdirSync(OUT, { recursive: true })

// helpers de color/contrato (idénticos al runner A/B/C)
const hexToHsl=(hex)=>{const m=/^#?([0-9a-f]{6})$/i.exec(hex.trim());if(!m)return null;const n=parseInt(m[1],16),r=((n>>16)&255)/255,g=((n>>8)&255)/255,b=(n&255)/255;const mx=Math.max(r,g,b),mn=Math.min(r,g,b);let h=0,s=0;const l=(mx+mn)/2;if(mx!==mn){const d=mx-mn;s=l>0.5?d/(2-mx-mn):d/(mx+mn);h=(mx===r?(g-b)/d+(g<b?6:0):mx===g?(b-r)/d+2:(r-g)/d+4)*60}return[h,s,l]}
const hslToHex=(h,s,l)=>{l=Math.max(0,Math.min(1,l));const c=(1-Math.abs(2*l-1))*s,x=c*(1-Math.abs(((h/60)%2)-1)),m=l-c/2;const[r,g,b]=h<60?[c,x,0]:h<120?[x,c,0]:h<180?[0,c,x]:h<240?[0,x,c]:h<300?[x,0,c]:[c,0,x];const to=v=>Math.round((v+m)*255).toString(16).padStart(2,'0');return`#${to(r)}${to(g)}${to(b)}`}
const rampTokens=(hex)=>{const hsl=hexToHsl(hex);if(!hsl)return'';const[h,s,base]=hsl;const ramp={'50':0.965,'100':0.92,'200':0.84,'300':0.72,'400':0.6,'500':base,'600':Math.max(0.3,base-0.12),'700':Math.max(0.24,base-0.22),'800':Math.max(0.18,base-0.3),'900':Math.max(0.13,base-0.4)};const t={};for(const k in ramp)t[`--brand-${k}`]=hslToHex(h,s,ramp[k]);return[...Object.entries(t).map(([k,v])=>`  ${k}: ${v};`),`  --brand: ${t['--brand-500']};`,`  --brand-ink: ${t['--brand-700']};`,`  --accent: ${t['--brand-500']};`].join('\n')}
const gfUrl=(fonts)=>`https://fonts.googleapis.com/css2?${fonts.map(f=>`family=${f.replace(/\s+/g,'+')}:wght@400;500;600;700`).join('&')}&display=swap`
const baseContract=(b)=>[`## CONTRATO DE MARCA — ${b.name} (datos aceptados; úsalos EXACTO)`,'','### Fuentes (Google Fonts):',`<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="${gfUrl(b.fonts)}" rel="stylesheet">`,`- Titulares: "${b.display}" · Cuerpo: "${b.text}" · Mono: "${b.mono}"`,'','### Color (tokens/hex EXACTOS):','```css',':root {',rampTokens(b.hex),`  --font-display: '${b.display}', system-ui, sans-serif;`,`  --font-text: '${b.text}', system-ui, sans-serif;`,`  --font-mono: '${b.mono}', ui-monospace, monospace;`,'}','```',`- Color de marca: ${b.hex} · Paleta: ${b.palette}`,'','### Logo (EMBÉBELO inline en el header):',b.logo,'','### Voz:',...b.voice.map(([k,v])=>`- ${k}: ${v}`)].join('\n')

const BRANDS = {
  nimbus:{name:'Nimbus',hex:'#8B5E3C',fonts:['Fraunces','Work Sans','IBM Plex Mono'],display:'Fraunces',text:'Work Sans',mono:'IBM Plex Mono',palette:'Tostado · Crema · Terracota · Espresso · Canela',
    logo:'<svg class="mk" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="15" fill="#8B5E3C"/><g fill="#F5F0E8"><circle cx="16" cy="14" r="2.3"/><circle cx="20" cy="12.4" r="2.9"/><circle cx="24" cy="14" r="2.3"/><rect x="15.8" y="13.6" width="8.4" height="2.8" rx="1.4"/></g><path d="M13.6 20.6h11.8v3.5a4.5 4.5 0 0 1-4.5 4.5h-2.8a4.5 4.5 0 0 1-4.5-4.5z" fill="#F5F0E8"/><path d="M25.4 21.5h1.4a2.4 2.4 0 0 1 0 4.8h-1.4" fill="none" stroke="#F5F0E8" stroke-width="1.7"/></svg>',
    voice:[['Esencia','Calidez artesanal'],['Voz','cálidos, cercanos, de barrio; habla como barista, no como banco'],['PROHIBIDO','disruptivo · sinergia · revolucionario'],['Núcleo','El café de tu barista, en tu casa']],
    business:'Café de especialidad por suscripción, tueste artesanal.', homeSpec:'HOME: la propuesta de la suscripción, qué hace distinto el tueste, y la invitación a probar.',
    primitives:['Section','Split','Stack','EditorialSpread','Bleed','Frame','ProofBand','SlowStack'] },
  meridian:{name:'Meridian',hex:'#2348E0',fonts:['Space Grotesk','Inter','Space Mono'],display:'Space Grotesk',text:'Inter',mono:'Space Mono',palette:'Cobalto · Papel · Tinta · Línea',
    logo:'<svg class="mk" viewBox="0 0 400 400" aria-hidden="true"><path fill="#2348E0" d="M382.551 170 A185 185 0 0 0 230 17.449 L230 124 L170 124 L170 17.449 A185 185 0 0 0 17.449 170 Z"/><path fill="#2348E0" d="M382.551 230 A185 185 0 0 1 17.449 230 Z"/></svg>',
    voice:[['Esencia','Coherencia, hecha simple'],['Voz','claros, confiados, humanos; explica el porqué'],['PROHIBIDO','disruptivo · sinergia · revolucionario'],['Núcleo','Aligned by design']],
    business:'Servicio de sistemas de marca + brandbook digital en vivo.', homeSpec:'HOME: la coherencia de marca como sistema vivo (no un PDF), y las capacidades.',
    primitives:['Section','Split','Stack','TechnicalGrid','ProcessRail','SystemMap','MetricMatrix','StructuredSurface'] },
}

// gramática que ya derivó el sistema (reusada — misma para E y F)
const grammarToText=(g)=>['### GRAMÁTICA DE COMPOSICIÓN (derivada por el sistema — define el esqueleto):',`- Arquetipo: ${g.brand_composition_archetype}`,`- Layout: ${g.layout_behavior.grid} · ${g.layout_behavior.alignment} · densidad ${g.layout_behavior.density} · ritmo ${g.layout_behavior.vertical_rhythm}`,`- Hero PERMITIDO: ${g.hero_strategy.allowed.join(' / ')}`,`- Hero PROHIBIDO: ${g.hero_strategy.forbidden.join(' / ')}`,`- Superficies: ${g.surface_strategy.backgrounds} · bordes ${g.surface_strategy.borders} · profundidad ${g.surface_strategy.depth}`,`- CTA: frecuencia ${g.cta_rhythm.frequency} · estilo ${g.cta_rhythm.style}`].join('\n')

// EL FACTOR COMÚN de E y F: la regla de restraint (ataca directo el "exceso de datos / ruido")
const RESTRAINT = ['### RESTRAINT — regla de edición OBLIGATORIA (define la CALIDAD):',
  '- MÁXIMO 5 secciones. UNA sola idea por sección.',
  '- El AIRE (whitespace) vale más que la densidad. La página debe RESPIRAR.',
  '- PROHIBIDO: volcados de datos; dashboards/consolas con métricas, tablas, logs o estados FALSOS de relleno; tiras de 6 métricas; repetir la misma idea en varias secciones; decoración que no comunica.',
  '- Si una sección no gana su lugar, CÓRTALA. Menos, pero mejor resuelto.',
  '- Prioriza jerarquía tipográfica y espacio por encima de "meter más cosas".'].join('\n')

// vocabulario de primitivas DMX (solo F) — cada primitiva codifica estructura + restraint
const PRIMS = {
  Section:'una región con UN propósito y padding generoso.',
  Split:'dos columnas asimétricas (ej. 5:7), una de contenido y una de apoyo visual; nunca 3+ columnas iguales.',
  Stack:'flujo vertical con ritmo de espaciado consistente; sin cajas.',
  EditorialSpread:'hero tipo portada de revista: titular grande + pieza/imagen a un lado + metadatos como notas editoriales. NO card flotante, NO doble CTA simétrico.',
  Bleed:'una superficie/imagen que sangra a todo el ancho, un respiro visual. Úsala UNA sola vez.',
  Frame:'una pieza enmarcada con mucho aire alrededor, ratio editorial; UNA sola imagen/idea.',
  ProofBand:'prueba por artefacto: UNA cita real o UNA pieza de producto. NO 3 testimonios inventados.',
  SlowStack:'lista/pasos con mucho aire vertical, ritmo lento; máximo 3-4 items.',
  TechnicalGrid:'rejilla modular visible y precisa; UN dato por celda, sin saturar.',
  ProcessRail:'riel de pasos numerados (máx 4), limpio.',
  SystemMap:'UN diagrama/mapa del sistema (nodos y relaciones) claro y con aire; NO un dashboard.',
  MetricMatrix:'máximo 3-4 métricas REALES y grandes con aire; NO strip de 6 métricas falsas.',
  StructuredSurface:'superficie plana estructurada con hairlines; sin sombras decorativas.',
}
const primVocab=(b)=>['### PRIMITIVAS DE COMPOSICIÓN DMX (usa SOLO estas; cada sección = UNA primitiva):',...b.primitives.map(p=>`- ${p}: ${PRIMS[p]}`)].join('\n')

const str={type:'string'}
const obj=(p)=>({type:'object',additionalProperties:false,required:Object.keys(p),properties:p})
const PLAN_E=obj({sections:{type:'array',items:obj({section_type:str,purpose:str})}})
const PLAN_F=obj({sections:{type:'array',items:obj({primitive:str,section_purpose:str})}})

const post=async(prompt,schema)=>{const r=await fetch(BRIDGE,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(schema?{prompt,schema}:{prompt}),signal:AbortSignal.timeout(480000)});return r.json()}
const clean=(h)=>String(h).replace(/^\s*```(?:html)?\s*/i,'').replace(/\s*```\s*$/i,'').trim()
const GENERIC=['centered_gradient','saas_hero','logo_cloud','three_card','three_feature','feature_grid','testimonial','pricing_table']
const obedience=(h)=>({bytes:h.length,hues:new Set((h.match(/#[0-9a-f]{6}/gi)||[]).map(x=>x.toLowerCase())).size,sections:(h.match(/<section/gi)||[]).length,tables:(h.match(/<table/gi)||[]).length,hover:(h.match(/:hover/gi)||[]).length,placeholder:/\bplaceholder\b/i.test(h)})

const OUTPUT_RULES=['','## Requisitos de salida (DUROS):','- Usa el contrato EXACTO (fuentes link, tokens/hex, logo inline, voz). Imágenes: composición CSS diseñada, NUNCA texto "placeholder".',':hover en nav/botones/enlaces. UN HTML autónomo (<!doctype html>…</html>), CSS inline, sin <script>, única URL el link de fuentes. <nav> Inicio/Producto/Nosotros. Responsive. Devuelve SOLO el HTML, sin ```.'].join('\n')

const results={}
for (const key of ['nimbus','meridian']) {
  const b=BRANDS[key]; results[key]={}
  const base=baseContract(b)
  const ctx=`NEGOCIO: ${b.business}`
  let g=null; try{ g=JSON.parse(readFileSync(`${OUT}/${key}-grammar.json`,'utf8')) }catch(e){ console.log(`${key}: sin grammar.json (${e.message})`) }
  const gText=g?grammarToText(g):''

  // —— E: grammar + restraint + section plan libre (≤5), SIN primitivas ——
  console.log(`\n### ${b.name} — E (restraint, sin primitivas)…`)
  let planE=null,rE=['(sin plan)']
  for(let t=0;t<2&&g;t++){ const extra=rE[0]==='(sin plan)'?'':`\nTu plan anterior fue RECHAZADO por: ${rE.join('; ')}. Corrige.`
    try{ const pj=await post(`Propón un PLAN DE SECCIONES para la home de ${b.name} siguiendo la gramática Y el restraint. MÁXIMO 5 secciones, una idea por sección, nada genérico ni de relleno.\n\n${gText}\n\n${RESTRAINT}\n\n${ctx}${extra}\n\nDevuelve el objeto.`,PLAN_E)
      if(!pj.ok){console.log('  planE ERROR',pj.error);break}
      const secs=pj.data.sections||[]; rE=[]; if(secs.length>5)rE.push(`${secs.length} secciones (máx 5)`)
      for(const s of secs){const a=`${s.section_type}`.toLowerCase(); if(GENERIC.some(x=>a.includes(x)))rE.push(`genérica: ${s.section_type}`)}
      if(rE.length===0){planE=pj.data;console.log(`  planE OK (${t+1}): ${secs.map(s=>s.section_type).join(' · ')}`);break}
      console.log(`  planE RECHAZADO (${t+1}): ${rE.join('; ')}`)
    }catch(e){console.log('  planE EXC',e.message);break}
  }
  if(planE)writeFileSync(`${OUT}/${key}-E-plan.json`,JSON.stringify(planE,null,2))
  const pEtext=planE?'### PLAN DE SECCIONES (genera EXACTAMENTE esto, sin agregar más):\n'+planE.sections.map((s,i)=>`${i+1}. ${s.section_type}: ${s.purpose}`).join('\n'):''
  try{ const j=await post([base,'',gText,'',RESTRAINT,'',pEtext,'',ctx,'',`## GENERA la HOME de ${b.name} con RESTRAINT (limpio, con aire):`,b.homeSpec,OUTPUT_RULES].join('\n'))
    if(j.ok){const h=clean(j.data);writeFileSync(`${OUT}/${key}-E.html`,h);results[key].E={...obedience(h),planSecs:planE?planE.sections.length:null};console.log('  E:',JSON.stringify(results[key].E))}else console.log('  E ERROR',j.error)
  }catch(e){console.log('  E EXC',e.message)}

  // —— F: grammar + restraint + section plan de PRIMITIVAS (≤5) ——
  console.log(`### ${b.name} — F (restraint + primitivas)…`)
  let planF=null,rF=['(sin plan)']
  for(let t=0;t<2&&g;t++){ const extra=rF[0]==='(sin plan)'?'':`\nTu plan anterior fue RECHAZADO por: ${rF.join('; ')}. Corrige: usa SOLO las primitivas permitidas.`
    try{ const pj=await post(`Propón un PLAN DE SECCIONES para la home de ${b.name}. Cada sección DEBE usar una de las primitivas de composición permitidas (campo "primitive"). MÁXIMO 5 secciones. Sigue la gramática y el restraint.\n\n${primVocab(b)}\n\n${gText}\n\n${RESTRAINT}\n\n${ctx}${extra}\n\nDevuelve el objeto.`,PLAN_F)
      if(!pj.ok){console.log('  planF ERROR',pj.error);break}
      const secs=pj.data.sections||[]; rF=[]; if(secs.length>5)rF.push(`${secs.length} secciones (máx 5)`)
      for(const s of secs){ if(!b.primitives.includes(s.primitive))rF.push(`primitiva no permitida: ${s.primitive}`) }
      if(rF.length===0){planF=pj.data;console.log(`  planF OK (${t+1}): ${secs.map(s=>s.primitive).join(' · ')}`);break}
      console.log(`  planF RECHAZADO (${t+1}): ${rF.join('; ')}`)
    }catch(e){console.log('  planF EXC',e.message);break}
  }
  if(planF)writeFileSync(`${OUT}/${key}-F-plan.json`,JSON.stringify(planF,null,2))
  const pFtext=planF?'### PLAN DE SECCIONES CON PRIMITIVAS (genera EXACTAMENTE esto, cada sección con su primitiva):\n'+planF.sections.map((s,i)=>`${i+1}. [${s.primitive}] ${s.section_purpose}`).join('\n'):''
  try{ const j=await post([base,'',gText,'',primVocab(b),'',RESTRAINT,'',pFtext,'',ctx,'',`## GENERA la HOME de ${b.name} usando las PRIMITIVAS del plan (limpio, con aire):`,b.homeSpec,OUTPUT_RULES].join('\n'))
    if(j.ok){const h=clean(j.data);writeFileSync(`${OUT}/${key}-F.html`,h);results[key].F={...obedience(h),planSecs:planF?planF.sections.length:null,primsUsed:planF?planF.sections.map(s=>s.primitive):null};console.log('  F:',JSON.stringify(results[key].F))}else console.log('  F ERROR',j.error)
  }catch(e){console.log('  F EXC',e.message)}
}
writeFileSync(`${OUT}/ef-obedience.json`,JSON.stringify(results,null,2))
console.log('\n=== EXPERIMENTO E/F LISTO ===')
console.log(JSON.stringify(results,null,2))
