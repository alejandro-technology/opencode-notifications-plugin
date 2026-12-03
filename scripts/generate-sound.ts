import { mkdirSync, writeFileSync } from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const sampleRate = 44100
const duration = 0.45

const partials = [
  { freq: 880, amp: 1.0, decay: 0.085 },
  { freq: 1320, amp: 0.42, decay: 0.065 },
  { freq: 1760, amp: 0.22, decay: 0.05 },
  { freq: 2640, amp: 0.08, decay: 0.04 },
]

const samples = Math.round(sampleRate * duration)
const data = new Int16Array(samples)

for (let i = 0; i < samples; i++) {
  const t = i / sampleRate
  let value = 0
  for (const partial of partials) {
    const envelope = Math.exp(-t / partial.decay)
    const attack = Math.min(1, t / 0.003)
    value += partial.amp * envelope * attack * Math.sin(2 * Math.PI * partial.freq * t)
  }
  const softClipped = Math.tanh(value * 0.9)
  const tailFade = Math.min(1, (samples - i) / (sampleRate * 0.01))
  data[i] = Math.round(softClipped * tailFade * 32767 * 0.85)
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

const outPath = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "assets", "sound.wav")
mkdirSync(path.dirname(outPath), { recursive: true })
writeFileSync(outPath, buffer)
console.log(`Wrote ${outPath} (${buffer.length} bytes)`)
