export const ATTENTION_EVENTS = ["done", "question", "permission", "error"] as const

export type AttentionEvent = (typeof ATTENTION_EVENTS)[number]

export type SoundSetting = string | false

export interface NotificationOptions {
  sound?: string
  sounds?: Partial<Record<AttentionEvent, SoundSetting>>
  volume?: number
  enabled?: boolean
  includeSubagents?: boolean
  debounceMs?: number
  debug?: boolean
}

export const DEFAULT_DEBOUNCE_MS = 500

export function normalizeOptions(options: NotificationOptions): NotificationOptions {
  return {
    sound: nonEmptyString(options.sound),
    sounds: normalizeSounds(options.sounds),
    volume: clampVolume(options.volume),
    enabled: options.enabled !== false,
    includeSubagents: options.includeSubagents === true,
    debounceMs:
      typeof options.debounceMs === "number" && options.debounceMs >= 0 ? options.debounceMs : DEFAULT_DEBOUNCE_MS,
    debug: options.debug === true,
  }
}

function normalizeSounds(sounds: unknown): Partial<Record<AttentionEvent, SoundSetting>> | undefined {
  if (!sounds || typeof sounds !== "object" || Array.isArray(sounds)) return undefined

  const normalized: Partial<Record<AttentionEvent, SoundSetting>> = {}
  let hasEntries = false

  for (const event of ATTENTION_EVENTS) {
    const value = (sounds as Record<string, unknown>)[event]
    if (value === false) {
      normalized[event] = false
      hasEntries = true
      continue
    }
    const soundPath = nonEmptyString(value)
    if (soundPath) {
      normalized[event] = soundPath
      hasEntries = true
    }
  }

  return hasEntries ? normalized : undefined
}

function nonEmptyString(value: unknown): string | undefined {
  return typeof value === "string" && value ? value : undefined
}

function clampVolume(volume: unknown): number | undefined {
  if (typeof volume !== "number" || !Number.isFinite(volume)) return undefined
  return Math.min(1, Math.max(0, volume))
}
