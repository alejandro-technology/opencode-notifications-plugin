export interface NotificationOptions {
  sound?: string
  volume?: number
  enabled?: boolean
  includeSubagents?: boolean
  debounceMs?: number
  debug?: boolean
}

export const DEFAULT_DEBOUNCE_MS = 500

export function normalizeOptions(options: NotificationOptions): NotificationOptions {
  return {
    sound: typeof options.sound === "string" && options.sound ? options.sound : undefined,
    volume: clampVolume(options.volume),
    enabled: options.enabled !== false,
    includeSubagents: options.includeSubagents === true,
    debounceMs:
      typeof options.debounceMs === "number" && options.debounceMs >= 0 ? options.debounceMs : DEFAULT_DEBOUNCE_MS,
    debug: options.debug === true,
  }
}

function clampVolume(volume: unknown): number | undefined {
  if (typeof volume !== "number" || !Number.isFinite(volume)) return undefined
  return Math.min(1, Math.max(0, volume))
}
