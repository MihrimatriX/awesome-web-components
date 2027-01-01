import { TAU } from "../core/utils";

export type SolidShape = "star" | "heart" | "spark" | "flower";

export const DEFAULT_COLOR = "#22e06b";
/** Sprites are drawn once at this size; the shape's radius takes up 30% of it. */
export const SPRITE = 160;
export const SPRITE_RADIUS = SPRITE * 0.3;

function tracePath(ctx: CanvasRenderingContext2D, shape: SolidShape, r: number): void {
  ctx.beginPath();
  if (shape === "star") {
    for (let i = 0; i < 10; i += 1) {
      const angle = (i * TAU) / 10 - Math.PI / 2;
      const reach = i % 2 === 0 ? r : r * 0.46;
      ctx.lineTo(Math.cos(angle) * reach, Math.sin(angle) * reach);
    }
  } else if (shape === "heart") {
    ctx.moveTo(0, r * 0.92);
    ctx.bezierCurveTo(-r * 1.5, -r * 0.05, -r * 0.75, -r * 1.2, 0, -r * 0.42);
    ctx.bezierCurveTo(r * 0.75, -r * 1.2, r * 1.5, -r * 0.05, 0, r * 0.92);
  } else if (shape === "spark") {
    for (let i = 0; i < 4; i += 1) {
      const from = (i * TAU) / 4 - Math.PI / 2;
      const to = from + TAU / 4;
      if (i === 0) ctx.moveTo(Math.cos(from) * r * 1.15, Math.sin(from) * r * 1.15);
      ctx.quadraticCurveTo(
        Math.cos(from + TAU / 8) * r * 0.12,
        Math.sin(from + TAU / 8) * r * 0.12,
        Math.cos(to) * r * 1.15,
        Math.sin(to) * r * 1.15,
      );
    }
  } else {
    for (let i = 0; i <= 60; i += 1) {
      const angle = (i * TAU) / 60;
      const reach = r * (0.7 + 0.3 * Math.cos(angle * 5));
      ctx.lineTo(Math.cos(angle) * reach, Math.sin(angle) * reach);
    }
  }
  ctx.closePath();
}

function createSprite(draw: (ctx: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  const sprite = document.createElement("canvas");
  sprite.width = SPRITE;
  sprite.height = SPRITE;
  const ctx = sprite.getContext("2d");
  if (ctx) {
    ctx.translate(SPRITE / 2, SPRITE / 2);
    draw(ctx);
  }
  return sprite;
}

/** One glowing piece: the base colour, shaded with light and folds so it reads as a solid. */
export function createPieceSprite(
  shape: SolidShape,
  color: string,
  tone: number,
): HTMLCanvasElement {
  const r = SPRITE_RADIUS;
  return createSprite((ctx) => {
    // An unreadable colour leaves fillStyle as it was, so the default stays.
    ctx.fillStyle = DEFAULT_COLOR;
    ctx.fillStyle = color;
    ctx.shadowColor = ctx.fillStyle;
    ctx.shadowBlur = r * 0.62;
    ctx.lineJoin = "round";
    tracePath(ctx, shape, r);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = ctx.fillStyle;
    ctx.lineWidth = r * 0.16;
    if (shape !== "spark") ctx.stroke();

    ctx.globalCompositeOperation = "source-atop";
    // Clipped to the shape, so the glow around it stays the pure colour.
    ctx.save();
    tracePath(ctx, shape, r * 1.16);
    ctx.clip();
    ctx.fillStyle = ["rgba(0,0,0,.3)", "rgba(0,0,0,0)", "rgba(255,255,255,.5)"][tone]!;
    ctx.fillRect(-SPRITE / 2, -SPRITE / 2, SPRITE, SPRITE);

    const light = ctx.createLinearGradient(-r * 0.7, -r, r * 0.6, r);
    light.addColorStop(0, "rgba(255,255,255,.42)");
    light.addColorStop(0.5, "rgba(255,255,255,0)");
    light.addColorStop(1, "rgba(0,0,0,.3)");
    ctx.fillStyle = light;
    ctx.fillRect(-SPRITE / 2, -SPRITE / 2, SPRITE, SPRITE);

    if (shape === "star") {
      ctx.fillStyle = "rgba(0,0,0,.2)";
      for (let i = 0; i < 5; i += 1) {
        const tip = (i * TAU) / 5 - Math.PI / 2;
        const valley = tip + TAU / 10;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(tip) * r * 1.2, Math.sin(tip) * r * 1.2);
        ctx.lineTo(Math.cos(valley) * r * 0.55, Math.sin(valley) * r * 0.55);
        ctx.fill();
      }
    } else if (shape === "flower") {
      ctx.fillStyle = "rgba(255,255,255,.85)";
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.24, 0, TAU);
      ctx.fill();
    } else if (shape === "spark") {
      const core = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 0.5);
      core.addColorStop(0, "rgba(255,255,255,.95)");
      core.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = core;
      ctx.fillRect(-r, -r, r * 2, r * 2);
    }
    ctx.restore();
  });
}

export function createGlowSprite(color: string): HTMLCanvasElement {
  return createSprite((ctx) => {
    const fade = ctx.createRadialGradient(0, 0, 0, 0, 0, SPRITE / 2);
    for (let i = 0; i <= 8; i += 1) fade.addColorStop(i / 8, `rgba(0,0,0,${(1 - i / 8) ** 2.4})`);
    ctx.fillStyle = fade;
    ctx.fillRect(-SPRITE / 2, -SPRITE / 2, SPRITE, SPRITE);
    ctx.globalCompositeOperation = "source-in";
    ctx.fillStyle = DEFAULT_COLOR;
    ctx.fillStyle = color;
    ctx.fillRect(-SPRITE / 2, -SPRITE / 2, SPRITE, SPRITE);
  });
}
