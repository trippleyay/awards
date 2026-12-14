import type { AwardView } from "../shared/types.ts";

const W = 1080;
const H = 1350;

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(" ")) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not load artwork"));
    img.src = src;
  });
}

function blob(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}

/** Draws a shareable award card and returns it as a PNG blob. */
export async function renderAwardCard(award: AwardView, teamName: string, artSrc: string): Promise<Blob> {
  await Promise.all([document.fonts.load('700 80px "Cinzel"'), document.fonts.load('600 32px "Figtree Variable"')]);
  const art = await loadImage(artSrc);
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is not available");

  ctx.fillStyle = "#0b0720";
  ctx.fillRect(0, 0, W, H);
  blob(ctx, 120, 80, 760, "rgba(122,34,200,0.85)");
  blob(ctx, 1020, 520, 640, "rgba(208,42,124,0.6)");
  blob(ctx, 80, 1300, 820, "rgba(15,184,176,0.55)");
  blob(ctx, 980, 1220, 560, "rgba(59,43,226,0.5)");

  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";

  const artSize = 600;
  ctx.shadowColor = "rgba(0,0,0,0.5)";
  ctx.shadowBlur = 50;
  ctx.shadowOffsetY = 24;
  ctx.drawImage(art, (W - artSize) / 2, 70, artSize, artSize);
  ctx.shadowColor = "transparent";

  ctx.fillStyle = "rgba(255,255,255,0.7)";
  ctx.font = '600 32px "Figtree Variable", sans-serif';
  ctx.fillText("The award goes to", W / 2, 745);

  let nameSize = 104;
  ctx.font = `700 ${nameSize}px "Cinzel", serif`;
  while (ctx.measureText(award.name).width > 940 && nameSize > 48) {
    nameSize -= 4;
    ctx.font = `700 ${nameSize}px "Cinzel", serif`;
  }
  ctx.fillStyle = "#ffffff";
  ctx.fillText(award.name, W / 2, 745 + nameSize + 4);

  const gold = ctx.createLinearGradient(240, 0, 840, 0);
  gold.addColorStop(0, "#ffe9a0");
  gold.addColorStop(0.55, "#f2b73c");
  gold.addColorStop(1, "#d9922a");
  let titleSize = 58;
  let titleLines: string[] = [];
  for (; titleSize >= 34; titleSize -= 4) {
    ctx.font = `700 ${titleSize}px "Cinzel", serif`;
    titleLines = wrap(ctx, award.title, 920);
    if (titleLines.length <= 2) break;
  }
  ctx.fillStyle = gold;
  let y = 745 + nameSize + 4 + 30 + titleSize;
  for (const l of titleLines) {
    ctx.fillText(l, W / 2, y);
    y += titleSize * 1.18;
  }

  const limit = 1262;
  let size = 36;
  let lines: string[] = [];
  for (; size >= 24; size -= 2) {
    ctx.font = `500 ${size}px "Figtree Variable", sans-serif`;
    lines = wrap(ctx, award.citation, 900);
    if (y + 10 + lines.length * size * 1.42 <= limit) break;
  }
  ctx.fillStyle = "rgba(255,255,255,0.9)";
  ctx.textAlign = "center";
  y += 14;
  for (const l of lines) {
    y += size * 1.42;
    ctx.fillText(l, W / 2, y);
  }

  ctx.fillStyle = "rgba(255,255,255,0.55)";
  ctx.font = '600 28px "Figtree Variable", sans-serif';
  ctx.fillText(`2026 Awards  ${teamName}`, W / 2, H - 38);

  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Could not create image"))), "image/png"));
}

export async function downloadAwardCard(award: AwardView, teamName: string, artSrc: string) {
  const blob = await renderAwardCard(award, teamName, artSrc);
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `2026-award-${award.name.replace(/[^\p{L}\p{N}]+/gu, "-").toLowerCase()}.png`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
