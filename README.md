# opencode-notifications-plugin

[![npm](https://img.shields.io/npm/v/opencode-notifications-plugin)](https://www.npmjs.com/package/opencode-notifications-plugin)

> Un sonido satisfactorio en el instante exacto en que tu agente de OpenCode termina de responder.

Telibre la vista de la terminal: escuchás el ding, sabés que terminó, seguís trabajando. Sin mirar, sin refrescar, sin esperar.

## Por qué este plugin

- **Sabe cuándo terminó *tu* agente.** Escucha `session.idle` y descarta sesiones hijas (subagentes, generación de títulos, compactación): el sonido es del agente principal, no del ruido interno.
- **Cero fricción.** Una entrada en tu config y listo. Trae su propio sonido incluido, volumen ajustable y cero dependencias en runtime.
- **Nunca te frena.** El audio sale en un proceso desacoplado (`spawn` detached): OpenCode no espera al sonido.
- **Sin sonidos fantasma.** Debounce por sesión (500 ms por defecto) engulle los eventos duplicados.
- **Mac primera.** Usa `afplay` (incluido en macOS). En Linux intenta `paplay` como mejor esfuerzo. Soporta `.wav`, `.mp3`, `.aiff` y `.m4a`.
- **Construido para durar.** Arquitectura limpia de 4 capas (domain / application / infrastructure), typecheck estricto y sin código muerto. API v1.x de OpenCode, verificada contra 1.19.x.

## Instalación

### Opción 1 — npm (recomendado)

Añade el paquete a tu `~/.config/opencode/opencode.json` (global) o al `opencode.json` de tu proyecto:

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "plugin": ["opencode-notifications-plugin", { "volume": 0.8 }]
}
```

OpenCode instala el paquete automáticamente al arrancar (cache en `~/.cache/opencode/node_modules/`). Reinicia OpenCode y ya está.

### Opción 2 — Local (sin npm)

Apuntando a una copia del código:

```jsonc
{
  "plugin": [["/ruta/absoluta/a/opencode-notifications-plugin/src/index.ts", { "volume": 0.8 }]]
}
```

> Usa **una sola opción**. Si instalás por dos vías a la vez, suenan dos sonidos por evento.

## Opciones

| Opción             | Tipo      | Por defecto     | Descripción                                                                                                        |
| ------------------ | --------- | --------------- | ------------------------------------------------------------------------------------------------------------------ |
| `sound`            | `string`  | sonido incluido | Ruta a `.wav`/`.mp3`/`.aiff`/`.m4a`. Acepta `~/`, absoluta, o relativa al directorio donde corre OpenCode.           |
| `volume`           | `number`  | el de `afplay`  | Volumen de 0 a 1.                                                                                                  |
| `enabled`          | `boolean` | `true`          | Interruptor maestro.                                                                                               |
| `includeSubagents` | `boolean` | `false`         | Sonar también cuando termina una sesión hija (subagente).                                                          |
| `debounceMs`       | `number`  | `500`           | Ventana mínima entre dos sonidos de la misma sesión.                                                               |
| `debug`            | `boolean` | `false`         | Registra cada decisión en el log de OpenCode.                                                                      |

## Sustituir el sonido

Tres caminos, del más simple al más específico:

1. **Global, sin config**: coloca tu archivo en `~/.config/opencode/sound.wav`.
2. **Por config**: `"sound": "/ruta/a/mi/alerta.mp3"` en las opciones del plugin.
3. **Reemplazo directo**: sobrescribe `assets/sound.wav` (manteniendo el nombre).

El sonido de ejemplo es un "ding" de dos armónicos, regenerable con:

```sh
pnpm run generate:sound
```

## Probarlo

```sh
# 1. El sonido aislado
afplay -v 0.3 assets/sound.wav

# 2. End-to-end (con el plugin configurado)
opencode run "Responde exactamente: ok" --print-logs 2>&1 | grep opencode-notifications
# → [opencode-notifications-plugin] play /ruta/assets/sound.wav (volume: 0.8) for session ses_...
```

En la TUI: envía cualquier mensaje y escuchás el ding justo cuando termina la respuesta.

## Desarrollo

```
src/
├── index.ts                                  # composition root: wiring de dependencias + hook `event`
└── notifications/
    ├── domain/                               # reglas de negocio puras (sin I/O)
    │   ├── options.ts                        # opciones + defaults + normalización
    │   └── session-debouncer.ts              # debounce por sesión
    ├── application/                          # casos de uso (orquestación testeable)
    │   └── notify-on-session-idle.ts         # decide cuándo sonar, puertos inyectados
    └── infrastructure/                       # adaptadores I/O
        ├── logger.ts                         # log/warn/warnOnce con dedup
        ├── opencode-session.ts               # consulta de sesión (SDK OpenCode)
        ├── sound-paths.ts                    # resolución del archivo de sonido + fallback
        └── sound-player.ts                   # reproducción con afplay/paplay (spawn)
```

Regla de dependencias: `domain` no importa nada; `application` solo importa `domain`; `infrastructure` solo importa Node/SDK; `index` conecta todas.

```sh
pnpm install   # dependencias solo para typecheck (el plugin no tiene deps en runtime)
pnpm run check # tsc --noEmit (strict + noUnusedLocals)
```

El código TypeScript se carga directamente (OpenCode usa Bun internamente); no hay paso de build.

## Solución de problemas

- **No suena nada**: reinicia OpenCode tras tocar la config; activa `"debug": true` y revisa los logs (`opencode run ... --print-logs`, o el TUI con logs en `~/.local/share/opencode/log/`).
- **`sound file not found`**: revisa la ruta (`~/` y absolutas son lo más seguro).
- **Plataforma no soportada**: reproduce con `afplay` (macOS) o `paplay` (Linux).
- **Config inválida**: OpenCode valida estrictamente; la clave es `plugin` (singular) en v1.x.
- **Sesión eliminada o consulta fallida**: si la sesión ya no existe, el plugin omite el sonido para no dar falsos avisos de "listo"; activa `"debug": true` para verlo en el log.

## Licencia

MIT
