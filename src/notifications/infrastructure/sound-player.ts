import { spawn } from "node:child_process"

function playerFor(platform: string): string | undefined {
  if (platform === "darwin") return "afplay"
  if (platform === "linux") return "paplay"
  return undefined
}

export function playSound(
  soundPath: string,
  volume?: number,
  onError?: (message: string) => void,
): string | undefined {
  const player = playerFor(process.platform)
  if (!player) {
    return `unsupported platform "${process.platform}": this plugin plays sounds with afplay (macOS) or paplay (Linux)`
  }
  const args: string[] = []
  if (volume !== undefined && player === "afplay") {
    args.push("-v", String(volume))
  }
  args.push(soundPath)
  const child = spawn(player, args, { detached: true, stdio: "ignore" })
  child.on("error", (error) => {
    onError?.(`could not start ${player}: ${error}`)
  })
  child.unref()
  return undefined
}
