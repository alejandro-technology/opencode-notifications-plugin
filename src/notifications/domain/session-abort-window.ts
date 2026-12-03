export const DEFAULT_ABORT_WINDOW_MS = 1000

export class SessionAbortWindow {
  private readonly abortedAt = new Map<string, number>()
  private readonly windowMs: number

  constructor(windowMs: number = DEFAULT_ABORT_WINDOW_MS) {
    this.windowMs = windowMs
  }

  mark(sessionID: string): void {
    const now = Date.now()
    for (const [id, at] of this.abortedAt) {
      if (now - at >= this.windowMs) this.abortedAt.delete(id)
    }
    this.abortedAt.set(sessionID, now)
  }

  wasAborted(sessionID: string): boolean {
    const abortedAt = this.abortedAt.get(sessionID)
    if (abortedAt === undefined) return false
    if (Date.now() - abortedAt >= this.windowMs) {
      this.abortedAt.delete(sessionID)
      return false
    }
    return true
  }
}
