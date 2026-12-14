"use client";

import * as THREE from "three";

function createCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("2D canvas unavailable");
  return [canvas, ctx];
}

/**
 * Pit-lane asphalt & FIA timing desk surface with metric telemetry grid,
 * red-and-white pit curb strips, and sector markers.
 */
export function createCuttingMatTextures(): {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 2048;
  const [canvas, ctx] = createCanvas(size, size);

  // Dark pit-lane asphalt radial surface
  const bgGrad = ctx.createRadialGradient(size * 0.48, size * 0.46, 120, size * 0.5, size * 0.5, size * 0.78);
  bgGrad.addColorStop(0, "#232832");
  bgGrad.addColorStop(0.55, "#171A22");
  bgGrad.addColorStop(1, "#0E1015");
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, size, size);

  // Subtle asphalt aggregate grain
  for (let i = 0; i < 28000; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.02)" : "rgba(0,0,0,0.04)";
    ctx.fillRect(x, y, 2, 2);
  }

  const margin = 128;
  const inner = size - margin * 2;
  const cols = 26;
  const step = inner / cols;

  // Minor grid lines (half step)
  ctx.strokeStyle = "rgba(244, 239, 227, 0.05)";
  ctx.lineWidth = 1;
  for (let i = 0; i <= cols * 2; i++) {
    const pos = margin + (i * step) / 2;
    ctx.beginPath();
    ctx.moveTo(pos, margin);
    ctx.lineTo(pos, size - margin);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(margin, pos);
    ctx.lineTo(size - margin, pos);
    ctx.stroke();
  }

  // Major telemetry grid lines
  ctx.strokeStyle = "rgba(244, 239, 227, 0.14)";
  ctx.lineWidth = 1.5;
  for (let i = 0; i <= cols; i++) {
    const pos = margin + i * step;
    ctx.beginPath();
    ctx.moveTo(pos, margin);
    ctx.lineTo(pos, size - margin);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(margin, pos);
    ctx.lineTo(size - margin, pos);
    ctx.stroke();
  }

  // FIA Red & Cream alternating pit-curb strip along top and bottom border
  const curbSegs = 26;
  const curbW = inner / curbSegs;
  for (let i = 0; i < curbSegs; i++) {
    ctx.fillStyle = i % 2 === 0 ? "rgba(217, 43, 43, 0.72)" : "rgba(244, 239, 227, 0.65)";
    ctx.fillRect(margin + i * curbW, margin - 10, curbW, 8);
    ctx.fillRect(margin + i * curbW, size - margin + 2, curbW, 8);
  }

  // Outer perimeter timing border
  ctx.strokeStyle = "rgba(244, 239, 227, 0.34)";
  ctx.lineWidth = 2;
  ctx.strokeRect(margin, margin, inner, inner);

  // Sector & grid numbers along perimeter
  ctx.fillStyle = "rgba(244, 239, 227, 0.5)";
  ctx.font = "600 16px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (let i = 2; i < cols; i += 2) {
    const pos = margin + i * step;
    ctx.fillText(`S${String(i).padStart(2, "0")}`, pos, margin - 32);
    ctx.fillText(`S${String(i).padStart(2, "0")}`, pos, size - margin + 32);
    ctx.fillText(String(i), margin - 30, pos);
    ctx.fillText(String(i), size - margin + 30, pos);
  }

  // Starting-grid style diagonal corner brackets
  ctx.strokeStyle = "rgba(217, 43, 43, 0.42)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(margin, margin + step * 4);
  ctx.lineTo(margin + step * 4, margin);
  ctx.moveTo(size - margin - step * 4, size - margin);
  ctx.lineTo(size - margin, size - margin - step * 4);
  ctx.stroke();

  // Bottom-left pit-wall stencil label
  ctx.fillStyle = "rgba(244, 239, 227, 0.56)";
  ctx.textAlign = "left";
  ctx.font = "700 16px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.fillText("OPENSOURCE WRAPPED // PIT WALL TIMING DESK · 2026", margin + 8, size - margin + 62);

  // Subtle asphalt roughness map
  const [rCanvas, rCtx] = createCanvas(512, 512);
  rCtx.fillStyle = "#c8c8c8";
  rCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 8000; i++) {
    const shade = 175 + Math.floor(Math.random() * 55);
    rCtx.fillStyle = `rgb(${shade},${shade},${shade})`;
    rCtx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;

  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(4, 4);

  return { map, roughnessMap };
}

