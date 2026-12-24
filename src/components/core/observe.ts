type VisibilityListener = (visible: boolean) => void;

const listeners = new WeakMap<Element, VisibilityListener>();
let observer: IntersectionObserver | undefined;

/**
 * Reports when an element comes near the viewport and when it leaves. One observer
 * serves every component on the page; an element can have a single listener.
 */
export function observeVisibility(element: Element, listener: VisibilityListener): () => void {
  observer ??= new IntersectionObserver(
    (entries) => {
      for (const entry of entries) listeners.get(entry.target)?.(entry.isIntersecting);
    },
    // Start a little early so the first frame is ready before the box scrolls in.
    { rootMargin: "128px" },
  );
  listeners.set(element, listener);
  observer.observe(element);

  return () => {
    listeners.delete(element);
    observer?.unobserve(element);
  };
}

/** Calls back when the element's size changes, or the pixel ratio where supported. */
export function observeResize(element: Element, callback: () => void): () => void {
  const resizeObserver = new ResizeObserver(() => callback());
  try {
    // Also fires when the window moves to a screen with another pixel density.
    resizeObserver.observe(element, { box: "device-pixel-content-box" });
  } catch {
    resizeObserver.observe(element);
  }
  return () => resizeObserver.disconnect();
}
