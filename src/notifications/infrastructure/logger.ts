const PREFIX = "[opencode-notifications-plugin]"

export function createLogger() {
  const warned = new Set<string>()
  return {
    log: (message: string) => console.log(`${PREFIX} ${message}`),
    warn: (message: string) => console.warn(`${PREFIX} ${message}`),
    warnOnce: (message: string) => {
      if (warned.has(message)) return
      warned.add(message)
      console.warn(`${PREFIX} ${message}`)
    },
  }
}
