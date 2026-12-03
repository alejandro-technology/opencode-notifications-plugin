import { existsSync } from "node:fs"
import { homedir } from "node:os"
import path from "node:path"
import { fileURLToPath } from "node:url"

const BUNDLED_DONE_SOUND = fileURLToPath(new URL("../../../assets/sound.wav", import.meta.url))

const BUNDLED_SOUNDS: Record<string, string> = {
  done: BUNDLED_DONE_SOUND,
  question: fileURLToPath(new URL("../../../assets/question.wav", import.meta.url)),
  permission: fileURLToPath(new URL("../../../assets/permission.wav", import.meta.url)),
  error: fileURLToPath(new URL("../../../assets/error.wav", import.meta.url)),
}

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

function resolveFallbackSound(configured: string | undefined, baseDir?: string): string | undefined {
  if (configured) return resolveSoundPath(expandPath(configured), baseDir)
  return resolveSoundPath(GLOBAL_SOUND_PATH) ?? resolveSoundPath(BUNDLED_DONE_SOUND)
}

export function resolveNotificationSound(
  event: string,
  configured: string | undefined,
  fallbackSound: string | undefined,
  baseDir?: string,
): string | undefined {
  if (configured) return resolveSoundPath(expandPath(configured), baseDir)
  if (event === "done") return resolveFallbackSound(fallbackSound, baseDir)

  const bundled = BUNDLED_SOUNDS[event]
  const bundledPath = bundled ? resolveSoundPath(bundled) : undefined
  return bundledPath ?? resolveFallbackSound(fallbackSound, baseDir)
}
