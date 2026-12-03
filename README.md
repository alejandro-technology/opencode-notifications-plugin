# opencode-notifications

Plugin de [OpenCode](https://opencode.ai) que reproduce un sonido cuando el agente termina de responder.

- **API**: plugins de OpenCode **v1.x.x** (`@opencode-ai/plugin`, API V1) — probado contra OpenCode **1.19.5** (verificado con los tipos de `@opencode-ai/plugin@1.19.5` y `@opencode-ai/sdk@1.19.5`).
- **Plataforma**: macOS (usa `afplay`, incluido en el sistema). Soporta `.wav`, `.mp3`, `.aiff` y `.m4a`.
- **No bloquea**: el sonido se reproduce en un proceso desacoplado (`spawn` con `detached: true` + `unref`); nunca ralentiza al agente.
- **Sin sonidos duplicados**: escucha solo el evento `session.idle` y aplica un debounce por sesión (500 ms por defecto).
- **Sin ruido de subagentes**: ignora sesiones hijas (tareas, generación de títulos, compactación) salvo que lo actives.

## Cómo funciona

1. OpenCode emite `session.idle` cuando el agente termina su turno.
2. El plugin consulta la sesión y descarta las hijas (`parentID`) — así el sonido suena solo cuando *el* agente terminó, no cuando termina un subagente.
3. Aplica un debounce por sesión para engullir eventos `session.idle` duplicados.
4. Lanza `afplay` en segundo plano y continúa sin esperar.

## Instalación

> Usa **un solo método**. Si instalas por dos vías a la vez, sonarán dos sonidos por evento.

### Método 1 — Entrada en config (recomendado, admite opciones)

Añade a tu `~/.config/opencode/opencode.json` (global) o al `opencode.json` de tu proyecto:

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "plugin": [
    ["/ruta/absoluta/a/opencode-notifications/src/index.ts", { "volume": 0.8 }]
  ]
}
```

La ruta al `.ts` debe ser absoluta o relativa al archivo de config. Reinicia OpenCode para cargar el plugin.

### Método 2 — Archivos sueltos auto-descubiertos (sin tocar config)

OpenCode 1.19.x descubre automáticamente archivos `.ts` en `.opencode/plugin/` (y en `.opencode/plugins/`) del proyecto:

```sh
cd /ruta/a/tu/proyecto
mkdir -p .opencode/plugin
cp -R /ruta/a/opencode-notifications/src .opencode/plugin/opencode-notifications-src
```

En este método no se pueden pasar opciones; usa `~/.config/opencode/sound.wav` (ver abajo) para un sonido personalizado.

> Nota: tras modularizar, los archivos importan entre sí con rutas relativas, así que hay que copiar el árbol de `src/` completo preservando las carpetas. La autodescobertura de OpenCode 1.19.x está verificada solo para archivos planos en `.opencode/plugin/`; si la copia anidada no carga, usá el Método 1.

> Notas verificadas en 1.19.5: los directorios de paquete (con `package.json`) dentro de `.opencode/plugins/` y los symlinks **no** se auto-descubren; usa el método 1 para esas situaciones.

## Opciones

| Opción            | Tipo      | Por defecto        | Descripción                                                                 |
| ----------------- | --------- | ------------------ | --------------------------------------------------------------------------- |
| `sound`           | `string`  | sonido incluido    | Ruta a `.wav`/`.mp3`/`.aiff`/`.m4a`. Acepta `~/`, absoluta, o relativa al directorio del proyecto donde corre OpenCode. |
| `volume`          | `number`  | el de `afplay`     | Volumen de 0 a 1.                                                            |
| `enabled`         | `boolean` | `true`             | Interruptor maestro.                                                         |
| `includeSubagents`| `boolean` | `false`            | Sonar también cuando termina una sesión hija (subagente).                    |
| `debounceMs`      | `number`  | `500`              | Ventana mínima entre dos sonidos de la misma sesión.                         |
| `debug`           | `boolean` | `false`            | Registra cada decisión en el log de OpenCode.                                |

## Sustituir el sonido

Tres caminos, del más simple al más específico:

1. **Global, sin config**: coloca tu archivo en `~/.config/opencode/sound.wav` — se usa siempre que no haya opción `sound` (y que el sonido incluido no esté accesible).
2. **Por config**: `"sound": "/ruta/a/mi/alerta.mp3"` en las opciones del plugin.
3. **Reemplazo directo**: sobrescribe `assets/sound.wav` (manteniendo el nombre).

El sonido de ejemplo es un "ding" de dos armónicos generado con `scripts/generate-sound.ts`:

```sh
npm run generate:sound   # regenera assets/sound.wav
```

## Probarlo

```sh
# 1. El sonido aislado
afplay -v 0.3 assets/sound.wav

# 2. End-to-end (con el plugin configurado según Método 1)
opencode run "Responde exactamente: ok" --print-logs 2>&1 | grep opencode-notifications
# → [opencode-notifications] play /ruta/assets/sound.wav (volume: 0.8) for session ses_...
```

En la TUI: envía cualquier mensaje y escucharás el ding justo cuando termine la respuesta.

## Desarrollo

```
src/
├── index.ts                                        # composition root: wiring de dependencias + hook `event`
└── notifications/
    ├── domain/                                     # reglas de negocio puras (sin I/O)
    │   ├── options.ts                              # opciones + defaults + normalización
    │   └── session-debouncer.ts                    # debounce por sesión
    ├── application/                                # casos de uso (orquestación testeable)
    │   └── notify-on-session-idle.ts               # decide cuándo sonar, puertos inyectados
    └── infrastructure/                             # adaptadores I/O
        ├── logger.ts                               # log/warn/warnOnce con dedup
        ├── opencode-session.ts                     # consulta de sesión (SDK OpenCode)
        ├── sound-paths.ts                          # resolución del archivo de sonido + fallback
        └── sound-player.ts                         # reproducción con afplay/paplay (spawn)
```

Regla de dependencias: `domain` no importa nada; `application` solo importa `domain`;
`infrastructure` solo importa Node/SDK; `index` (composition root) conecta todas.

```sh
npm install   # dependencias solo para typecheck (el plugin no tiene deps en runtime)
npm run check # tsc --noEmit (strict)
```

El código TypeScript se carga directamente (OpenCode usa Bun internamente); no hay paso de build.

## Solución de problemas

- **No suena nada**: reinicia OpenCode tras tocar la config; activa `"debug": true` y revisa los logs (`opencode run ... --print-logs`, o el TUI con logs en `~/.local/share/opencode/log/`).
- **`sound file not found`**: revisa la ruta (`~/` y absolutas son lo más seguro).
- **Plataforma no soportada**: este plugin reproduce con `afplay` (macOS). En Linux intenta `paplay` como mejor esfuerzo.
- **Config inválida**: OpenCode valida estrictamente; la clave es `plugin` (singular) en v1.x.
- **Sesiones eliminadas o consultas fallidas**: si la sesión ya no existe o la consulta al servidor falla, el plugin omite el sonido para no dar falsos avisos de "listo"; actívalo con `"debug": true` para verlo en el log.
