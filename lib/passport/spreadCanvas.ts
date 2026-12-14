"use client";

import type { YearbookReportSnapshot } from "@/lib/reportTypes";
import type { SpreadIndex } from "./types";

const PAGE_W = 768;
const PAGE_H = 1056;

function createPageCanvas(): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement("canvas");
  canvas.width = PAGE_W;
  canvas.height = PAGE_H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("2D canvas unavailable");
  return [canvas, ctx];
}

function drawPaperBase(ctx: CanvasRenderingContext2D, bg = "#F4EFE3") {
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, PAGE_W, PAGE_H);
  // Subtle organic paper flecks
  for (let i = 0; i < 2400; i++) {
    const x = (i * 197) % PAGE_W;
    const y = (i * 313) % PAGE_H;
    ctx.fillStyle = i % 2 === 0 ? "rgba(18,22,20,0.018)" : "rgba(255,255,255,0.035)";
    ctx.fillRect(x, y, 2, 2);
  }
}

function drawPageHeader(
  ctx: CanvasRenderingContext2D,
  chapterNum: string,
  eyebrow: string,
  darkText = true,
) {
  ctx.fillStyle = darkText ? "rgba(24,28,32,0.58)" : "rgba(245,242,234,0.72)";
  ctx.font = "700 18px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.textAlign = "left";
  ctx.fillText(`${chapterNum}  ${eyebrow}`, 54, 62);
}

function drawSpineShading(ctx: CanvasRenderingContext2D, side: "left" | "right") {
  const grad =
    side === "left"
      ? ctx.createLinearGradient(PAGE_W - 60, 0, PAGE_W, 0)
      : ctx.createLinearGradient(0, 0, 60, 0);
  if (side === "left") {
    grad.addColorStop(0, "rgba(0,0,0,0)");
    grad.addColorStop(1, "rgba(12,16,24,0.16)");
  } else {
    grad.addColorStop(0, "rgba(12,16,24,0.16)");
    grad.addColorStop(1, "rgba(0,0,0,0)");
  }
  ctx.fillStyle = grad;
  ctx.fillRect(side === "left" ? PAGE_W - 60 : 0, 0, 60, PAGE_H);
}

/**
 * Draws engraved Grand Prix circuit map & telemetry curve onto Spread 4 canvas.
 */
function drawEngravedMountainArtwork(ctx: CanvasRenderingContext2D, yBottom: number) {
  ctx.save();
  ctx.fillStyle = "#151922";
  ctx.fillRect(46, yBottom - 300, PAGE_W - 92, 300);

  // Subtle sector telemetry grid
  ctx.strokeStyle = "rgba(244, 239, 227, 0.1)";
  ctx.lineWidth = 1;
  for (let gx = 90; gx < PAGE_W - 60; gx += 75) {
    ctx.beginPath();
    ctx.moveTo(gx, yBottom - 300);
    ctx.lineTo(gx, yBottom);
    ctx.stroke();
  }

  // Grand Prix circuit loop trace in warm vellum + Rosso Corsa S1 sector highlight
  ctx.strokeStyle = "#F4EFE3";
  ctx.lineWidth = 7;
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(130, yBottom - 95);
  ctx.bezierCurveTo(110, yBottom - 220, 260, yBottom - 245, 360, yBottom - 190);
  ctx.bezierCurveTo(450, yBottom - 140, 515, yBottom - 235, 625, yBottom - 195);
  ctx.bezierCurveTo(680, yBottom - 165, 645, yBottom - 70, 505, yBottom - 75);
  ctx.lineTo(205, yBottom - 75);
  ctx.closePath();
  ctx.stroke();

  ctx.strokeStyle = "#D92B2B";
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(130, yBottom - 95);
  ctx.bezierCurveTo(110, yBottom - 220, 260, yBottom - 245, 360, yBottom - 190);
  ctx.stroke();

  // Start/finish checkered marker
  ctx.fillStyle = "#E5BC38";
  ctx.fillRect(285, yBottom - 90, 12, 30);
  ctx.restore();
}

/**
 * Paints both pages of any spread (1..5) onto high-DPI canvases for the 3D book & turning curl mesh.
 */
