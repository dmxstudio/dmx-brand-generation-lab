# DMX · Laboratorio de generación de marca con IA

Registro honesto de un experimento del estudio: **¿puede un sistema de IA generar sitios web que se sientan de _cada marca_ —no un molde genérico con dos pinturas— usando solo los datos aceptados del brief al estilo?**

Seis rondas de generación controlada sobre dos marcas de prueba, medidas con paneles de jueces y con ojo humano. Este repo deja constancia del **camino, la tesis y las conclusiones**.

- **Nimbus** — café de especialidad, dirección cálida / editorial / artesanal.
- **Meridian** — servicio de sistemas de marca, dirección técnica / fría / sistemática.

> **Conclusión.** El **contrato de marca** (fuentes + color + logo + voz) fue el control correcto y el win real. Cada capa de máquina estructural encima —gramática de composición, section plan, primitivas— **le quita el alma** al output y lo empuja hacia wireframe/dashboard.
>
> **La distinción de marca no vive en el esqueleto. Vive en el contenido: ilustración, voz, paleta.**

📄 Detalle completo: [`BITACORA.md`](BITACORA.md) · 🔬 versión visual: [`bitacora.html`](bitacora.html)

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

**No construir** (probado que daña o es innecesario) — gramática de composición obligatoria; section-plan con enforcement; librería de primitivas de composición; el "Design OS" enterprise (fine-tuning, matriz BYOM, Figma Code Connect, visual regression, 40 archivos de sistema).

## Estructura del repo

```
README.md                     este resumen
BITACORA.md                   el registro detallado, ronda por ronda
bitacora.html                 la bitácora en versión visual (abrir en navegador)
final/                        los ganadores consolarios (enfoque A)
  nimbus.html · meridian.html
experimentos/
  experiment-abc.mjs          runner de las rondas 0-1 (A/B/C)
  experiment-ef.mjs           runner de la ronda 2 (E/F)
  serve-nocache.py            servidor local para revisar los outputs
  outputs/                    los 10 HTML generados + gramáticas + section plans (JSON)
codigo/
  compileBrandContract.ts     el contrato de marca (el win real)
  codex-bridge.ts             el puente local a Codex CLI (OAuth, reasoning high)
```

## Reproducir

Los runners llaman a un puente local (`codex-bridge.ts`) que ejecuta `codex exec` (Codex CLI, sesión OAuth) con reasoning `high`. Ver [`experimentos/README.md`](experimentos/README.md). Los outputs ya generados están versionados como evidencia.

## Contexto

Producto/prototipo del que salió este experimento: [dmxstudio/dmx-aistudio-prototype](https://github.com/dmxstudio/dmx-aistudio-prototype). Este repo documenta una línea de investigación sobre su motor de generación; el prototipo quedó intacto.
