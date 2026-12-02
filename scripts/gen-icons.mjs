// Draws the app icon (gradient wallpaper, glass square, blue check) as PNGs in public/icons/.
// Pure Node, no dependencies: iOS needs a PNG apple-touch-icon and the manifest needs PNG sizes.
// Runs automatically before `npm run dev` and `npm run build`.
import { deflateSync } from 'node:zlib'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const outDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'icons')

// ---- PNG encoding ----
const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  return c >>> 0
})

function crc32(buf) {
  let c = 0xffffffff
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

function chunk(type, data) {
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length)
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data])
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(body))
  return Buffer.concat([len, body, crc])
}

function encodePng(size, rgba) {
  const stride = size * 4
  const raw = Buffer.alloc((stride + 1) * size)
  for (let y = 0; y < size; y++) {
    raw[y * (stride + 1)] = 0 // filter: none
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride)
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(size, 0)
  ihdr.writeUInt32BE(size, 4)
  ihdr[8] = 8 // bit depth
  ihdr[9] = 6 // RGBA
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

// ---- Drawing (signed distance fields, antialiased) ----
const clamp01 = (v) => Math.min(1, Math.max(0, v))
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)

function sdRoundRect(px, py, half, r) {
  const qx = Math.abs(px) - half + r
  const qy = Math.abs(py) - half + r
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r
}

function sdSegment(px, py, ax, ay, bx, by) {
  const pax = px - ax
  const pay = py - ay
  const bax = bx - ax
  const bay = by - ay
  const h = clamp01((pax * bax + pay * bay) / (bax * bax + bay * bay))
  return Math.hypot(pax - bax * h, pay - bay * h)
}

const BASE = [161, 140, 209]
const BLOBS = [
  { x: 0.2, y: 0.18, r: 0.75, c: [255, 154, 139] },
  { x: 0.88, y: 0.35, r: 0.6, c: [94, 231, 223] },
  { x: 0.3, y: 0.95, r: 0.55, c: [255, 211, 110] },
]
const WHITE = [255, 255, 255]
const BLUE = [0, 122, 255]

function render(size) {
  const px = Buffer.alloc(size * size * 4)
  const cover = (d) => clamp01(0.5 - d * size) // d in icon units, negative inside
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x + 0.5) / size
      const v = (y + 0.5) / size
      let col = BASE
      for (const b of BLOBS) {
        const t = Math.pow(clamp01(1 - Math.hypot(u - b.x, v - b.y) / b.r), 2) * 0.9
        col = mix(col, b.c, t)
      }
      const cx = u - 0.5
      const cy = v - 0.5
      const card = sdRoundRect(cx, cy, 0.3, 0.09)
      col = mix(col, WHITE, 0.35 * cover(card))
      col = mix(col, WHITE, 0.5 * cover(Math.abs(card) - 0.004))
      col = mix(col, BLUE, cover(Math.hypot(cx, cy) - 0.17))
      const check =
        Math.min(sdSegment(cx, cy, -0.075, 0.005, -0.02, 0.06), sdSegment(cx, cy, -0.02, 0.06, 0.08, -0.05)) - 0.022
      col = mix(col, WHITE, cover(check))
      const i = (y * size + x) * 4
      px[i] = Math.round(col[0])
      px[i + 1] = Math.round(col[1])
      px[i + 2] = Math.round(col[2])
      px[i + 3] = 255
    }
  }
  return px
}

mkdirSync(outDir, { recursive: true })
for (const [name, size] of [
  ['icon-192.png', 192],
  ['icon-512.png', 512],
  ['apple-touch-icon.png', 180],
]) {
  writeFileSync(join(outDir, name), encodePng(size, render(size)))
}
console.log(`icons written to ${outDir}`)
