# spark-meter

[English](README.md) · **Español**

Mod para Claude Code que dibuja una franja encima del prompt con **Clawd**, el muñeco de Claude, y los datos de la sesión: modelo, effort, contexto, límite de 5 horas, límite semanal, costo y estado del turno.

```
  ▙▗█▖▟ ✦
  ▛█▀█▜
 ▐▛▀██▜▌ °oO   claude-opus-5-5  effort ●●●○○ high  ◐ Bash ⏱ 42s  ⎇ main ✎3  ◈ 2 agentes
▝▜▙███▟▛▘      ctx ━━━─────── 31%  5h ━━━━━───── 52% ↻1h20m  sem ━━──────── 18% ↻3d4h  ~12.3k tok
  ▘▘ ▝▝
```

## Qué muestra

| Elemento | Qué es |
|---|---|
| Nombre del modelo | Se actualiza solo al usar `/model` (revisa cada 400 ms). |
| `effort ●●●○○` | Nivel de effort, con color: gris (low), verde (medium), amarillo (high), naranja (xhigh), rojo (max). |
| `ctx` | Porcentaje del contexto de la sesión usado. |
| `5h` / `sem` | Porcentaje usado del límite de 5 horas y del semanal, con el tiempo que falta para el reseteo (`↻1h20m`). |
| Costo | Tokens o dólares de la sesión, los dos aproximados, por eso el `~` (ver [Configuración](#configuración)). |
| `◐ pensando` / `○ esperando` | Si Claude está trabajando o esperando tu mensaje. Al trabajar muestra la herramienta en curso (`Bash +1` si hay varias) y un cronómetro `⏱`; al terminar, la duración del último turno. |
| `◈ N agentes` | Subagentes corriendo. Solo aparece si hay alguno. |
| `⎇ main ✎3 ↑1` | Rama de git, archivos con cambios sin guardar y commits sin subir. Fuera de un repo no aparece. |
| `✦ nombre-skill` | Skill en uso, ya sea con `/nombre` o llamada por Claude. |
| `✖ 3 errores seguidos` | Aparece tras 3 llamadas de herramientas fallidas seguidas. |

## Clawd

Clawd cambia según lo que pasa:

- **Dibujo:** pixel art de 22×6 píxeles, 2×2 por celda con bloques de cuadrante: ojos oscuros, chapitas, brillo y sombra. Los colores van en `BODY_PALETTE`.
- **Animación:** parpadea, saluda y mueve los pies. Cada 30 s toma café: taza con vapor, sorbo con la taza en la cara y los ojos cerrados, y un momento saboreándolo. Mientras Claude trabaja no toma café: mueve los pies sin parar.
- **Sombrero por modelo (pixel art animado, `MODEL_HATS`):** Opus corona dorada con gemas y destello, Sonnet dos notas azules que suben y bajan, Haiku corona de flores con pétalos que caen, Fable destellos verdes, Mythos sombrero de mago con estrellas, GPT gorra con hélice que gira, Gemini dos estrellas gemelas que se turnan. Un modelo desconocido no lleva sombrero.
- **Lentes:** Sonnet usa lentes azules sobre los ojos abiertos.
- **Fiestas (automático, hora local):** del 1 al 26 de diciembre, gorro de Santa; del 27 de diciembre al 2 de enero, gorro de fiesta con confeti y el letrero `✦ Happy New Year 2027 ✦`. Desde el 3 de enero vuelve el sombrero normal. Los gorros toman el color del modelo (Opus y modelos desconocidos, rojo clásico). Una skill activa sigue mandando.
- **Burbujas de pensamiento:** crecen con el effort, de `z` (low) a `°oO✻` (max).
- **Skill en uso:** Clawd se pone morado y su sombrero cambia según la familia de la skill (rocas para caveman, `</>` para codex y ejecutar, lupas para review y audit, ideas para brainstorm y plan, llaves para plugin y config, estrellas para el resto).
- **Gota de sudor:** aparece mientras contexto, 5h o semanal pasen de 85 %.
- **Ojos caídos:** con 3 errores de herramientas seguidos (también quita los lentes).

## Avisos

Cuando contexto, límite de 5 h o semanal suben de **85 %** o de **95 %** sale un aviso (toast). Cada aviso sale una sola vez por nivel; si el valor baja, se vuelve a activar. El aviso de contexto sugiere `/compact`.

## Modo compacto

La franja quita elementos según el ancho de la terminal en vez de cortar la línea:

| Ancho | Se quita |
|---|---|
| 120 columnas o más | nada |
| 100–119 | tiempos de reseteo `↻` |
| 80–99 | además costo y git; barras más cortas |
| menos de 80 | además el medidor de effort |

## Instalación

Requisitos: Claude Code con soporte de mods (hooks modules): v2.1.287 o más nueva en la terminal, v2.1.286 o más nueva en la app de escritorio (trae su propia copia; revísala con `/status`). El mod no tiene dependencias. La franja se dibuja en la terminal, la app de escritorio y VS Code.

### Desde GitHub (recomendado)

En una sesión de Claude Code:

```
/plugin install spark-meter --marketplace ICG-dev/claude-spark-meter
```

O desde la terminal:

```
claude plugin install spark-meter --marketplace ICG-dev/claude-spark-meter
```

Claude Code pregunta si agregar el marketplace (responde `y`) y en qué alcance instalarlo. Queda activo en esa sesión y en las nuevas.

### Desde una carpeta local

1. Clona el repositorio:

   ```
   git clone https://github.com/ICG-dev/claude-spark-meter.git ~/.claude/mods/spark-meter
   ```

2. Valida que cargue:

   ```
   claude plugin validate ~/.claude/mods/spark-meter
   ```

3. Elige una de estas formas de cargarlo.

**Para una sesión** (sirve para probarlo):

```
claude --plugin-dir ~/.claude/mods/spark-meter
```

**Siempre** (todas las sesiones nuevas): en `~/.claude/settings.json` agrega al bloque `env`:

```json
{
  "env": {
    "CLAUDE_CODE_PLUGIN_DIRS": "~/.claude/mods/spark-meter"
  }
}
```

Si ya tienes la variable con otras carpetas, sepáralas con `:`.

Con cualquiera de las dos formas, la carpeta se vigila: al guardar cambios en los archivos del mod, se recarga solo al terminar el turno.

## Configuración

El mod tiene tres opciones, visibles como filas en `/config`:

| Opción | Valores | Por defecto | Qué hace |
|---|---|---|---|
| `costUnit` | `tokens`, `dollars` | `tokens` | Muestra el costo de la sesión en tokens (`~12.3k tok`) o en dólares (`~$1.24`). |
| `language` | `en`, `es` | `en` | Idioma de las etiquetas y avisos de la franja. |
| `season` (fila *Holiday*) | `auto`, `xmas`, `newyear`, `normal` | `auto` | `auto` sigue la fecha; los demás fuerzan un gorro para probarlo. |

También se puede fijar en `settings.json`, bajo `pluginConfigs`, con la clave del mod (`spark-meter`).

Notas sobre el costo:

- **Tokens:** suma entrada, salida y escritura de caché de todos los turnos, subagentes incluidos. No cuenta las lecturas de caché. Se queda corto: solo suma lo que pasa mientras el mod está cargado, los turnos interrumpidos o con error no suman y deja fuera las consultas internas (resúmenes, clasificador, llamadas de otros mods). Claude Code no da un total exacto de tokens de la sesión.
- **Dólares:** es el cálculo de la sesión (como `/cost`). Con una suscripción puede no coincidir con lo que te cobran.

## Estructura

```
spark-meter/
├── .claude-plugin/plugin.json   manifiesto y opciones (costUnit, language, season)
├── .claude-plugin/marketplace.json  permite instalarlo desde GitHub
├── hooks/
│   ├── hooks.json               apunta al módulo
│   ├── register.tsx             todo el mod: animación, datos y dibujo
│   ├── bar.test.ts              pruebas de las funciones puras
│   └── render.test.tsx          dibuja la franja completa en distintas fechas
└── types/index.d.ts             tipos del estado que guarda el mod
```

Eventos del motor que usa: `session.start`, `session.measure`, `turn.start`, `turn.step`, `turn.complete`, `tool.call`, `skill.prompt`, `command.run` (solo `/effort`) y `ui.render` (franja sobre el prompt). Llamadas: `$.session.usage`, `$.session.model`, `$.agent.list`, `$.process.run` (solo `git status`), `$.clock`, `$.ui.toast` y `$.state`.

## Desarrollo

Pruebas y validación:

```
claude plugin test ~/.claude/mods/spark-meter
claude plugin validate ~/.claude/mods/spark-meter
```

Las pruebas cubren las funciones puras (barras, reseteos, etiquetas de tokens y git, modo compacto, sombreros, fiestas y ancho fijo de los cuadros de Clawd) y dibujan la franja completa en Navidad, Año Nuevo y fechas normales, en las 4 superficies.

Para cambiar la frecuencia del café, edita `COFFEE_EVERY` en `hooks/register.tsx` (cada unidad son 400 ms; 75 equivale a 30 s). Para cambiar el nivel de los avisos, edita `alertLevel`. Para agregar un idioma, copia un bloque en `TEXT`.

## Limitaciones

- **Effort:** Claude Code no deja a los mods leerlo directamente. El mod lo toma de la respuesta del comando `/effort` y de cada pedido al modelo, así que puede tardar hasta el siguiente mensaje en reflejar un cambio hecho desde el menú.
- **Herramientas esperando aprobación:** se muestran como si ya estuvieran corriendo.
- **Skills con `/`:** el nombre aparece mientras dura el turno.
- **Sombreros de modelos poco comunes** (Mythos, GPT, Gemini): se detectan por el nombre del modelo y no se probaron con sesiones reales.
- **Límites 5 h y semanal:** solo hay datos con suscripción y después de la primera respuesta de la API; antes se muestra `—`.
- **Terminales y fuentes:** el pixel art depende de que el terminal dibuje los bloques de borde a borde. Los que los dibujan por su cuenta (Ghostty, iTerm2, WezTerm, terminal de GNOME) se ven bien; Terminal de macOS deja rayas finas entre filas. Si tu fuente dibuja algún símbolo con otro ancho, la franja puede verse desalineada.
- **App de escritorio y VS Code:** el pixel art pide la fuente monoespaciada (`mono`) y se mantiene alineado, pero estas apps dejan un poco de espacio entre renglones y se ven rayas finas entre filas. La franja también es más angosta ahí y el modo compacto puede ocultar el costo.
- **Carga en la app de escritorio:** cargarlo con `CLAUDE_CODE_PLUGIN_DIRS` funcionó en pruebas pero no está documentado para la app; la vía documentada es instalarlo desde GitHub (ver [Instalación](#instalación)).

## Licencia

MIT, ver [LICENSE](LICENSE).
