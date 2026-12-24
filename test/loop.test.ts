import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { runLoop, stepsElapsed } from "../src/components/core/loop";
import { hueIndex, renderBudget } from "../src/components/core/utils";

let queue = new Map<number, FrameRequestCallback>();
let nextId = 1;
let now = 0;

/** Advances the fake display by one frame of `ms`. */
function frame(ms: number) {
  now += ms;
  const callbacks = [...queue.values()];
  queue = new Map();
  for (const callback of callbacks) callback(now);
}

beforeEach(() => {
  queue = new Map();
  now = 1000;
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
    queue.set(nextId, callback);
    return nextId++;
  });
  vi.stubGlobal("cancelAnimationFrame", (id: number) => queue.delete(id));
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function countSteps(frameMs: number, frames: number, speed = 1) {
  const step = vi.fn();
  runLoop(step, { warmup: 0, speed: () => speed });
  for (let i = 0; i < frames; i += 1) frame(frameMs);
  return step.mock.calls.length;
}

describe("runLoop", () => {
  it("runs about 60 steps per second at any refresh rate", () => {
    expect(countSteps(1000 / 60, 60)).toBe(60);
    expect(countSteps(1000 / 120, 120)).toBeCloseTo(60, -1);
    expect(countSteps(1000 / 30, 30)).toBeCloseTo(60, -1);
  });

  it("scales the step rate with speed", () => {
    expect(countSteps(1000 / 60, 60, 2)).toBe(120);
    expect(countSteps(1000 / 60, 60, 0.5)).toBe(30);
  });

  it("does not let a slow device fall into a catch-up spiral", () => {
    // 200 ms frames owe 12 steps each; only 2 may run.
    expect(countSteps(200, 11)).toBeLessThanOrEqual(22);
  });

  it("stops catching up when the steps themselves are slow", () => {
    let clock = 0;
    vi.spyOn(performance, "now").mockImplementation(() => clock);
    const step = vi.fn(() => {
      clock += 20;
    });
    runLoop(step, { warmup: 0 });
    frame(16);
    step.mockClear();
    frame(1000 / 30);
    expect(step).toHaveBeenCalledTimes(1);
  });

  it("requests no frames while inactive and resumes on wake", () => {
    let active = true;
    const step = vi.fn();
    const loop = runLoop(step, { isActive: () => active });
    frame(16);
    active = false;
    frame(16);
    expect(queue.size).toBe(0);

    loop.wake();
    expect(queue.size).toBe(0);

    active = true;
    loop.wake();
    loop.wake();
    expect(queue.size).toBe(1);

    loop.stop();
    loop.wake();
    expect(queue.size).toBe(0);
  });

  it("draws the first frame even when inactive", () => {
    const step = vi.fn();
    const render = vi.fn();
    runLoop(step, { isActive: () => false, render, warmup: 5 });
    expect(step).toHaveBeenCalledTimes(5);
    expect(render).toHaveBeenCalledTimes(1);
    expect(queue.size).toBe(0);
  });
});

describe("stepsElapsed", () => {
  it("absorbs timer jitter but keeps real fractions", () => {
    expect(stepsElapsed(16)).toBe(1);
    expect(stepsElapsed(17)).toBe(1);
    expect(stepsElapsed(1000 / 120)).toBeCloseTo(0.5);
  });
});

describe("renderBudget", () => {
  const budgetAt = (devicePixelRatio: number, ...args: Parameters<typeof renderBudget>) => {
    vi.stubGlobal("window", { devicePixelRatio });
    return renderBudget(...args);
  };

  it("draws less on phone-sized boxes", () => {
    const phone = budgetAt(3, "auto", 375, 320);
    const desktop = budgetAt(3, "auto", 1200, 400);
    expect(phone.dpr).toBe(1.5);
    expect(desktop.dpr).toBe(2);
    expect(phone.density).toBeLessThan(desktop.density);
  });

  it("caps the pixel count of full-screen surfaces", () => {
    const pixels = (dpr: number) => 3840 * 2160 * dpr * dpr;
    expect(pixels(budgetAt(2, "auto", 3840, 2160).dpr)).toBeLessThanOrEqual(2560 * 1440 * 1.001);
    expect(pixels(budgetAt(2, "high", 3840, 2160).dpr)).toBeLessThanOrEqual(3840 * 2160 * 1.001);
  });

  it("never renders above the screen's own ratio", () => {
    expect(budgetAt(1, "high", 800, 400).dpr).toBe(1);
  });
});

describe("hueIndex", () => {
  it("wraps negative and large hues", () => {
    expect(hueIndex(-1)).toBe(359);
    expect(hueIndex(725.4)).toBe(5);
  });
});
