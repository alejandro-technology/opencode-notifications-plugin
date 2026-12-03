import { existsSync } from "node:fs"
import { homedir } from "node:os"
import path from "node:path"
import { fileURLToPath } from "node:url"

const BUNDLED_SOUND_PATH = fileURLToPath(new URL("../../../assets/sound.wav", import.meta.url))
const GLOBAL_SOUND_PATH = path.join(homedir(), ".config", "opencode", "sound.wav")

function expandPath(value: string): string {
  if (value === "~") return homedir()
  if (value.startsWith("~/")) return path.join(homedir(), value.slice(2))
  return value
}

function resolveSoundPath(soundPath: string, baseDir?: string): string | undefined {
  const absolute = path.isAbsolute(soundPath)
    ? soundPath
    : baseDir
      ? path.join(baseDir, soundPath)
      : path.resolve(soundPath)
  return existsSync(absolute) ? absolute : undefined
}

export function resolveNotificationSound(configured: string | undefined, baseDir?: string): string | undefined {
  if (configured) return resolveSoundPath(expandPath(configured), baseDir)
  return resolveSoundPath(GLOBAL_SOUND_PATH) ?? resolveSoundPath(BUNDLED_SOUND_PATH)
}
