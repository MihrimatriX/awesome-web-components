"use client";

import { CanvasHost, type CanvasSetup } from "../core/CanvasHost";
import type { CanvasEffectProps } from "../core/types";
import { TAU, toInt } from "../core/utils";

export interface RainbowShinyCometsProps extends CanvasEffectProps {
  /** Comets in the sky at once, scaled by the quality budget. @default 16 */
  comets?: number;
}

interface CometOptions {
  comets: number;
}

const OPTS = {
  hitIntensity: 1,
  hitCoolDown: 4,
  holeAttenuator: 30,
  repaintAlpha: 0.035,
  gravity: 0.01,
  meteorSpawnProb: 0.05,
  meteorBaseSize: 10,
  meteorAddedSize: 10,
  meteorBaseVelX: 2,
  meteorAddedVelX: -4,
  meteorBaseVelY: 2,
  meteorAddedVelY: 3,
  ashCount: 20,
  ashSpawnProb: 0.08,
  ashBaseSizeMultiplier: 0.1,
  ashAddedSizeMultiplier: 0.1,
  ashLifeMultiplier: 10,
};

interface Ash {
  x: number;
  y: number;
  size: number;
  life: number;
}

interface Meteor {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  ashes: Ash[];
}

interface Hole {
  x: number;
  size: number;
  color: string;
  life: number;
}

const setupComets: CanvasSetup<CometOptions> = ({
  loop,
  ctx,
  width: w,
  height: h,
  density,
  scale,
  options,
  still,
}) => {
  let tick = 0;
  let explosions = 0;
  const hitLine = Math.max(h * 0.6, h - 30 * scale);
  const meteors: Meteor[] = [];
  let holes: Hole[] = [];
  const maxMeteors = () => Math.max(3, Math.round(options().comets * density));

  const resetAsh = (ash: Ash, meteor: Meteor): Ash => {
    ash.x = meteor.x + Math.random() * meteor.size * 2 - meteor.size;
    ash.y = meteor.y + Math.random() * meteor.size * 2 - meteor.size;
    ash.size = Math.max(
      1,
      Math.floor(
        (OPTS.ashBaseSizeMultiplier + Math.random() * OPTS.ashAddedSizeMultiplier) * meteor.size,
      ),
    );
    ash.life = ash.size * OPTS.ashLifeMultiplier;
    return ash;
  };

  const resetMeteor = (meteor: Meteor): Meteor => {
    meteor.x = Math.random() * w;
    meteor.vx = OPTS.meteorBaseVelX + Math.random() * OPTS.meteorAddedVelX;
    meteor.vy = OPTS.meteorBaseVelY + Math.random() * OPTS.meteorAddedVelY;
    meteor.size = (OPTS.meteorBaseSize + Math.random() * OPTS.meteorAddedSize) * scale;
    meteor.y = -meteor.size;
    meteor.ashes = [];
    return meteor;
  };

  const newMeteor = () => resetMeteor({ x: 0, y: 0, vx: 0, vy: 0, size: 0, ashes: [] });

  const updateMeteor = (meteor: Meteor) => {
    meteor.x += meteor.vx;
    meteor.y += meteor.vy += OPTS.gravity;

    if (meteor.ashes.length < OPTS.ashCount && Math.random() < OPTS.ashSpawnProb) {
      meteor.ashes.push(resetAsh({ x: 0, y: 0, size: 0, life: 0 }, meteor));
    }
    meteor.ashes.forEach((ash) => {
      ash.life -= 1;
      if (ash.life <= 0) resetAsh(ash, meteor);
    });

    // Comets that drift out sideways must not shake the screen from off stage.
    if (meteor.x > w + meteor.size || meteor.x < -meteor.size) resetMeteor(meteor);
    if (meteor.y > hitLine) {
      explosions += 1;
      holes.push({
        x: meteor.x,
        size: meteor.size * 10,
        color: `hsla(${(meteor.x / w) * 100 + tick}, 80%, 55%, .04)`,
        life: 0,
      });
      resetMeteor(meteor);
    }
  };

  const renderMeteor = (meteor: Meteor) => {
    const hue = (meteor.x / w) * 100 + tick;
    const glowColor = `hsla(${hue}, 80%, ${Math.random() * 25 + 25}%,`;
    const r = meteor.size / 2;
    // A radial gradient looks like shadowBlur but costs a fraction of it.
    const glow = ctx.createRadialGradient(
      meteor.x,
      meteor.y,
      r * 0.5,
      meteor.x,
      meteor.y,
      r + meteor.size,
    );
    glow.addColorStop(0, `${glowColor} .9)`);
    glow.addColorStop(1, `${glowColor} 0)`);
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(meteor.x, meteor.y, r + meteor.size, 0, TAU);
    ctx.fill();
    ctx.fillStyle = `hsl(${hue}, 80%, ${Math.random() * 30 + 25}%)`;
    ctx.beginPath();
    ctx.arc(meteor.x, meteor.y, r, 0, TAU);
    ctx.fill();
    ctx.fillStyle = `${glowColor} 1)`;
    for (const ash of meteor.ashes) ctx.fillRect(ash.x, ash.y, ash.size, ash.size);
  };

  // Pre-simulate so comets are already mid-flight on the first frame.
  for (let i = 0; i < 90; i += 1) {
    if (meteors.length < maxMeteors() && Math.random() < 0.2) meteors.push(newMeteor());
    meteors.forEach(updateMeteor);
  }
  holes = [];
  explosions = 0;

  ctx.fillStyle = "#151515";
  ctx.fillRect(0, 0, w, h);

  const step = () => {
    tick = (tick + 0.6) % 360;
    explosions = Math.max(0, explosions - 1 / OPTS.hitCoolDown);

    const max = maxMeteors();
    if (meteors.length < max && Math.random() < OPTS.meteorSpawnProb) {
      meteors.push(newMeteor());
    } else if (meteors.length > max) {
      meteors.length = max;
    }

    meteors.forEach(updateMeteor);
    holes = holes.filter((hole) => {
      hole.life += (hole.size - hole.life) / OPTS.holeAttenuator;
      return hole.life <= hole.size * 0.6;
    });

    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = `rgba(0,0,0,${OPTS.repaintAlpha})`;
    ctx.fillRect(0, 0, w, hitLine);
    ctx.fillStyle = `rgba(20,20,20,${OPTS.repaintAlpha * 2})`;
    ctx.fillRect(0, hitLine, w, h - hitLine);

    ctx.save();
    // Screen shake after impacts.
    ctx.translate(
      Math.random() * OPTS.hitIntensity * explosions,
      Math.random() * OPTS.hitIntensity * explosions,
    );
    ctx.globalCompositeOperation = "lighter";
    meteors.forEach(renderMeteor);
    holes.forEach((hole) => {
      ctx.fillStyle = hole.color;
      ctx.beginPath();
      ctx.arc(hole.x, hitLine, hole.life, 0, TAU);
      ctx.fill();
    });
    ctx.restore();
  };

  // A still frame needs enough drawn steps for the comets to have grown their tails.
  return loop(step, { warmup: still ? 40 : 1 });
};

/** Glowing rainbow comets that streak down and splash on the ground. */
export function RainbowShinyComets({ comets = 16, ...rest }: RainbowShinyCometsProps) {
  return (
    <CanvasHost
      {...rest}
      setup={setupComets}
      options={{ comets: toInt(comets, 16, 3, 80) }}
      defaultHeight={340}
      label="Rainbow shiny comet animation"
    />
  );
}
