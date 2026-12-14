"use client";

/**
 * Generates a high-clarity editorial portrait data URL with subtle motorsport
 * credential framing via our CORS-safe `/api/github/avatar` proxy so faces
 * and avatars remain sharp and immediately recognizable.
 */
export async function generateHalftonePortrait(avatarUrl: string, login: string): Promise<string> {
  const size = 320;

  const outCanvas = document.createElement("canvas");
  outCanvas.width = size;
  outCanvas.height = size;
  const ctx = outCanvas.getContext("2d");
  if (!ctx) return "";

  ctx.fillStyle = "#161920";
  ctx.fillRect(0, 0, size, size);

  try {
    const proxiedUrl = `/api/github/avatar?u=${encodeURIComponent(login)}&url=${encodeURIComponent(avatarUrl)}`;
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.crossOrigin = "anonymous";
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error("Failed to load avatar"));
      image.src = proxiedUrl;
    });

    // Cover-crop at full clarity with subtle contrast & clean saturation preservation
    const srcW = img.naturalWidth || size;
    const srcH = img.naturalHeight || size;
    const scale = Math.max(size / srcW, size / srcH);
    const drawW = srcW * scale;
    const drawH = srcH * scale;
    const dx = (size - drawW) / 2;
    const dy = (size - drawH) / 2;

    ctx.save();
    ctx.filter = "contrast(1.06) brightness(1.02)";
    ctx.drawImage(img, dx, dy, drawW, drawH);
    ctx.restore();

    // Subtle crisp F1 paddock corner ticks & bottom Rosso Corsa telemetry accent strip
    ctx.fillStyle = "#D92B2B";
    ctx.fillRect(0, size - 7, size, 7);

    ctx.strokeStyle = "rgba(244, 239, 227, 0.72)";
    ctx.lineWidth = 2.5;
    const tick = 16;
    ctx.beginPath();
    ctx.moveTo(10, 10 + tick);
    ctx.lineTo(10, 10);
    ctx.lineTo(10 + tick, 10);
    ctx.moveTo(size - 10 - tick, 10);
    ctx.lineTo(size - 10, 10);
    ctx.lineTo(size - 10, 10 + tick);
    ctx.stroke();

    return outCanvas.toDataURL("image/png");
  } catch {
    // Crisp high-contrast monogram fallback if image fetch fails
    ctx.fillStyle = "#161920";
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = "#D92B2B";
    ctx.fillRect(0, size - 7, size, 7);
    ctx.fillStyle = "#F4EFE3";
    const initial = (login[0] || "O").toUpperCase();
    ctx.font = "800 132px 'Avenir Next Condensed', Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(initial, size / 2, size / 2 + 4);
    return outCanvas.toDataURL("image/png");
  }
}