/**
 * Generates an architectural pit-garage gantry truss spotlight gobo texture
 * for `SpotLight.map`, giving subtle studio gantry contrast while keeping the
 * paddock pass vividly illuminated in the center.
 */
export function createCanopyShadowTexture(): THREE.CanvasTexture {
  const size = 512;
  const [canvas, ctx] = createCanvas(size, size);

  ctx.fillStyle = "#fff9ef";
  ctx.fillRect(0, 0, size, size);

  ctx.save();
  ctx.filter = "blur(14px)";
  ctx.strokeStyle = "rgba(38, 44, 58, 0.34)";
  ctx.lineWidth = 14;

  // Perimeter garage truss beams (leaving bright central spotlight bay)
  for (let i = -2; i <= 6; i++) {
    const offset = i * 95;
    if (i >= 1 && i <= 3) continue;
    ctx.beginPath();
    ctx.moveTo(offset, -20);
    ctx.lineTo(offset + 180, size + 20);
    ctx.stroke();
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates carbon-weave / pebbled motorsport leather bump texture.
 */
export function createLeatherBumpTexture(): THREE.CanvasTexture {
  const size = 512;
  const [canvas, ctx] = createCanvas(size, size);
  ctx.fillStyle = "#7a7a7a";
  ctx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 8) {
    for (let x = 0; x < size; x += 8) {
      const parity = ((x + y) / 8) % 2 === 0;
      ctx.fillStyle = parity ? "#929292" : "#646464";
      ctx.fillRect(x, y, 7, 7);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 22);
  return tex;
}

/**
 * Renders the front and back F1 Paddock Pass cover textures with Rosso Corsa
 * spine trim, racing circuit contour lines, titanium foil borders, and crest.
 */
export function createPassportCoverTextures(year = 2026): {
  frontMap: THREE.CanvasTexture;
  frontRoughnessMap: THREE.CanvasTexture;
  backMap: THREE.CanvasTexture;
  insideLeftMap: THREE.CanvasTexture;
} {
  const w = 1024;
  const h = 1408;

  // 1. Front Cover: Matte Carbon Obsidian with Rosso Corsa Spine Stripe
  const [fCanvas, fCtx] = createCanvas(w, h);
  const coverGrad = fCtx.createLinearGradient(0, 0, w, h);
  coverGrad.addColorStop(0, "#1D222D");
  coverGrad.addColorStop(0.55, "#151922");
  coverGrad.addColorStop(1, "#0F1219");
  fCtx.fillStyle = coverGrad;
  fCtx.fillRect(0, 0, w, h);

  // Subtle Grand Prix circuit contour loops in dark carbon ink
  fCtx.save();
  fCtx.strokeStyle = "rgba(244, 239, 227, 0.06)";
  fCtx.lineWidth = 2.4;
  for (let ring = 0; ring < 14; ring++) {
    const inset = 95 + ring * 26;
    fCtx.beginPath();
    fCtx.roundRect(inset, inset * 1.15, w - inset * 2 + 20, h - inset * 2.3, 120);
    fCtx.stroke();
  }
  fCtx.restore();

  // Rosso Corsa Racing Spine Stripe
  fCtx.fillStyle = "#D92B2B";
  fCtx.fillRect(0, 0, 54, h);
  fCtx.fillStyle = "rgba(255, 255, 255, 0.14)";
  fCtx.fillRect(54, 0, 5, h);

  // Fine Titanium & Gold editorial frame
  fCtx.strokeStyle = "rgba(229, 188, 56, 0.42)";
  fCtx.lineWidth = 2.5;
  fCtx.strokeRect(80, 38, w - 118, h - 76);

  // Checkered micro-bar at top right
  for (let c = 0; c < 8; c++) {
    for (let r = 0; r < 2; r++) {
      fCtx.fillStyle = (c + r) % 2 === 0 ? "#F4EFE3" : "#151922";
      fCtx.fillRect(w - 170 + c * 14, 62 + r * 14, 14, 14);
    }
  }

  // Foil micro headers
  fCtx.fillStyle = "rgba(244, 239, 227, 0.85)";
  fCtx.font = "700 20px ui-monospace, SFMono-Regular, Menlo, monospace";
  fCtx.textAlign = "left";
  fCtx.fillText("PADDOCK EDITION", 112, 86);
  fCtx.fillStyle = "#E5BC38";
  fCtx.fillText(`SEASON ${year}`, 112, 118);

  // Title: OpenSource / PADDOCK PASS
  fCtx.fillStyle = "#F4EFE3";
  fCtx.textAlign = "center";
  fCtx.font = "italic 400 72px 'Iowan Old Style', Georgia, serif";
  fCtx.fillText("OpenSource", w / 2 + 26, 220);
  fCtx.fillStyle = "#D92B2B";
  fCtx.font = "800 50px 'Avenir Next', 'Helvetica Neue', Arial, sans-serif";
  fCtx.fillText("PADDOCK PASS", w / 2 + 26, 282);

  // Centerpiece Dot-Matrix Racing Circuit + Apex Git-Diff Emblem
  const [rCanvas, rCtx] = createCanvas(w, h);
  rCtx.fillStyle = "#b8b8b8";
  rCtx.fillRect(0, 0, w, h);

  const cols = 25;
  const rows = 21;
  const dotSpacing = 22;
  const startX = w / 2 + 24 - ((cols - 1) * dotSpacing) / 2;
  const startY = h * 0.56 - ((rows - 1) * dotSpacing) / 2;

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      // Swept F1 aero circuit / chicane loop + starting grid bars
      const nx = (col - 12) / 11;
      const ny = (row - 10) / 9;
      const outerTrack = Math.abs(Math.hypot(nx * 0.92, ny * 1.08) - 0.82) < 0.14;
      const innerChicane =
        row >= 6 && row <= 14 && Math.abs(col - (10 + Math.sin((row - 6) * 0.55) * 4)) < 1.2;
      const startGrid = col === 12 && (row === 2 || row === 18);
      const pitApex = Math.hypot(col - 17, row - 10) <= 1.8;

      if (outerTrack || innerChicane || startGrid || pitApex) {
        const px = startX + col * dotSpacing;
        const py = startY + row * dotSpacing;
        const isRed = innerChicane || pitApex;
        const isGold = startGrid;
        fCtx.fillStyle = isGold
          ? "#E5BC38"
          : isRed
            ? "#D92B2B"
            : "rgba(244, 239, 227, 0.9)";
        fCtx.beginPath();
        fCtx.arc(px, py, isRed ? 7.2 : 6.4, 0, Math.PI * 2);
        fCtx.fill();

        rCtx.fillStyle = "#363636";
        rCtx.beginPath();
        rCtx.arc(px, py, 7, 0, Math.PI * 2);
        rCtx.fill();
      }
    }
  }

  // Bottom scrutineered inscription
  fCtx.fillStyle = "rgba(244, 239, 227, 0.72)";
  fCtx.font = "600 18px ui-monospace, SFMono-Regular, Menlo, monospace";
  fCtx.textAlign = "center";
  fCtx.fillText("SCRUTINEERED PUBLIC GITHUB TELEMETRY", w / 2 + 24, h - 92);

  // 2. Back Cover
  const [bCanvas, bCtx] = createCanvas(w, h);
  bCtx.fillStyle = coverGrad;
  bCtx.fillRect(0, 0, w, h);
  bCtx.fillStyle = "#D92B2B";
  bCtx.fillRect(w - 54, 0, 54, h);
  bCtx.strokeStyle = "rgba(229, 188, 56, 0.28)";
  bCtx.lineWidth = 2;
  bCtx.strokeRect(38, 38, w - 118, h - 76);

  bCtx.fillStyle = "rgba(244, 239, 227, 0.72)";
  bCtx.font = "700 18px ui-monospace, SFMono-Regular, Menlo, monospace";
  bCtx.textAlign = "center";
  bCtx.fillText("OPENSOURCE WRAPPED // PADDOCK ARCHIVE", w / 2 - 24, h - 88);

  // 3. Inside Front Cover (Rosso Corsa Pit-Lane Endpaper)
  const [iCanvas, iCtx] = createCanvas(w, h);
  iCtx.fillStyle = "#8C1D1D";
  iCtx.fillRect(0, 0, w, h);
  iCtx.strokeStyle = "rgba(244, 239, 227, 0.24)";
  iCtx.lineWidth = 2;
  iCtx.strokeRect(48, 48, w - 96, h - 96);
  iCtx.fillStyle = "rgba(244, 239, 227, 0.72)";
  iCtx.font = "700 19px ui-monospace, SFMono-Regular, Menlo, monospace";
  iCtx.textAlign = "center";
  iCtx.fillText("FIA-INSPIRED PUBLIC CODE TELEMETRY", w / 2, h * 0.48);
  iCtx.font = "400 24px Georgia, serif";
  iCtx.fillStyle = "#F4EFE3";
  iCtx.fillText("Every lap and pull request verified against source records.", w / 2, h * 0.53);

  const frontMap = new THREE.CanvasTexture(fCanvas);
  frontMap.colorSpace = THREE.SRGBColorSpace;
  frontMap.anisotropy = 8;

  const frontRoughnessMap = new THREE.CanvasTexture(rCanvas);

  const backMap = new THREE.CanvasTexture(bCanvas);
  backMap.colorSpace = THREE.SRGBColorSpace;
  backMap.anisotropy = 8;

  const insideLeftMap = new THREE.CanvasTexture(iCanvas);
  insideLeftMap.colorSpace = THREE.SRGBColorSpace;

  return { frontMap, frontRoughnessMap, backMap, insideLeftMap };
}

