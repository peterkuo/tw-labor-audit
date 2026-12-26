// Custom architectural ledger & scale icon for tw-labor-audit.
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function number(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}

function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([number(data.length), input, number(crc32(input))]);
}

function inRoundedRect(x, y, cx, cy, hw, hh, r) {
  const dx = Math.max(0, Math.abs(x - cx) - (hw - r));
  const dy = Math.max(0, Math.abs(y - cy) - (hh - r));
  return dx * dx + dy * dy <= r * r;
}

mkdirSync('icons', { recursive: true });
for (const n of [180, 192, 512]) {
  const data = Buffer.alloc((n * 3 + 1) * n);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const u = (x + 0.5) / n;
      const v = (y + 0.5) / n;

      // Crisp balance pillar + beam + ledger card frame in warm paper (#f5f3ec) on forest green (#345747)
      const frameOuter = inRoundedRect(u, v, 0.5, 0.5, 0.30, 0.33, 0.06);
      const frameInner = inRoundedRect(u, v, 0.5, 0.5, 0.24, 0.27, 0.03);
      const frameBorder = frameOuter && !frameInner;

      // Horizontal ledger lines + balance bar inside frame
      const line1 = Math.abs(v - 0.37) < 0.025 && Math.abs(u - 0.50) < 0.14;
      const line2 = Math.abs(v - 0.49) < 0.025 && Math.abs(u - 0.47) < 0.11;
      const line3 = Math.abs(v - 0.61) < 0.025 && Math.abs(u - 0.50) < 0.14;

      // Small verification tick at bottom-right inside card
      const checkA = Math.abs((u - 0.58) - (v - 0.50)) < 0.02 && u >= 0.54 && u <= 0.60;
      const checkB = Math.abs((u - 0.60) + (v - 0.52) * 0.85) < 0.02 && u >= 0.60 && u <= 0.67;

      const ink = frameBorder || line1 || line2 || line3 || checkA || checkB;
      data.writeUIntBE(ink ? 0xf5f3ec : 0x345747, y * (n * 3 + 1) + 1 + x * 3, 3);
    }
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([number(n), number(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-' + n + '.png', png);
}