export function renderSpreadPageCanvases(
  spreadIndex: SpreadIndex,
  report: YearbookReportSnapshot | null,
  halftonePortraitImg: HTMLImageElement | null,
): { leftCanvas: HTMLCanvasElement; rightCanvas: HTMLCanvasElement } {
  const [lCanvas, lCtx] = createPageCanvas();
  const [rCanvas, rCtx] = createPageCanvas();
  const analytics = report?.analytics;
  const login = report?.profile.login || "OPENSOURCE";

  if (spreadIndex === 0 || spreadIndex === 6) {
    drawPaperBase(lCtx, "#F4EFE3");
    drawPaperBase(rCtx, "#F4EFE3");
    drawSpineShading(lCtx, "left");
    drawSpineShading(rCtx, "right");
    return { leftCanvas: lCanvas, rightCanvas: rCanvas };
  }

  if (spreadIndex === 1) {
    // LEFT: Driver Credential Page
    drawPaperBase(lCtx, "#F3EFE4");
    drawPageHeader(lCtx, "01", "DRIVER CREDENTIAL", true);

    // Crisp Driver Photo Frame
    lCtx.fillStyle = "#161920";
    lCtx.fillRect(54, 108, 310, 310);
    if (halftonePortraitImg) {
      lCtx.drawImage(halftonePortraitImg, 54, 108, 310, 310);
    }
    lCtx.strokeStyle = "#D92B2B";
    lCtx.lineWidth = 5;
    lCtx.strokeRect(54, 108, 310, 310);

    // Right stats column on credential page
    const statX = 400;
    lCtx.fillStyle = "rgba(24,28,32,0.55)";
    lCtx.font = "700 16px ui-monospace, SFMono-Regular, Menlo, monospace";
    lCtx.fillText("PUBLIC REPOS", statX, 134);
    lCtx.fillStyle = "#15171A";
    lCtx.font = "800 54px 'Avenir Next', Arial, sans-serif";
    lCtx.fillText(String(report?.metrics.publicRepositories ?? 0), statX, 188);

    lCtx.fillStyle = "rgba(24,28,32,0.55)";
    lCtx.font = "700 16px ui-monospace, SFMono-Regular, Menlo, monospace";
    lCtx.fillText("PULL REQUESTS", statX, 250);
    lCtx.fillStyle = "#D92B2B";
    lCtx.font = "800 54px 'Avenir Next', Arial, sans-serif";
    lCtx.fillText(String(report?.metrics.authoredPullRequests ?? 0), statX, 304);

    lCtx.fillStyle = "rgba(24,28,32,0.55)";
    lCtx.font = "700 16px ui-monospace, SFMono-Regular, Menlo, monospace";
    lCtx.fillText("ACTIVE ROUNDS", statX, 366);
    lCtx.fillStyle = "#15171A";
    lCtx.font = "800 54px 'Avenir Next', Arial, sans-serif";
    lCtx.fillText(String(analytics?.activeMonthCount ?? 0), statX, 420);

    // Bold condensed uppercase display name
    lCtx.fillStyle = "#15171A";
    lCtx.font = "800 66px 'Avenir Next Condensed', 'Arial Narrow', Impact, sans-serif";
    const displayName = (report?.profile.name || login).toUpperCase().slice(0, 18);
    lCtx.fillText(displayName, 54, 575);

    // Machine-readable scrutineering code (MRZ)
    lCtx.fillStyle = "rgba(32,38,44,0.68)";
    lCtx.font = "600 19px ui-monospace, SFMono-Regular, Menlo, monospace";
    const mrzLogin = login.toUpperCase().replace(/[^A-Z0-9]/g, "<");
    lCtx.fillText(`P<GITHUB<<${mrzLogin}<<<<<<<<<<<<<<<<<<<<`.slice(0, 36), 54, 920);
    lCtx.fillText(`2026<<PADDOCK<<<${report?.slug.slice(0, 8).toUpperCase() || "PUBLIC"}<<<<<<<<<<<<`.slice(0, 36), 54, 956);

    // RIGHT: 12 ROUNDS, STAMPED
    drawPaperBase(rCtx, "#F3EFE4");
    rCtx.fillStyle = "#171A1F";
    rCtx.font = "800 50px 'Avenir Next Condensed', 'Arial Narrow', sans-serif";
    rCtx.fillText("12 ROUNDS, STAMPED", 54, 140);

    const months = analytics?.months || [];
    for (let i = 0; i < 12; i++) {
      const col = i % 4;
      const row = Math.floor(i / 4);
      const cx = 136 + col * 165;
      const cy = 320 + row * 185;
      const m = months[i] || { label: "M", count: 0 };
      const isPeak = analytics?.busiestMonth?.label === m.label && m.count > 0;
      const active = m.count > 0;

      rCtx.save();
      rCtx.beginPath();
      rCtx.arc(cx, cy, 62, 0, Math.PI * 2);
      if (isPeak) {
        rCtx.fillStyle = "#D92B2B";
        rCtx.fill();
        rCtx.strokeStyle = "#15171A";
        rCtx.lineWidth = 4;
        rCtx.stroke();
      } else {
        rCtx.fillStyle = active ? "rgba(21,23,26,0.06)" : "transparent";
        rCtx.fill();
        rCtx.strokeStyle = active ? "#15171A" : "rgba(21,23,26,0.22)";
        rCtx.lineWidth = active ? 4 : 2;
        rCtx.stroke();
      }
      rCtx.fillStyle = isPeak ? "#F5F2EA" : active ? "#15171A" : "rgba(21,23,26,0.38)";
      rCtx.textAlign = "center";
      rCtx.font = "800 28px 'Avenir Next', sans-serif";
      rCtx.fillText(m.label, cx, cy + 4);
      rCtx.font = "600 15px ui-monospace, SFMono-Regular, Menlo, monospace";
      rCtx.fillText(active ? `${m.count}` : "—", cx, cy + 32);
      rCtx.restore();
    }

    // Tilted PADDOCK @login pass sticker at bottom-right
    rCtx.save();
    rCtx.translate(560, 885);
    rCtx.rotate(-0.08);
    rCtx.fillStyle = "#D92B2B";
    rCtx.beginPath();
    rCtx.roundRect(-140, -68, 280, 136, 8);
    rCtx.fill();
    rCtx.fillStyle = "#FFFFFF";
    rCtx.fillRect(-130, -24, 260, 74);
    rCtx.textAlign = "center";
    rCtx.font = "800 22px ui-monospace, Menlo, monospace";
    rCtx.fillText("PADDOCK", 0, -35);
    rCtx.fillStyle = "#1A1B1E";
    rCtx.font = "italic 700 32px Georgia, serif";
    rCtx.fillText(`@${login.slice(0, 14)}`, 0, 22);
    rCtx.restore();
  } else if (spreadIndex === 2) {
    // SPREAD 2: ROSSO CORSA CONSTRUCTORS & CIRCUITS
    drawPaperBase(lCtx, "#D92B2B");
    drawPageHeader(lCtx, "02", "CONSTRUCTORS & CIRCUITS", false);
    const bigVal =
      analytics?.totalContributions ??
      (report?.metrics.authoredPullRequests ?? 0) + (report?.metrics.authoredIssues ?? 0);
    lCtx.fillStyle = "#F4EFE3";
    lCtx.font = "800 220px 'Avenir Next Condensed', Impact, sans-serif";
    lCtx.fillText(String(bigVal), 50, 405);
    lCtx.font = "italic 600 32px Georgia, serif";
    lCtx.fillText(
      analytics?.totalContributions !== null ? "total contributions." : "authored PRs & issues.",
      56,
      465,
    );

    const orgs = analytics?.organizations || [];
    if (orgs.length > 0) {
      lCtx.font = "700 16px ui-monospace, Menlo, monospace";
      lCtx.fillStyle = "rgba(244,239,227,0.85)";
      lCtx.fillText("CONSTRUCTORS & COMMUNITIES", 56, 555);
      orgs.slice(0, 4).forEach((org, idx) => {
        const ox = 56 + (idx % 2) * 326;
        const oy = 582 + Math.floor(idx / 2) * 76;
        lCtx.fillStyle = "rgba(244,239,227,0.92)";
        lCtx.beginPath();
        lCtx.roundRect(ox, oy, 308, 60, 6);
        lCtx.fill();
        lCtx.fillStyle = "#16181A";
        lCtx.font = "700 20px 'Avenir Next', sans-serif";
        lCtx.fillText(`@${org.login.slice(0, 18)}`, ox + 16, oy + 38);
      });
    }

    drawPaperBase(rCtx, "#D92B2B");
    rCtx.fillStyle = "#F4EFE3";
    rCtx.font = "700 62px 'Avenir Next', sans-serif";
    rCtx.fillText(String(report?.metrics.publicRepositories ?? 0), 54, 145);
    rCtx.font = "600 16px ui-monospace, Menlo, monospace";
    rCtx.fillText("PUBLIC REPOS", 54, 175);

    rCtx.font = "700 62px 'Avenir Next', sans-serif";
    rCtx.fillText(String(report?.metrics.authoredPullRequests ?? 0), 54, 255);
    rCtx.font = "600 16px ui-monospace, Menlo, monospace";
    rCtx.fillText("AUTHORED PRs", 54, 285);

    const contribRepos = analytics?.contributedRepositories || [];
    if (contribRepos.length > 0) {
      rCtx.font = "700 15px ui-monospace, Menlo, monospace";
      rCtx.fillStyle = "rgba(244,239,227,0.85)";
      rCtx.fillText("CIRCUITS CONTRIBUTED TO", 54, 355);
      contribRepos.slice(0, 4).forEach((repo, idx) => {
        const ry = 384 + idx * 54;
        rCtx.fillStyle = "rgba(244,239,227,0.9)";
        rCtx.beginPath();
        rCtx.roundRect(54, ry, 272, 42, 6);
        rCtx.fill();
        rCtx.fillStyle = "#16181A";
        rCtx.font = "700 16px ui-monospace, Menlo, monospace";
        rCtx.fillText(repo.fullName.slice(0, 22), 68, ry + 26);
      });
    }

    // Barcode card panel on right half
    rCtx.fillStyle = "#EFEAE0";
    rCtx.beginPath();
    rCtx.roundRect(350, 74, 360, 910, 14);
    rCtx.fill();

    const barcode = analytics?.monthlyBarcode || [];
    const monthLabels = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
    for (let m = 0; m < 12; m++) {
      const y = 138 + m * 68;
      rCtx.fillStyle = "rgba(22,24,26,0.55)";
      rCtx.font = "700 14px ui-monospace, Menlo, monospace";
      rCtx.fillText(monthLabels[m], 372, y + 26);
      const row = barcode[m] || [];
      for (let b = 0; b < 15; b++) {
        const weight = row[b] || 0;
        const barW = weight > 0 ? Math.max(3, Math.round(weight * 12)) : 2;
        rCtx.fillStyle = weight > 0 ? "#181A1D" : "rgba(24,26,29,0.12)";
        rCtx.fillRect(425 + b * 17, y, barW, 42);
      }
    }
  } else if (spreadIndex === 3) {
    // SPREAD 3: OCHRE YELLOW + CREAM TIMELINE (Reference 6)
    drawPaperBase(lCtx, "#E6BE42");
    drawPageHeader(lCtx, "03", "THE DEFINING WORK", true);
    const hlCount = analytics?.highlights.length ?? 0;
    lCtx.fillStyle = "#181A1A";
    lCtx.font = "800 180px 'Avenir Next Condensed', Impact, sans-serif";
    lCtx.fillText(String(hlCount), 56, 360);
    lCtx.font = "italic 600 32px Georgia, serif";
    lCtx.fillText("verified work highlights.", 56, 420);

    // Bold horizontal barcode accent
    for (let i = 0; i < 36; i++) {
      const bw = ((i * 5 + 2) % 4) * 3 + 2;
      lCtx.fillRect(56 + i * 16, 470, bw, 78);
    }

    drawPaperBase(rCtx, "#F4EFE3");
    rCtx.fillStyle = "#181A1A";
    rCtx.font = "700 38px Georgia, serif";
    rCtx.fillText("Work you shipped.", 56, 130);

    const highlights = analytics?.highlights || [];
    highlights.slice(0, 5).forEach((hl, idx) => {
      const y = 220 + idx * 145;
      rCtx.fillStyle = idx % 2 === 0 ? "#2F4EC8" : "#EB5E4B";
      rCtx.beginPath();
      rCtx.roundRect(56, y, 76, 76, 10);
      rCtx.fill();
      rCtx.fillStyle = "#F4EFE3";
      rCtx.font = "800 18px ui-monospace, Menlo, monospace";
      rCtx.textAlign = "center";
      rCtx.fillText(hl.badge, 94, y + 44);
      rCtx.textAlign = "left";
      rCtx.fillStyle = "#1A1D21";
      rCtx.font = "700 22px 'Avenir Next', sans-serif";
      rCtx.fillText(hl.title.slice(0, 36), 152, y + 34);
      rCtx.fillStyle = "rgba(26,29,33,0.6)";
      rCtx.font = "600 16px ui-monospace, Menlo, monospace";
      rCtx.fillText(hl.repository.slice(0, 34), 152, y + 66);
    });
  } else if (spreadIndex === 4) {
    // SPREAD 4: TECHNICAL DNA + ENGRAVED MOUNTAIN + PASS CARD (Reference 7 + 05)
    drawPaperBase(lCtx, "#F4EFE3");
    drawPageHeader(lCtx, "04", "TECHNICAL DNA", true);
    const langs = analytics?.languages || [];
    lCtx.fillStyle = "#2F4EC8";
    lCtx.font = "800 120px 'Avenir Next Condensed', sans-serif";
    lCtx.fillText(String(langs.length), 56, 230);
    lCtx.fillStyle = "#191C20";
    lCtx.font = "italic 600 28px Georgia, serif";
    lCtx.fillText("languages observed in repos.", 56, 275);
    drawEngravedMountainArtwork(lCtx, 980);

    drawPaperBase(rCtx, "#F4EFE3");
    // Green-header pass card (Reference 7)
    rCtx.fillStyle = "#FFFFFF";
    rCtx.beginPath();
    rCtx.roundRect(64, 150, PAGE_W - 128, 430, 14);
    rCtx.fill();
    rCtx.fillStyle = "#2C8C5A";
    rCtx.fillRect(64, 150, PAGE_W - 128, 68);
    rCtx.fillStyle = "#FFFFFF";
    rCtx.font = "700 20px ui-monospace, Menlo, monospace";
    rCtx.fillText("TECHNICAL DNA · REPOSITORY METADATA", 92, 192);

    langs.slice(0, 4).forEach((lang, idx) => {
      const y = 278 + idx * 72;
      rCtx.fillStyle = lang.color;
      rCtx.fillRect(92, y - 22, 18, 28);
      rCtx.fillStyle = "#171A1E";
      rCtx.font = "700 28px 'Avenir Next', sans-serif";
      rCtx.fillText(lang.name, 128, y);
      rCtx.textAlign = "right";
      rCtx.font = "700 24px ui-monospace, Menlo, monospace";
      rCtx.fillText(`${lang.sharePercent}%`, PAGE_W - 96, y);
      rCtx.textAlign = "left";
    });
  } else if (spreadIndex === 5) {
    // SPREAD 5: COBALT 24H CLOCK + POLAROID + 7-DAY CADENCE (Reference 8 + 04)
    drawPaperBase(lCtx, "#2F4EC8");
    drawPageHeader(lCtx, "05", "THE HUMAN SIDE", false);
    lCtx.fillStyle = "#F4EFE3";
    lCtx.font = "400 64px Georgia, serif";
    const headline = analytics?.busiestWeekday
      ? `Most visible on\n${analytics.busiestWeekday.fullName}s.`
      : "Built in the\ncompany of others.";
    headline.split("\n").forEach((line, idx) => {
      lCtx.fillText(line, 56, 190 + idx * 74);
    });

    // 24h Sun-Moon Clock Dial
    const cx = PAGE_W / 2;
    const cy = 620;
    const maxHr = Math.max(1, ...(analytics?.hours.map((h) => h.count) || [1]));
    for (let h = 0; h < 24; h++) {
      const ang = (h / 24) * Math.PI * 2 - Math.PI / 2;
      const count = analytics?.hours[h]?.count || 0;
      const len = 34 + (count / maxHr) * 95;
      lCtx.save();
      lCtx.translate(cx, cy);
      lCtx.rotate(ang);
      lCtx.fillStyle = count > 0 ? "#F5D04B" : "rgba(255,255,255,0.22)";
      lCtx.fillRect(95, -9, len, 18);
      lCtx.restore();
    }
    lCtx.fillStyle = "rgba(255,255,255,0.85)";
    lCtx.font = "700 18px ui-monospace, Menlo, monospace";
    lCtx.textAlign = "center";
    lCtx.fillText(analytics?.peakWindowLabel || "PUBLIC TIMESTAMPS", cx, cy + 6);
    lCtx.textAlign = "left";

    // RIGHT: Streak / Cadence + 7-day bars
    drawPaperBase(rCtx, "#F3EFE4");
    rCtx.fillStyle = "#2F4EC8";
    rCtx.font = "800 150px 'Avenir Next Condensed', Impact, sans-serif";
    rCtx.fillText(
      analytics?.longestStreakDays !== null && analytics?.longestStreakDays !== undefined
        ? String(analytics.longestStreakDays)
        : String(report?.metrics.authoredPullRequests ?? 0),
      56,
      280,
    );
    rCtx.fillStyle = "#181A1E";
    rCtx.font = "400 28px Georgia, serif";
    rCtx.fillText(
      analytics?.longestStreakDays !== null ? "day longest streak." : "authored pull requests.",
      56,
      332,
    );

    const weekdays = analytics?.weekdays || [];
    const maxWd = Math.max(1, ...weekdays.map((w) => w.count));
    weekdays.forEach((wd, idx) => {
      const bx = 66 + idx * 92;
      const bh = Math.max(14, Math.round((wd.count / maxWd) * 260));
      rCtx.fillStyle = analytics?.busiestWeekday?.label === wd.label ? "#2F4EC8" : "rgba(47,78,200,0.28)";
      rCtx.fillRect(bx, 910 - bh, 64, bh);
      rCtx.fillStyle = "rgba(24,28,32,0.65)";
      rCtx.font = "700 16px ui-monospace, Menlo, monospace";
      rCtx.textAlign = "center";
      rCtx.fillText(wd.label, bx + 32, 945);
    });
    rCtx.textAlign = "left";
  }

  drawSpineShading(lCtx, "left");
  drawSpineShading(rCtx, "right");
  return { leftCanvas: lCanvas, rightCanvas: rCanvas };
}

