import { DEFAULT_DEBOUNCE_MS, type AttentionEvent, type NotificationOptions } from "../domain/options"
import { SessionAbortWindow } from "../domain/session-abort-window"
import { SessionDebouncer } from "../domain/session-debouncer"

export interface NotifyOnAttentionPorts {
  isSubagentSession(sessionID: string): Promise<boolean | undefined>
  resolveSound(event: AttentionEvent): string | undefined
  play(soundPath: string, volume?: number): string | undefined
  logger: {
    log(message: string): void
    warnOnce(message: string): void
  }
}

export class NotifyOnAttention {
  private readonly options: NotificationOptions
  private readonly ports: NotifyOnAttentionPorts
  private readonly debouncer: SessionDebouncer
  private readonly abortWindow: SessionAbortWindow

  constructor(options: NotificationOptions, ports: NotifyOnAttentionPorts) {
    this.options = options
    this.ports = ports
    this.debouncer = new SessionDebouncer(options.debounceMs ?? DEFAULT_DEBOUNCE_MS)
    this.abortWindow = new SessionAbortWindow()
  }

  markAborted(sessionID: string): void {
    this.abortWindow.mark(sessionID)
  }

  async handle(event: AttentionEvent, sessionID?: string): Promise<void> {
    if (!this.options.enabled) return

    if (event === "done" && sessionID && this.abortWindow.wasAborted(sessionID)) {
      if (this.options.debug) this.ports.logger.log(`skip done for ${sessionID}: turn aborted`)
      return
    }

    if (this.options.sounds?.[event] === false) {
      if (this.options.debug) this.ports.logger.log(`skip ${event}: disabled in sounds`)
      return
    }

    if (sessionID && !this.options.includeSubagents) {
      const isSubagent = await this.ports.isSubagentSession(sessionID)
      if (isSubagent === undefined) {
        if (this.options.debug) this.ports.logger.log(`skip ${event} for ${sessionID}: session lookup failed`)
        return
      }
      if (isSubagent) {
        if (this.options.debug) this.ports.logger.log(`skip ${event} for ${sessionID}: subagent session`)
        return
      }
    }

    const key = `${event}:${sessionID ?? "global"}`
    if (!this.debouncer.allow(key)) {
      if (this.options.debug) {
        this.ports.logger.log(`skip ${event} for ${sessionID}: duplicate within ${this.options.debounceMs}ms`)
      }
      return
    }

    const soundPath = this.ports.resolveSound(event)
    if (!soundPath) {
      const configured = this.options.sounds?.[event]
      const configuredPath =
        typeof configured === "string" ? configured : event === "done" ? this.options.sound : undefined
      this.ports.logger.warnOnce(
        `sound file not found for "${event}"${configuredPath ? `: ${configuredPath}` : ""}`,
      )
      return
    }

    const error = this.ports.play(soundPath, this.options.volume)
    if (error) this.ports.logger.warnOnce(error)
    if (this.options.debug) {
      this.ports.logger.log(
        `play ${soundPath} (${event}, volume: ${this.options.volume ?? "default"}) for session ${sessionID ?? "unknown"}`,
      )
    }
  }
}
