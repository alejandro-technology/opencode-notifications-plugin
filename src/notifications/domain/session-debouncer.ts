export class SessionDebouncer {
  private readonly lastPlayed = new Map<string, number>()
  private readonly minIntervalMs: number

  constructor(minIntervalMs: number) {
    this.minIntervalMs = minIntervalMs
  }

  allow(sessionID: string): boolean {
    const now = Date.now()
    const last = this.lastPlayed.get(sessionID) ?? 0
    if (now - last < this.minIntervalMs) return false
    this.lastPlayed.set(sessionID, now)
    return true
  }
}
