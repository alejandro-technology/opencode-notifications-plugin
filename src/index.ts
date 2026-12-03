import type { Plugin } from "@opencode-ai/plugin"
import { NotifyOnAttention } from "./notifications/application/notify-on-attention"
import { normalizeOptions, type AttentionEvent, type NotificationOptions } from "./notifications/domain/options"
import { createLogger } from "./notifications/infrastructure/logger"
import { isSubagentSession } from "./notifications/infrastructure/opencode-session"
import { resolveNotificationSound } from "./notifications/infrastructure/sound-paths"
import { playSound } from "./notifications/infrastructure/sound-player"

const EVENT_SOUNDS = new Map<string, AttentionEvent>([
  ["session.idle", "done"],
  ["question.asked", "question"],
  ["question.v2.asked", "question"],
  ["permission.asked", "permission"],
  ["permission.updated", "permission"],
  ["permission.v2.asked", "permission"],
  ["session.error", "error"],
])

interface PluginEvent {
  type: string
  properties?: {
    sessionID?: string
    error?: { name?: string }
  }
}

export const OpenCodeNotifications: Plugin = async (input, options = {}) => {
  const config = normalizeOptions(options as NotificationOptions)
  const logger = createLogger()

  const notify = new NotifyOnAttention(config, {
    isSubagentSession: (sessionID) => isSubagentSession(input.client, sessionID),
    resolveSound: (event) => {
      const configured = config.sounds?.[event]
      return resolveNotificationSound(
        event,
        typeof configured === "string" ? configured : undefined,
        config.sound,
        input.directory,
      )
    },
    play: (soundPath, volume) => playSound(soundPath, volume, (message) => logger.warnOnce(message)),
    logger,
  })

  return {
    event: async ({ event }) => {
      const soundEvent = EVENT_SOUNDS.get(event.type)
      const properties = (event as PluginEvent).properties
      if (event.type === "session.error" && properties?.error?.name === "MessageAbortedError") {
        if (properties.sessionID) notify.markAborted(properties.sessionID)
        return
      }
      if (!soundEvent) return
      try {
        await notify.handle(soundEvent, properties?.sessionID)
      } catch (error) {
        logger.warn(`failed to handle ${event.type}: ${error}`)
      }
    },
  }
}