/**
 * Generates crisp motorsport pit-lane ephemera tabs peeking around the Paddock Pass.
 */
export function createEphemeraTextures(): {
  postcardTex: THREE.CanvasTexture;
  barcodeTicketTex: THREE.CanvasTexture;
  stickerTabTex: THREE.CanvasTexture;
} {
  // Top peeking Pit-Lane Credential Slip
  const [pCanvas, pCtx] = createCanvas(512, 320);
  pCtx.fillStyle = "#F4EFE3";
  pCtx.fillRect(0, 0, 512, 320);
  pCtx.fillStyle = "#D92B2B";
  pCtx.fillRect(0, 0, 512, 92);
  pCtx.fillStyle = "#F4EFE3";
  pCtx.font = "800 30px ui-monospace, SFMono-Regular, Menlo, monospace";
  pCtx.fillText("PIT LANE ACCESS // ALL AREAS", 28, 56);
  pCtx.fillStyle = "#15171A";
  pCtx.font = "700 28px 'Avenir Next', sans-serif";
  pCtx.fillText("OPENSOURCE GRAND PRIX", 28, 146);

  // Bottom peeking Timing & Scoring Barcode Tag
  const [tCanvas, tCtx] = createCanvas(512, 260);
  tCtx.fillStyle = "#F4EFE3";
  tCtx.fillRect(0, 0, 512, 260);
  tCtx.fillStyle = "#E5BC38";
  tCtx.fillRect(0, 0, 512, 48);
  tCtx.fillStyle = "#15171A";
  tCtx.font = "700 21px ui-monospace, SFMono-Regular, Menlo, monospace";
  tCtx.fillText("TIMING & SCORING // VERIFIED", 24, 31);
  let x = 28;
  for (let i = 0; i < 42; i++) {
    const bw = ((i * 7 + 3) % 5) * 2 + 2;
    tCtx.fillRect(x, 76, bw, 128);
    x += bw + ((i * 3) % 4) * 2 + 3;
    if (x > 480) break;
  }

  // Right peeking Rosso Corsa Tire Compound Sticker Tab
  const [sCanvas, sCtx] = createCanvas(256, 384);
  sCtx.fillStyle = "#F4EFE3";
  sCtx.beginPath();
  sCtx.roundRect(10, 10, 236, 364, 18);
  sCtx.fill();
  sCtx.fillStyle = "#D92B2B";
  sCtx.beginPath();
  sCtx.roundRect(24, 24, 208, 336, 12);
  sCtx.fill();
  sCtx.fillStyle = "#F4EFE3";
  sCtx.font = "800 54px 'Avenir Next', sans-serif";
  sCtx.textAlign = "center";
  sCtx.fillText("26", 128, 208);

  const postcardTex = new THREE.CanvasTexture(pCanvas);
  postcardTex.colorSpace = THREE.SRGBColorSpace;
  const barcodeTicketTex = new THREE.CanvasTexture(tCanvas);
  barcodeTicketTex.colorSpace = THREE.SRGBColorSpace;
  const stickerTabTex = new THREE.CanvasTexture(sCanvas);
  stickerTabTex.colorSpace = THREE.SRGBColorSpace;

  return { postcardTex, barcodeTicketTex, stickerTabTex };
}
