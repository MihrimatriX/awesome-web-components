"use client";

import {
  type CSSProperties,
  type MouseEvent,
  type PointerEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { EffectRoot } from "../core/EffectRoot";
import { useLatest, useMotionPaused, useVisibleLoop } from "../core/hooks";
import type { BaseProps } from "../core/types";
import { clamp, type Point, seededRandom, toInt, toNumber } from "../core/utils";
import {
  type CatchMeBody,
  type CatchMeSize,
  chooseSpot,
  gapTo,
  isResting,
  jellyTransform,
  moveBody,
  newBody,
  roam,
} from "./CatchMeBody";
import { CatchMeFace } from "./CatchMeFace";
import { catchMeStyles } from "./CatchMeStyles";

export interface CatchMeLabels {
  /** Said before the chase, and when it has its breath back. */
  invite: string;
  /** Said after a dodge, one after the other. */
  taunts: readonly string[];
  /** Said when it is running out of breath. */
  tired: readonly string[];
  /** Said when it can't run any more. */
  exhausted: string;
  caught: readonly string[];
  caughtCount: string;
  dodgeCount: string;
}

export interface CatchMeProps extends BaseProps {
  /** Text on its belly. @default "Catch me!" */
  text?: string;
  /** Colour of the jelly. @default "#6d3bff" */
  color?: string;
  /** Colour of the floor. @default "#c8f23c" */
  background?: string;
  /** Dodges before it is out of breath, 1 to 30. @default 7 */
  stamina?: number;
  /** How early it notices the pointer: 1 is about the height of the body. @default 1 */
  reach?: number;
  /** Chase it with a drawn pointer until someone takes over. @default true */
  autoPlay?: boolean;
  /** Your own texts, for example in another language. */
  labels?: Partial<CatchMeLabels>;
  /** Called after each dodge with the number of dodges since the last catch. */
  onDodge?: (dodges: number) => void;
  /** Called when it is caught, with the dodges it took and the number of catches so far. */
  onCatch?: (dodges: number, catches: number) => void;
}

const DEFAULT_LABELS: CatchMeLabels = {
  invite: "Bet you can't!",
  taunts: ["Too slow!", "Nope!", "Missed me!", "Over here!", "So close!", "Hihi!", "Almost!"],
  tired: ["Phew…", "Wait, wait…", "My legs!"],
  exhausted: "Okay… I give up",
  caught: ["You got me!", "Best of three?", "Again, again!"],
  caughtCount: "Caught",
  dodgeCount: "Dodged",
};

const PREFIX = "--mxac-catch-me";
const DEMO_STAMINA = 4;
/** Steps (1/60 s) it celebrates, stays out of breath, or needs to recover when left alone. */
const CHEER = 150;
const BREATHLESS = 480;
const RECOVER = 260;

type Mood = "cheeky" | "tired" | "exhausted" | "caught";

interface Game {
  mood: Mood;
  phrase: string;
  dodges: number;
  catches: number;
  /** Where the last dodge started, for the dust. */
  from: Point;
  demo: boolean;
}

const HOME: Point = { x: 0, y: 0 };

const CONFETTI = Array.from({ length: 16 }, (_, index) => {
  const random = seededRandom(index + 21);
  const angle = (index / 16) * Math.PI * 2 + random() * 0.4;
  const far = 0.95 + random() * 0.8;
  return {
    [`${PREFIX}-to-x`]: (Math.cos(angle) * far).toFixed(3),
    [`${PREFIX}-to-y`]: (Math.sin(angle) * far * 0.85).toFixed(3),
    [`${PREFIX}-turn`]: `${Math.round(random() * 500 - 250)}deg`,
  } as CSSProperties;
});

/** A cheeky jelly that hops away from the pointer, makes faces, runs out of breath, and can be caught in the end. */
export function CatchMe({
  text = "Catch me!",
  color = "#6d3bff",
  background = "#c8f23c",
  stamina = 7,
  reach = 1,
  autoPlay = true,
  labels,
  onDodge,
  onCatch,
  paused,
  respectReducedMotion,
  ...rest
}: CatchMeProps) {
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const words = { ...DEFAULT_LABELS, ...labels };
  const freshGame = (demo: boolean): Game => ({
    mood: "cheeky",
    phrase: words.invite,
    dodges: 0,
    catches: 0,
    from: HOME,
    demo,
  });
  const [game, setGame] = useState(() => freshGame(autoPlay));
  const [awake, setAwake] = useState(autoPlay);
  const ownStamina = toInt(stamina, 7, 1, 30);
  const maxDodges = game.demo ? DEMO_STAMINA : ownStamina;

  const stageRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const skinRef = useRef<HTMLSpanElement>(null);
  const bubbleRef = useRef<HTMLDivElement>(null);
  const cursorRef = useRef<HTMLDivElement>(null);
  const sizeRef = useRef<CatchMeSize>({ width: 1, height: 1, bodyWidth: 1, bodyHeight: 1 });
  const moverRef = useRef<CatchMeBody>(newBody(HOME));
  const pointerRef = useRef<(Point & { vx: number; vy: number }) | null>(null);
  const bubbleSizeRef = useRef({ width: 0, height: 0 });
  const clockRef = useRef({ cooldown: 0, mood: 0, calm: 0 });
  const ghostRef = useRef({ aim: 10, random: seededRandom(5) });

  /** Puts body, bubble and eyes where the numbers say. */
  const place = () => {
    const body = moverRef.current;
    const { width, height, bodyHeight } = sizeRef.current;
    const bubble = bubbleRef.current;
    if (!bodyRef.current || !skinRef.current || !bubble) return;
    bodyRef.current.style.transform = `translate(${body.x.toFixed(2)}px, ${body.y.toFixed(2)}px)`;
    skinRef.current.style.transform = jellyTransform(body);

    const speech = bubbleSizeRef.current;
    const sideways = Math.max(0, width / 2 - speech.width / 2 - 6);
    const x = clamp(body.x, -sideways, sideways);
    const away = bodyHeight * 0.56 + speech.height * 0.72;
    const below = body.y - away - speech.height / 2 < -height / 2 + 4;
    bubble.style.transform = `translate(${x.toFixed(2)}px, ${(body.y + (below ? away : -away)).toFixed(2)}px)`;
    bubble.toggleAttribute("data-below", below);
    bubble.style.setProperty(`${PREFIX}-tail`, `${(body.x - x).toFixed(1)}px`);

    // It looks at the pointer, or where it is going.
    const look = pointerRef.current ?? { x: body.x + body.vx * 20, y: body.y + body.vy * 20 + 1 };
    const far = Math.hypot(look.x - body.x, look.y - body.y) || 1;
    const turn = Math.min(1, far / (bodyHeight * 0.7));
    skinRef.current.style.setProperty(
      `${PREFIX}-look-x`,
      (((look.x - body.x) / far) * turn).toFixed(3),
    );
    skinRef.current.style.setProperty(
      `${PREFIX}-look-y`,
      (((look.y - body.y) / far) * turn).toFixed(3),
    );
    skinRef.current.toggleAttribute("data-fast", Math.hypot(body.vx, body.vy) > bodyHeight * 0.05);
    if (cursorRef.current && pointerRef.current) {
      const { x: left, y: top } = pointerRef.current;
      cursorRef.current.style.transform = `translate(${left.toFixed(1)}px, ${top.toFixed(1)}px)`;
    }
  };
  const placeLatest = useLatest(place);

  const measureBubble = useCallback(() => {
    const bubble = bubbleRef.current;
    if (!bubble) return;
    bubbleSizeRef.current = { width: bubble.offsetWidth, height: bubble.offsetHeight };
    placeLatest.current();
  }, [placeLatest]);

  useEffect(() => {
    const stage = stageRef.current;
    const body = bodyRef.current;
    if (!stage || !body) return undefined;
    const observer = new ResizeObserver(() => {
      const old = sizeRef.current;
      const size = {
        width: stage.clientWidth,
        height: stage.clientHeight,
        bodyWidth: body.offsetWidth,
        bodyHeight: body.offsetHeight,
      };
      const mover = moverRef.current;
      const kx = old.width > 1 ? size.width / old.width : 1;
      const ky = old.height > 1 ? size.height / old.height : 1;
      mover.x *= kx;
      mover.y *= ky;
      mover.target = { x: mover.target.x * kx, y: mover.target.y * ky };
      sizeRef.current = size;
      measureBubble();
    });
    observer.observe(stage);
    observer.observe(body);
    return () => observer.disconnect();
  }, [measureBubble]);

  // A new phrase has another width, so the bubble is put in place again.
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs for the new phrase
  useEffect(measureBubble, [game.phrase, measureBubble]);

  const catchIt = (now = game) => {
    // Without motion the cheering has no end of its own, so the next click counts again.
    if (now.mood === "caught" && !stopped) return;
    const catches = now.catches + 1;
    const mover = moverRef.current;
    mover.target = { x: mover.x, y: mover.y };
    mover.stretchSpeed = -0.16;
    mover.angle = Math.PI / 2;
    clockRef.current.mood = CHEER;
    const phrase = words.caught[(catches - 1) % Math.max(1, words.caught.length)] ?? "";
    setGame({ ...now, mood: "caught", phrase, catches });
    setAwake(true);
    if (!now.demo) onCatch?.(now.dodges, catches);
  };

  const dodge = (threat: Point, now = game, effort = 1) => {
    const size = sizeRef.current;
    const mover = moverRef.current;
    const most = now.demo ? DEMO_STAMINA : ownStamina;
    const dodges = Math.min(most, now.dodges + effort);
    const tired = dodges / most;
    const random = now.demo ? ghostRef.current.random : Math.random;
    const from = { x: mover.x, y: mover.y };
    mover.target = chooseSpot(mover, threat, size, tired, random);
    clockRef.current.cooldown = 22 + 12 * tired;
    clockRef.current.calm = 0;
    const spent = dodges >= most;
    const list = tired > 0.6 ? words.tired : words.taunts;
    const phrase = spent ? words.exhausted : (list[(dodges - 1) % Math.max(1, list.length)] ?? "");
    if (spent) clockRef.current.mood = BREATHLESS;
    const mood: Mood = spent ? "exhausted" : tired > 0.6 ? "tired" : "cheeky";
    setGame({ ...now, mood, phrase, dodges, from });
    setAwake(true);
    if (!now.demo) onDodge?.(dodges);
  };

  /** The drawn pointer of the demo: it hunts, waits for a beat, and finally clicks. */
  const hunt = () => {
    const { width, height, bodyWidth, bodyHeight } = sizeRef.current;
    const mover = moverRef.current;
    const ghost = ghostRef.current;
    const now = pointerRef.current ?? {
      x: Math.min(bodyHeight * 1.75, width * 0.4),
      y: Math.min(bodyHeight * 0.68, height * 0.3),
      vx: 0,
      vy: 0,
    };
    // It clicks beside the face, so the face stays visible.
    const dx = mover.x + bodyWidth * 0.3 - now.x;
    const dy = mover.y + bodyHeight * 0.22 - now.y;
    const gap = Math.hypot(dx, dy) || 1;
    ghost.aim += 1;
    const resting = game.mood === "caught" || ghost.aim < 22;
    const speed = resting ? 0 : Math.min(bodyHeight * 0.06, gap * 0.1);
    const vx = now.vx * 0.84 + (dx / gap) * speed * 0.16;
    const vy = now.vy * 0.84 + (dy / gap) * speed * 0.16;
    pointerRef.current = { x: now.x + vx, y: now.y + vy, vx, vy };
    if (game.mood === "exhausted" && gap < bodyWidth * 0.08 && ghost.aim > 60) catchIt();
  };

  const step = () => {
    const clock = clockRef.current;
    const mover = moverRef.current;
    const size = sizeRef.current;
    if (game.demo) hunt();
    const pointer = pointerRef.current;
    const tired = game.dodges / maxDodges;
    clock.cooldown -= 1;
    clock.calm += 1;

    const free = game.mood === "cheeky" || game.mood === "tired";
    if (pointer && free && clock.cooldown <= 0) {
      // A hand that holds still is less of a threat, so one visit doesn't cost many dodges.
      const calm = Math.hypot(pointer.vx, pointer.vy) < 0.3 ? 0.3 : 1;
      const sense = toNumber(reach, 1, 0.1, 4) * size.bodyHeight * 0.62 * (1 - 0.45 * tired) * calm;
      // A fast hand is noticed from further away.
      const soon = { x: pointer.x + pointer.vx * 5, y: pointer.y + pointer.vy * 5 };
      if (Math.min(gapTo(pointer, mover, size), gapTo(soon, mover, size)) < sense) {
        ghostRef.current.aim = 0;
        dodge(pointer);
      }
    }
    if (!free) {
      clock.mood -= 1;
      if (clock.mood <= 0) {
        clock.cooldown = 30;
        ghostRef.current.aim = 0;
        setGame({ ...game, mood: "cheeky", phrase: words.invite, dodges: 0 });
      }
    } else if (!pointer && game.dodges > 0 && clock.calm > RECOVER) {
      setGame({ ...game, mood: "cheeky", phrase: words.invite, dodges: 0 });
    }

    moveBody(mover, free ? tired : 0.4, roam(size));
    place();
    if (pointer) {
      // A mouse that stands still sends no events, so its speed fades here.
      if (!game.demo) {
        pointer.vx *= 0.8;
        pointer.vy *= 0.8;
      }
    } else if (free && game.dodges === 0 && isResting(mover)) {
      setAwake(false);
    }
  };
  useVisibleLoop(stageRef, step, { moving: awake && !stopped });

  /** The first real visitor ends the demo and starts from zero. */
  const takeOver = (): Game => {
    if (!game.demo) return game;
    pointerRef.current = null;
    clockRef.current.cooldown = 10;
    const fresh = freshGame(false);
    setGame(fresh);
    return fresh;
  };

  const pointAt = (event: PointerEvent): Point => {
    const box = stageRef.current!.getBoundingClientRect();
    return {
      x: event.clientX - box.left - box.width / 2,
      y: event.clientY - box.top - box.height / 2,
    };
  };

  const handlePointerMove = (event: PointerEvent) => {
    takeOver();
    const at = pointAt(event);
    const old = pointerRef.current ?? at;
    pointerRef.current = { ...at, vx: at.x - old.x, vy: at.y - old.y };
    setAwake(true);
  };

  const handlePointerDown = (event: PointerEvent) => {
    if (!event.isPrimary || event.button !== 0) return;
    const at = pointAt(event);
    const near = gapTo(at, moverRef.current, sizeRef.current);
    // Without a hover there is no warning, so a finger has to tire it out first.
    const now = takeOver();
    const fair = event.pointerType !== "touch" || now.mood === "exhausted" || stopped;
    if (near <= 0 && fair) {
      catchIt(now);
    } else if (near < sizeRef.current.bodyHeight * 0.6 && now.mood !== "exhausted" && !stopped) {
      if (now.mood !== "caught") dodge(at, now);
    }
  };

  const handlePointerGone = () => {
    if (!game.demo) pointerRef.current = null;
  };

  const handleClick = (event: MouseEvent) => {
    // Pointers are handled above; this is the keyboard and assistive tech.
    if (event.detail !== 0) return;
    const now = takeOver();
    if (stopped || now.mood === "exhausted") catchIt(now);
    else if (now.mood !== "caught") dodge(moverRef.current, now, Math.ceil(ownStamina / 4));
  };

  const { mood, phrase, dodges, catches, from, demo } = game;
  const letters = Math.max(6, text.length);

  return (
    <EffectRoot
      {...rest}
      defaultHeight={400}
      label={text}
      defaultRole="group"
      styles={catchMeStyles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        [`${PREFIX}-color`]: color,
        [`${PREFIX}-background`]: background,
        [`${PREFIX}-letters`]: letters,
      }}
    >
      <div
        className="mxac-catch-me mxac-follows-pointer"
        ref={stageRef}
        data-mood={mood}
        onPointerMove={handlePointerMove}
        onPointerDown={handlePointerDown}
        onPointerUp={(event) => event.pointerType !== "mouse" && handlePointerGone()}
        onPointerLeave={handlePointerGone}
        onPointerCancel={handlePointerGone}
      >
        <div className="mxac-catch-me-count" aria-hidden="true">
          <span className="mxac-catch-me-number" key={dodges}>
            {dodges}
          </span>
        </div>
        <div className="mxac-catch-me-hud" aria-hidden="true">
          <span>
            {words.caughtCount} <b>{catches}</b>
          </span>
          <span>
            {words.dodgeCount} <b>{dodges}</b>
          </span>
        </div>

        {dodges > 0 && !stopped ? (
          <div
            className="mxac-catch-me-dust"
            key={`${catches}-${dodges}`}
            style={{ transform: `translate(${from.x.toFixed(1)}px, ${from.y.toFixed(1)}px)` }}
            aria-hidden="true"
          >
            <span />
            <span />
            <span />
          </div>
        ) : null}

        <div className="mxac-catch-me-body" ref={bodyRef}>
          <div className="mxac-catch-me-shadow" aria-hidden="true" />
          {mood === "caught" && !stopped ? (
            <div className="mxac-catch-me-confetti" aria-hidden="true">
              {CONFETTI.map((style, index) => (
                <span key={index} style={style} />
              ))}
            </div>
          ) : null}
          <button
            type="button"
            className="mxac-catch-me-button"
            onClick={handleClick}
            onFocus={(event) => event.currentTarget.matches(":focus-visible") && takeOver()}
          >
            <span className="mxac-catch-me-skin" ref={skinRef}>
              <span className="mxac-catch-me-jelly">
                <CatchMeFace />
                <span className="mxac-catch-me-text">{text}</span>
              </span>
            </span>
          </button>
        </div>

        <div className="mxac-catch-me-bubble" ref={bubbleRef} aria-hidden="true">
          <span className="mxac-catch-me-phrase" key={phrase}>
            {phrase}
          </span>
        </div>
        {demo ? (
          <div className="mxac-catch-me-cursor" ref={cursorRef} aria-hidden="true">
            <svg viewBox="0 0 24 24" width="100%" height="100%" aria-hidden="true">
              <path
                d="M4 2.5v17.2l4.6-4.1 2.9 6.3 3.4-1.5-2.9-6.2 6.2-.5Z"
                fill="#fff"
                stroke="#14101f"
                strokeWidth="1.7"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        ) : null}
        <span className="mxac-catch-me-sr" role="status">
          {demo || (dodges === 0 && catches === 0) ? "" : phrase}
        </span>
      </div>
    </EffectRoot>
  );
}
