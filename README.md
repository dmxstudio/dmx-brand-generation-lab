# DMX · Laboratorio de generación de marca con IA

Registro honesto de un experimento del estudio: **¿puede un sistema de IA generar sitios web que se sientan de _cada marca_ —no un molde genérico con dos pinturas— usando solo los datos aceptados del brief al estilo?**

Tres rondas metodológicas —cinco variantes (arms **A/B/C/E/F**) sobre dos marcas de prueba— evaluadas con paneles de jueces (agentes de Claude) y con ojo humano. Este repo deja constancia del **camino, la tesis y las conclusiones**.

- **Nimbus** — café de especialidad, dirección cálida / editorial / artesanal.
- **Meridian** — servicio de sistemas de marca, dirección técnica / fría / sistemática.

> **Conclusión.** El **contrato de marca** (fuentes + color + logo + voz) fue el control correcto y el win real. Cada capa de máquina estructural encima —gramática de composición, section plan, primitivas— **le quita el alma** al output y lo empuja hacia wireframe/dashboard.
>
> **La distinción de marca no vive en el esqueleto. Vive en el contenido: ilustración, voz, paleta.**

📄 Detalle completo: [`BITACORA.md`](BITACORA.md) · 🔬 versión visual: [`bitacora.html`](bitacora.html)

---

## Estatus: ensayo honesto, no experimento "probado"

Este repo documenta una **decisión de ingeniería bien razonada**, no un experimento de laboratorio reproducible. Antes de leer los números:

- **Los jueces son agentes de Claude**, no evaluadores humanos ni externos — opiniones de modelo. Prompts, rúbricas y salidas crudas en [`evals/`](evals/). En varios puntos el **ojo humano contradijo al jurado** (el jurado premiaba densidad; el ojo prefería lo limpio).
- **La generación LLM no es determinista** (sin seed). Esto es una corrida.
- **Confusor reconocido:** la gramática de Meridian que derivó el sistema pedía explícitamente "consola / dashboard / tablas" ([`meridian-grammar.json`](experimentos/outputs/meridian-grammar.json)). Que Meridian saliera como dashboard **no prueba** "la estructura mata el alma" — en parte esa gramática pidió un dashboard. La señal se apoya más en Nimbus (gramática editorial), que también empeoró.
- **El "gate" de planes** solo hacía match de strings y **nunca disparó** — no es enforcement probado.
- **Los runners no ejecutan el `compileBrandContract` del producto:** contienen un *port autónomo* de esa lógica para correr sin el prototipo (ver [`experimentos/README.md`](experimentos/README.md)).

Con esas salvedades: alcanza para decir **"decidimos no construir la maquinaria estructural"**, no para decir **"está probado"**.

---

## El problema

El output inicial no usaba los assets de la marca, las páginas internas no eran consistentes entre sí, y no había conexión visible del brief al estilo. Resuelto eso con un contrato de datos, quedó la pregunta de fondo: **¿cómo hacer que cada marca se sienta de sí misma, aunque cada página se genere por separado?**

Cada ronda es un intento de responderla. El reasoning del modelo se mantuvo en `high` y constante en todas — las diferencias vienen del método, no de más cómputo.

## El camino

| Ronda | Qué probamos | Resultado |
|---|---|---|
| **0 · Contrato** | Datos aceptados (fuentes Google, rampa de color, logo SVG, voz) en un contrato visible por página. | ✅ Arregló assets + coherencia (el win real). Pero distinción baja: "un template con dos pinturas". |
| **1 · Gramática (B, C)** | Una gramática de composición por marca, **derivada por el sistema**, + un section plan validado. | Distinción subió (jurado: 3→6→8) **pero** el ojo humano vio ruido: exceso de datos. A ganó. |
| **2 · Restraint vs primitivas (E, F)** | E = regla de edición (≤5 secciones, aire). F = E + vocabulario de primitivas de composición. | Restraint mató el ruido; **primitivas = YAGNI** (F no supera a E). **Ningún arm superó a A.** E = "sin alma"; F = "random". |

Dos aprendizajes de método quedaron registrados:
1. **Los jueces de IA sesgan hacia "más estructura = mejor"** — el sesgo malo cuando el problema es el exceso. Recalibrado para penalizar ruido, el jurado coincidió con el ojo humano.
2. **Enforcement sin evidencia no es enforcement:** el gate que rechazaba planes genéricos nunca disparó, así que su valor quedó sin probar.

## La tesis

Después de tres rondas + ojo humano + jurado recalibrado, la señal es consistente: **el baseline simple (contrato + generación ligera) gana.** El control correcto es el contrato de datos aceptados; la maquinaria estructural encima es over-engineering que estripa el carácter de la marca.

Hay una **tensión real entre alma y distinción estructural**, y el ojo pone el alma arriba. Por eso la distinción debe venir del **contenido** (ilustración, voz, paleta), no del **esqueleto** (layout). Nimbus ya se distingue de Meridian por su CSS-art de café y su voz de barista, no por su estructura.

## Qué construir / qué no

**Construir** — contrato de marca + generación ligera ("estilo-A"); guardarraíles de completitud y adherencia a lineamientos; restraint como regla barata; si se explora, ir por más ilustración/voz/paleta sobre estructura limpia.

**No construir** (que se observó dañino o innecesario) — gramática de composición obligatoria; section-plan con enforcement; librería de primitivas de composición; el "Design OS" enterprise (fine-tuning, matriz BYOM, Figma Code Connect, visual regression, 40 archivos de sistema).

## Estructura del repo

```
README.md                     este resumen
BITACORA.md                   el registro detallado, ronda por ronda
bitacora.html                 la bitácora en versión visual (abrir en navegador)
ENTORNO.md                    versiones (node, Codex CLI, modelo) y por qué no es determinista
final/                        los ganadores consolidados (enfoque A) — solo la HOME; ver final/README.md
  nimbus.html · meridian.html
experimentos/
  experiment-abc.mjs          runner de las rondas 0-1 (A/B/C) — usa un PORT del contrato, no el real
  experiment-ef.mjs           runner de la ronda 2 (E/F)
  serve-nocache.py            servidor local para revisar los outputs
  outputs/                    los 10 HTML generados + gramáticas + section plans (JSON)
evals/                        evidencia auditable de los jueces (prompts, rúbricas, salidas crudas)
codigo/
  compileBrandContract.ts     el contrato de marca del producto (excerpt de referencia)
  codex-bridge.ts             el puente local a Codex CLI (OAuth, reasoning high) — dev-only
```

## Reproducir

Los runners llaman a un puente local (`codex-bridge.ts`) que ejecuta `codex exec` (Codex CLI, sesión OAuth) con reasoning `high`. Ver [`experimentos/README.md`](experimentos/README.md). Los outputs ya generados están versionados como evidencia.

## Contexto

Producto/prototipo del que salió este experimento: [dmxstudio/dmx-aistudio-prototype](https://github.com/dmxstudio/dmx-aistudio-prototype). Este repo documenta una línea de investigación sobre su motor de generación; el prototipo quedó intacto.
