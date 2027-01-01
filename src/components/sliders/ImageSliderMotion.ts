const PREFIX = "mxac-image-slider";
const OPEN_MS = 1150;
const OPEN_EASE = "cubic-bezier(0.72, 0, 0.16, 1)";
const SETTLE_EASE = "cubic-bezier(0.16, 1, 0.3, 1)";

export const wrap = (value: number, count: number) => ((value % count) + count) % count;

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
  radius: number;
}

/** Where a place in the strip is, measured inside the stage. */
function placeBox(stageNode: HTMLElement, stripNode: HTMLElement, place: number): Box {
  const stage = stageNode.getBoundingClientRect();
  const strip = stripNode.getBoundingClientRect();
  const thumb = [...stripNode.children].find(
    (node) => (node as HTMLElement).dataset.place === String(place),
  ) as HTMLElement | undefined;
  if (!thumb?.offsetWidth) {
    return { x: stage.width * 0.7, y: stage.height * 0.5, w: 2, h: 2, radius: 1 };
  }
  return {
    // Places past the end of the strip open from its edge.
    x: strip.left - stage.left + Math.min(thumb.offsetLeft, strip.width - thumb.offsetWidth),
    y: strip.top - stage.top + thumb.offsetTop,
    w: thumb.offsetWidth,
    h: thumb.offsetHeight,
    radius: Number.parseFloat(getComputedStyle(thumb).borderTopLeftRadius) || 0,
  };
}

interface Turn {
  stage: HTMLElement;
  pictures: HTMLCollection;
  words: HTMLCollection;
  strip: HTMLElement;
  from: number;
  to: number;
  /** Shrink the old picture into the strip instead of growing the new one out of it. */
  back: boolean;
}

/**
 * Plays the change from one picture to the next. The markup already shows the end state, so
 * the animations only run on top of it and nothing waits for them.
 */
export function createTurner() {
  const running = new Map<Element, Animation[]>();
  let layer = 1;

  const cancel = (owner: Element) => {
    for (const animation of running.get(owner) ?? []) animation.cancel();
    running.delete(owner);
  };
  const run = (
    owner: Element,
    node: Element | null | undefined,
    frames: Keyframe[],
    options: KeyframeAnimationOptions,
  ) => {
    if (!node) return;
    const list = running.get(owner) ?? [];
    list.push(node.animate(frames, options));
    running.set(owner, list);
  };

  const turn = ({ stage, pictures, words, strip, from, to, back }: Turn) => {
    const thumbs = strip.children;
    const count = thumbs.length;
    const incoming = pictures[to] as HTMLElement | undefined;
    const outgoing = pictures[from] as HTMLElement | undefined;
    if (!incoming || !outgoing) return;

    // The picture on top is the one that changes shape; the other just waits under it.
    const mover = back ? outgoing : incoming;
    const other = back ? incoming : outgoing;
    cancel(incoming);
    if (back) cancel(outgoing);
    layer += 2;
    other.style.zIndex = String(layer - 1);
    mover.style.zIndex = String(layer);

    const { clientWidth: W, clientHeight: H } = stage;
    const box = placeBox(stage, strip, wrap(back ? from - to - 1 : to - from - 1, count));
    const open = { clipPath: "inset(0px 0px 0px 0px round 0px)", visibility: "visible" };
    const small = {
      clipPath: `inset(${box.y}px ${W - box.x - box.w}px ${H - box.y - box.h}px ${box.x}px round ${box.radius}px)`,
      visibility: "visible",
    };
    const scale = Math.max(box.w / W, box.h / H);
    const near = { transform: "translate(0px, 0px) scale(1)" };
    const far = {
      transform: `translate(${box.x + box.w / 2 - W / 2}px, ${box.y + box.h / 2 - H / 2}px) scale(${scale})`,
    };
    const order = <T>(a: T, b: T) => (back ? [b, a] : [a, b]);
    const timing = { duration: OPEN_MS, easing: OPEN_EASE };
    run(mover, mover, order(small, open), timing);
    run(mover, mover.querySelector(`.${PREFIX}-photo`), order(far, near), timing);
    run(
      mover,
      mover.querySelector(`.${PREFIX}-shade`),
      order({ opacity: 0 }, { opacity: 1 }),
      timing,
    );
    run(other, other, [{ visibility: "visible" }, { visibility: "visible" }], timing);
    run(
      other,
      other.querySelector(`.${PREFIX}-photo`),
      order({ transform: "scale(1)" }, { transform: "scale(1.09)" }),
      timing,
    );

    const arriving = words[to];
    const leaving = words[from];
    if (arriving && leaving) {
      cancel(arriving);
      cancel(leaving);
      const lift = back ? -1 : 1;
      run(leaving, leaving, [{ visibility: "visible" }, { visibility: "visible" }], {
        duration: 360,
      });
      leaving.querySelectorAll(`.${PREFIX}-line > *`).forEach((line, i) => {
        run(
          leaving,
          line,
          [{ transform: "none" }, { transform: `translateY(${-112 * lift}%)`, opacity: 0 }],
          {
            duration: 360 - i * 20,
            delay: i * 20,
            easing: "cubic-bezier(0.6, 0, 0.9, 0.4)",
            fill: "backwards",
          },
        );
      });
      arriving.querySelectorAll(`.${PREFIX}-line > *`).forEach((line, i) => {
        run(
          arriving,
          line,
          [
            { transform: `translateY(${116 * lift}%) rotate(${3 * lift}deg)` },
            { transform: "none" },
          ],
          { duration: 950, delay: 430 + i * 95, easing: SETTLE_EASE, fill: "backwards" },
        );
      });
    }

    const moved = back ? -1 : wrap(to - from, count);
    const gap = placeBox(stage, strip, 1).x - placeBox(stage, strip, 0).x || box.w * 1.15;
    for (let i = 0; i < count; i += 1) {
      const thumb = thumbs[i];
      if (!thumb) continue;
      cancel(thumb);
      const place = wrap(i - to - 1, count);
      if (wrap(i - from - 1, count) - moved === place) {
        run(thumb, thumb, [{ transform: `translateX(${moved * gap}px)` }, { transform: "none" }], {
          duration: 900,
          delay: 90 + place * 35,
          easing: SETTLE_EASE,
          fill: "backwards",
        });
      } else {
        // These wrapped around the strip: the one that lands from the stage shows up last.
        run(thumb, thumb, [{ opacity: 0 }, { opacity: 0, offset: 0.75 }, { opacity: 1 }], {
          duration: OPEN_MS * (back ? 1.1 : 0.9),
        });
      }
    }
  };

  /** Drops to the end state at once. */
  const finish = () => {
    for (const owner of [...running.keys()]) cancel(owner);
  };

  return { turn, finish };
}
