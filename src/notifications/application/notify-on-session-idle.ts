import { DEFAULT_DEBOUNCE_MS, type NotificationOptions } from "../domain/options"
import { SessionDebouncer } from "../domain/session-debouncer"

export interface NotifyOnSessionIdlePorts {
  isSubagentSession(sessionID: string): Promise<boolean | undefined>
  resolveSound(): string | undefined
  play(soundPath: string, volume?: number): string | undefined
  logger: {
    log(message: string): void
    warnOnce(message: string): void
  }
}

export class NotifyOnSessionIdle {
  private readonly options: NotificationOptions
  private readonly ports: NotifyOnSessionIdlePorts
  private readonly debouncer: SessionDebouncer

  constructor(options: NotificationOptions, ports: NotifyOnSessionIdlePorts) {
    this.options = options
    this.ports = ports
    this.debouncer = new SessionDebouncer(options.debounceMs ?? DEFAULT_DEBOUNCE_MS)
  }

  async handle(sessionID: string): Promise<void> {
    if (!this.options.enabled) return

    if (!this.options.includeSubagents) {
      const isSubagent = await this.ports.isSubagentSession(sessionID)
      if (isSubagent === undefined) {
        if (this.options.debug) this.ports.logger.log(`skip ${sessionID}: session lookup failed`)
        return
      }
      if (isSubagent) {
        if (this.options.debug) this.ports.logger.log(`skip ${sessionID}: subagent session`)
        return
      }
    }

    if (!this.debouncer.allow(sessionID)) {
      if (this.options.debug) {
        this.ports.logger.log(`skip ${sessionID}: duplicate idle within ${this.options.debounceMs}ms`)
      }
      return
    }

    const soundPath = this.ports.resolveSound()
    if (!soundPath) {
      this.ports.logger.warnOnce(`sound file not found${this.options.sound ? `: ${this.options.sound}` : ""}`)
      return
    }

    const error = this.ports.play(soundPath, this.options.volume)
    if (error) this.ports.logger.warnOnce(error)
    if (this.options.debug) {
      this.ports.logger.log(
        `play ${soundPath} (volume: ${this.options.volume ?? "default"}) for session ${sessionID}`,
      )
    }
  }
}
