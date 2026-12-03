# opencode-notifications-plugin

[![npm](https://img.shields.io/npm/v/opencode-notifications-plugin)](https://www.npmjs.com/package/opencode-notifications-plugin)

> Un sonido satisfactorio en el instante exacto en que tu agente de OpenCode termina de responder — y avisos distintos cuando te pregunta algo, pide un permiso o falla.

Liberá la vista de la terminal: escuchás el ding, sabés qué pasó, seguís trabajando. Sin mirar, sin refrescar, sin esperar.

## Por qué este plugin

- **Sabe cuándo terminó *tu* agente.** Escucha `session.idle` y descarta sesiones hijas (subagentes, generación de títulos, compactación): el sonido es del agente principal, no del ruido interno.
- **Cuatro sonidos, cuatro estados.** `done` al terminar, `question` cuando te hace una pregunta, `permission` cuando un tool necesita aprobación y `error` cuando la sesión falla. Cada uno se puede personalizar o silenciar.
- **Cero fricción.** Una entrada en tu config y listo. Trae sus propios sonidos incluidos, volumen ajustable y cero dependencias en runtime.
- **Nunca te frena.** El audio sale en un proceso desacoplado (`spawn` detached): OpenCode no espera al sonido.
- **Sin sonidos fantasma.** Debounce por sesión y evento (500 ms por defecto) engulle los duplicados.
- **Mac primera.** Usa `afplay` (incluido en macOS). En Linux intenta `paplay` como mejor esfuerzo. Soporta `.wav`, `.mp3`, `.aiff` y `.m4a`.
- **Construido para durar.** Arquitectura limpia de 4 capas (domain / application / infrastructure), typecheck estricto y sin código muerto. API v1.x de OpenCode, verificada contra 1.19.x.

## Instalación

### Opción 1 — npm (recomendado)

Añade el paquete a tu `~/.config/opencode/opencode.json` (global) o al `opencode.json` de tu proyecto:

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "plugin": [["opencode-notifications-plugin", { "volume": 0.8 }]]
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

## Eventos y sonidos

| Evento de OpenCode                        | Sonido       | Cuándo suena                                       |
| ----------------------------------------- | ------------ | -------------------------------------------------- |
| `session.idle`                            | `done`       | El agente terminó su turno.                        |
| `question.asked` / `question.v2.asked`    | `question`   | El agente te está haciendo una pregunta.           |
| `permission.asked` / `permission.updated` | `permission` | Un tool necesita tu aprobación.                    |
| `session.error`                           | `error`      | La sesión falló (error del proveedor o del turno). |

Los eventos duplicados (variante legacy y v2 del mismo hecho) se deduplican con el debounce. Los turnos abortados manualmente (por ejemplo, `Esc` dos veces) no disparan `done`: el plugin detecta `MessageAbortedError` y silencia el `session.idle` asociado.

## Opciones

| Opción             | Tipo                                       | Por defecto     | Descripción                                                                                                        |
| ------------------ | ------------------------------------------ | --------------- | ------------------------------------------------------------------------------------------------------------------ |
| `sound`            | `string`                                   | sonido incluido | Sonido de `done`. Ruta a `.wav`/`.mp3`/`.aiff`/`.m4a`. Acepta `~/`, absoluta, o relativa al directorio donde corre OpenCode. |
| `sounds`           | `Record<evento, string \| false>`          | incluidos       | Sonido por evento (`done`, `question`, `permission`, `error`). `false` silencia ese evento.                        |
| `volume`           | `number`                                   | el de `afplay`  | Volumen de 0 a 1.                                                                                                  |
| `enabled`          | `boolean`                                  | `true`          | Interruptor maestro.                                                                                               |
| `includeSubagents` | `boolean`                                  | `false`         | Tener en cuenta sesiones hijas (subagentes) para todos los eventos.                                                |
| `debounceMs`       | `number`                                   | `500`           | Ventana mínima entre dos sonidos del mismo evento y sesión.                                                        |
| `debug`            | `boolean`                                  | `false`         | Registra cada decisión en el log de OpenCode.                                                                      |

Ejemplo con sonidos propios y `permission` silenciado:

```jsonc
{
  "plugin": [
    [
      "opencode-notifications-plugin",
      {
        "volume": 0.8,
        "sounds": {
          "question": "~/sonidos/pregunta.mp3",
          "error": "~/sonidos/error.mp3",
          "permission": false
        }
      }
    ]
  ]
}
```

## Sustituir los sonidos

Del más simple al más específico:

1. **Global para `done`, sin config**: coloca tu archivo en `~/.config/opencode/sound.wav`.
2. **Por config**: usa `"sound"` para `done` y `"sounds"` para el resto.
3. **Reemplazo directo**: sobrescribe los archivos de `assets/` (`sound.wav`, `question.wav`, `permission.wav`, `error.wav`).

Los sonidos incluidos son tonos sintetizados, regenerables con:

```sh
pnpm run generate:sound
```

## Probarlo

```sh
# 1. Los sonidos aislados
afplay -v 0.3 assets/sound.wav
afplay -v 0.3 assets/question.wav
afplay -v 0.3 assets/permission.wav
afplay -v 0.3 assets/error.wav

# 2. End-to-end (con el plugin configurado)
opencode run "Responde exactamente: ok" --print-logs 2>&1 | grep opencode-notifications-plugin
# → play /ruta/assets/sound.wav (done, volume: 0.8) for session ses_...
```

En la TUI: envía cualquier mensaje y escuchás el ding justo cuando termina la respuesta. Si el agente usa la tool `question`, suena el aviso de pregunta.

## Desarrollo

```
src/
├── index.ts                                  # composition root: wiring de dependencias + hook `event`
└── notifications/
    ├── domain/                               # reglas de negocio puras (sin I/O)
    │   ├── options.ts                        # opciones + defaults + normalización
    │   ├── session-abort-window.ts           # ventana temporal de aborto por sesión
    │   └── session-debouncer.ts              # debounce por sesión y evento
    ├── application/                          # casos de uso (orquestación testeable)
    │   └── notify-on-attention.ts            # mapea evento → sonido, puertos inyectados
    └── infrastructure/                       # adaptadores I/O
        ├── logger.ts                         # log/warn/warnOnce con dedup
        ├── opencode-session.ts               # consulta de sesión (SDK OpenCode)
        ├── sound-paths.ts                    # resolución del sonido por evento + fallback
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
- **`sound file not found for "..."`**: revisa la ruta configurada (`~/` y absolutas son lo más seguro) o el `assets/` si reemplazaste archivos.
- **Plataforma no soportada**: reproduce con `afplay` (macOS) o `paplay` (Linux).
- **Config inválida**: OpenCode valida estrictamente; la clave es `plugin` (singular) en v1.x.
- **Sesión eliminada o consulta fallida**: si la sesión ya no existe, el plugin omite el sonido para no dar falsos avisos de "listo"; activa `"debug": true` para verlo en el log.

## Licencia

MIT
