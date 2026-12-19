/**
 * Membuat icon aplikasi (favicon, apple-touch-icon, icon PWA) dari pixel-art Koko.
 * Path diambil langsung dari src/shared/ui/primitives/koko.tsx supaya maskot tetap satu sumber.
 * Jalankan ulang bila Koko atau warnanya berubah: `node scripts/generate-app-icons.mjs`.
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { deflateSync } from "node:zlib";

const root = new URL("..", import.meta.url).pathname;
const COLORS = {
  ink: "#1F1B2D",
  "koko-rim": "#F08A24",
  "koko-face": "#FFC46B",
  cream: "#FFF6E5",
  "koko-cheek": "#FF8FB8",
};
const BACKGROUND = COLORS.cream;
const GRID_W = 16;
const GRID_H = 14;

/** Baca path Koko: tiap <path className="fill-X" d="..."> berisi kotak "Mx yhw vh h-w z". */
const source = readFileSync(`${root}src/shared/ui/primitives/koko.tsx`, "utf8");
const layers = [...source.matchAll(/className="fill-([\w-]+)" d="([^"]+)"/g)].map(([, name, d]) => ({
  name,
  color: COLORS[name],
  d,
  rects: [...d.matchAll(/M(\d+) (\d+)h(\d+)v(\d+)/g)].map(([, x, y, w, h]) => ({ x: +x, y: +y, w: +w, h: +h })),
}));
if (layers.length === 0 || layers.some((l) => !l.color)) throw new Error("Path Koko tidak terbaca atau ada warna yang belum dipetakan.");

/** Grid 16x14 berisi warna per piksel (null = transparan). */
const grid = Array.from({ length: GRID_H }, () => Array(GRID_W).fill(null));
for (const layer of layers) for (const r of layer.rects) for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) grid[y][x] = layer.color;

const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));

/** Koko ditaruh di tengah kanvas persegi; `fill` = porsi lebar kanvas yang dipakai Koko. */
function renderPng(size, { fill, background }) {
  const scale = Math.max(1, Math.floor((size * fill) / GRID_W));
  const ox = Math.floor((size - GRID_W * scale) / 2);
  const oy = Math.floor((size - GRID_H * scale) / 2);
  const bg = background ? [...hex(background), 255] : [0, 0, 0, 0];
  const raw = Buffer.alloc(size * (size * 4 + 1));
  for (let y = 0; y < size; y++) {
    const row = y * (size * 4 + 1);
    raw[row] = 0; // filter: none
    for (let x = 0; x < size; x++) {
      const gx = Math.floor((x - ox) / scale);
      const gy = Math.floor((y - oy) / scale);
      const inside = x >= ox && y >= oy && gx < GRID_W && gy < GRID_H;
      const color = inside ? grid[gy][gx] : null;
      const px = color ? [...hex(color), 255] : bg;
      raw.set(px, row + 1 + x * 4);
    }
  }
  return encodePng(size, size, raw);
}

function encodePng(w, h, raw) {
  const chunk = (type, data) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type), data]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(td));
    return Buffer.concat([len, td, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr.set([8, 6, 0, 0, 0], 8); // 8-bit RGBA
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** File .ico boleh langsung membungkus PNG (didukung semua browser modern). */
function encodeIco(png, size) {
  const header = Buffer.alloc(22);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2); // tipe icon
  header.writeUInt16LE(1, 4); // jumlah gambar
  header.writeUInt8(size >= 256 ? 0 : size, 6);
  header.writeUInt8(size >= 256 ? 0 : size, 7);
  header.writeUInt16LE(1, 10); // color planes
  header.writeUInt16LE(32, 12); // bit per piksel
  header.writeUInt32LE(png.length, 14);
  header.writeUInt32LE(22, 18);
  return Buffer.concat([header, png]);
}

function toSvg() {
  const paths = layers.map((l) => `<path fill="${l.color}" d="${l.d}"/>`).join("");
  // viewBox persegi 16x16, Koko digeser 1 piksel ke bawah supaya di tengah.
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -1 16 16" shape-rendering="crispEdges">${paths}</svg>\n`;
}

mkdirSync(`${root}public/icons`, { recursive: true });
const out = {
  "src/app/icon.svg": toSvg(),
  "src/app/favicon.ico": encodeIco(renderPng(32, { fill: 1 }), 32),
  "src/app/apple-icon.png": renderPng(180, { fill: 0.72, background: BACKGROUND }),
  "public/icons/icon-192.png": renderPng(192, { fill: 0.72, background: BACKGROUND }),
  "public/icons/icon-512.png": renderPng(512, { fill: 0.72, background: BACKGROUND }),
  // Maskable: Android memotong icon jadi lingkaran/squircle, jadi Koko dibuat lebih kecil (zona aman 80%).
  "public/icons/icon-maskable-512.png": renderPng(512, { fill: 0.56, background: BACKGROUND }),
};
for (const [path, data] of Object.entries(out)) {
  writeFileSync(`${root}${path}`, data);
  console.log(`tulis ${path}`);
}
