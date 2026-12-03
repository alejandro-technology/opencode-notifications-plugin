import { mkdirSync, writeFileSync } from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const sampleRate = 44100

interface PartialSpec {
  freq: number
  amp: number
  decay: number
  start?: number
}

interface SoundSpec {
  name: string
  duration: number
  partials: PartialSpec[]
  gain?: number
}

const sounds: SoundSpec[] = [
  {
    name: "sound",
    duration: 0.45,
    partials: [
      { freq: 880, amp: 1.0, decay: 0.085 },
      { freq: 1320, amp: 0.42, decay: 0.065 },
      { freq: 1760, amp: 0.22, decay: 0.05 },
      { freq: 2640, amp: 0.08, decay: 0.04 },
    ],
  },
  {
    name: "question",
    duration: 0.75,
    partials: [
      { freq: 659.25, amp: 0.85, decay: 0.13 },
      { freq: 987.77, amp: 0.3, decay: 0.1 },
      { freq: 1318.51, amp: 0.12, decay: 0.08 },
      { freq: 987.77, amp: 0.8, decay: 0.18, start: 0.16 },
      { freq: 1481.65, amp: 0.28, decay: 0.12, start: 0.16 },
    ],
  },
  {
    name: "permission",
    duration: 0.4,
    partials: [
      { freq: 740, amp: 0.8, decay: 0.07 },
      { freq: 1110, amp: 0.2, decay: 0.05 },
      { freq: 740, amp: 0.8, decay: 0.09, start: 0.13 },
      { freq: 1110, amp: 0.2, decay: 0.06, start: 0.13 },
    ],
  },
  {
    name: "error",
    duration: 0.6,
    partials: [
      { freq: 311.13, amp: 0.7, decay: 0.14 },
      { freq: 466.16, amp: 0.2, decay: 0.1 },
      { freq: 233.08, amp: 0.75, decay: 0.22, start: 0.16 },
      { freq: 116.54, amp: 0.2, decay: 0.2, start: 0.16 },
    ],
    gain: 0.8,
  },
]

function render(spec: SoundSpec): Buffer {
  const samples = Math.round(sampleRate * spec.duration)
  const data = new Int16Array(samples)

  for (let i = 0; i < samples; i++) {
    const t = i / sampleRate
    let value = 0
    for (const partial of spec.partials) {
      const start = partial.start ?? 0
      if (t < start) continue
      const local = t - start
      const attack = Math.min(1, local / 0.003)
      const envelope = Math.exp(-local / partial.decay)
      value += partial.amp * envelope * attack * Math.sin(2 * Math.PI * partial.freq * local)
    }
    const softClipped = Math.tanh(value * 0.9)
    const tailFade = Math.min(1, (samples - i) / (sampleRate * 0.01))
    data[i] = Math.round(softClipped * tailFade * 32767 * 0.85 * (spec.gain ?? 1))
  }

  const dataSize = samples * 2
  const buffer = Buffer.alloc(44 + dataSize)
  buffer.write("RIFF", 0)
  buffer.writeUInt32LE(36 + dataSize, 4)
  buffer.write("WAVE", 8)
  buffer.write("fmt ", 12)
  buffer.writeUInt32LE(16, 16)
  buffer.writeUInt16LE(1, 20)
  buffer.writeUInt16LE(1, 22)
  buffer.writeUInt32LE(sampleRate, 24)
  buffer.writeUInt32LE(sampleRate * 2, 28)
  buffer.writeUInt16LE(2, 32)
  buffer.writeUInt16LE(16, 34)
  buffer.write("data", 36)
  buffer.writeUInt32LE(dataSize, 40)
  for (let i = 0; i < samples; i++) {
    buffer.writeInt16LE(data[i]!, 44 + i * 2)
  }
  return buffer
}

const assetsDir = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "assets")
mkdirSync(assetsDir, { recursive: true })

for (const spec of sounds) {
  const buffer = render(spec)
  const outPath = path.join(assetsDir, `${spec.name}.wav`)
  writeFileSync(outPath, buffer)
  console.log(`Wrote ${outPath} (${buffer.length} bytes)`)
}
