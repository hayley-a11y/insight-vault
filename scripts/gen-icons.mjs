import { createCanvas } from "canvas";
import fs from "fs";
import path from "path";

function makeIcon(size) {
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext("2d");

  // Background
  ctx.fillStyle = "#15192b";
  const r = size * 0.2;
  ctx.beginPath();
  ctx.moveTo(r, 0);
  ctx.lineTo(size - r, 0);
  ctx.quadraticCurveTo(size, 0, size, r);
  ctx.lineTo(size, size - r);
  ctx.quadraticCurveTo(size, size, size - r, size);
  ctx.lineTo(r, size);
  ctx.quadraticCurveTo(0, size, 0, size - r);
  ctx.lineTo(0, r);
  ctx.quadraticCurveTo(0, 0, r, 0);
  ctx.closePath();
  ctx.fill();

  // "V" letter
  const pad = size * 0.2;
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = size * 0.1;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(pad, pad);
  ctx.lineTo(size / 2, size - pad);
  ctx.lineTo(size - pad, pad);
  ctx.stroke();

  return canvas.toBuffer("image/png");
}

const dir = path.join(process.cwd(), "public/icons");
fs.mkdirSync(dir, { recursive: true });

for (const size of [192, 512]) {
  fs.writeFileSync(path.join(dir, `icon-${size}.png`), makeIcon(size));
  console.log(`Generated ${size}x${size} icon`);
}
