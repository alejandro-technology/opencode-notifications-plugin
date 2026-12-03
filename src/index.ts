import type { Plugin } from "@opencode-ai/plugin"
import { NotifyOnSessionIdle } from "./notifications/application/notify-on-session-idle"
import { normalizeOptions, type NotificationOptions } from "./notifications/domain/options"
import { createLogger } from "./notifications/infrastructure/logger"
import { isSubagentSession } from "./notifications/infrastructure/opencode-session"
import { resolveNotificationSound } from "./notifications/infrastructure/sound-paths"
import { playSound } from "./notifications/infrastructure/sound-player"

export const OpenCodeNotifications: Plugin = async (input, options = {}) => {
  const config = normalizeOptions(options as NotificationOptions)
  const logger = createLogger()

  const notify = new NotifyOnSessionIdle(config, {
    isSubagentSession: (sessionID) => isSubagentSession(input.client, sessionID),
    resolveSound: () => resolveNotificationSound(config.sound, input.directory),
    play: (soundPath, volume) => playSound(soundPath, volume, (message) => logger.warnOnce(message)),
    logger,
  })

  return {
    event: async ({ event }) => {
      if (event.type !== "session.idle") return
      try {
        await notify.handle(event.properties.sessionID)
      } catch (error) {
        logger.warn(`failed to handle session.idle: ${error}`)
      }
    },
  }
}