/**
 * Renders the perforated cream Keepsake Card beside the closed back cover on Spread 6 (Reference 10).
 */
export function renderKeepsakeCardCanvas(report: YearbookReportSnapshot | null): HTMLCanvasElement {
  const [canvas, ctx] = createPageCanvas();
  drawPaperBase(ctx, "#F3EFE0");

  // Perforated outer dashed score line
  ctx.strokeStyle = "rgba(26,30,34,0.28)";
  ctx.setLineDash([8, 8]);
  ctx.lineWidth = 2;
  ctx.strokeRect(28, 28, PAGE_W - 56, PAGE_H - 56);
  ctx.setLineDash([]);

  ctx.fillStyle = "#15171A";
  ctx.font = "700 36px 'Avenir Next', sans-serif";
  ctx.fillText("Podium Finish.", 64, 108);
  ctx.fillText("Season Archive", 64, 150);

  ctx.textAlign = "right";
  ctx.font = "700 20px ui-monospace, Menlo, monospace";
  ctx.fillStyle = "#D92B2B";
  ctx.fillText("PADDOCK PASS", PAGE_W - 64, 108);
  ctx.fillStyle = "#15171A";
  ctx.fillText("2026 → 2027", PAGE_W - 64, 142);
  ctx.textAlign = "left";

  // Dot-matrix F1 Checkered Flag & Rosso Corsa Apex Silhouette
  ctx.fillStyle = "#151922";
  ctx.fillRect(64, 210, PAGE_W - 128, 460);
  const cols = 19;
  const rows = 13;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const px = 112 + c * 30;
      const py = 260 + r * 30;
      const isFlagArea = r <= 5 && c >= 10;
      const isChecker = isFlagArea && (r + c) % 2 === 0;
      const apexY = 9.8 - Math.sin((c / 18) * Math.PI) * 3.5;
      const isApexLine = Math.abs(r - apexY) <= 1.1;
      let fill = "rgba(244, 239, 227, 0.12)";
      let radius = 4;
      if (isChecker) {
        fill = "#F4EFE3";
        radius = 8.5;
      } else if (isFlagArea) {
        fill = "rgba(229, 188, 56, 0.35)";
        radius = 6;
      } else if (isApexLine) {
        fill = "#D92B2B";
        radius = 8.5;
      } else if (r >= 10) {
        fill = "rgba(229, 188, 56, 0.55)";
        radius = 6.5;
      }
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.arc(px, py, radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.fillStyle = "rgba(25,27,31,0.68)";
  ctx.font = "600 20px ui-monospace, Menlo, monospace";
  ctx.fillText(`@${report?.profile.login || "contributor"}`, 64, 745);

  ctx.fillStyle = "#D92B2B";
  ctx.fillRect(64, 880, PAGE_W - 128, 86);
  ctx.fillStyle = "#F4EFE3";
  ctx.font = "700 24px 'Avenir Next', sans-serif";
  ctx.fillText("SHARE PUBLIC PADDOCK PASS", 100, 932);

  return canvas;
}
