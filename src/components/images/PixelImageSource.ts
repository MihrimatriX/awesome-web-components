/** A loaded picture, ready to be drawn into a canvas. */
export interface Picture {
  source: HTMLImageElement;
  width: number;
  height: number;
  /**
   * False when the other site did not allow reading the picture (no CORS header): it can
   * still be drawn, but its colours are unknown to scripts.
   */
  readable: boolean;
}

export type PictureFit = "cover" | "contain";

export interface Frame {
  /** Where the picture goes in the box. */
  x: number;
  y: number;
  width: number;
  height: number;
  /** The part of the picture that is shown, in its own pixels. */
  sx: number;
  sy: number;
  sw: number;
  sh: number;
}

function loadImage(src: string, crossOrigin: boolean): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    if (crossOrigin) image.crossOrigin = "anonymous";
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("The picture could not be loaded"));
    image.src = src;
  });
}

function isOtherSite(src: string): boolean {
  try {
    const url = new URL(src, document.baseURI);
    return url.protocol.startsWith("http") && url.origin !== window.location.origin;
  } catch {
    return false;
  }
}

/**
 * Loads a picture for pixel work. One without CORS headers comes back with
 * `readable: false`; one that fails altogether is replaced by `fallback`.
 */
export async function loadPicture(src: string, fallback: string): Promise<Picture> {
  const attempts: Array<[string, boolean, boolean]> = isOtherSite(src)
    ? [
        [src, true, true],
        [src, false, false],
        [fallback, false, true],
      ]
    : [
        [src, false, true],
        [fallback, false, true],
      ];
  for (const [url, crossOrigin, readable] of attempts) {
    try {
      const source = await loadImage(url, crossOrigin);
      // An SVG without width and height has no size of its own in some browsers.
      const width = source.naturalWidth || 960;
      const height = source.naturalHeight || 600;
      return { source, width, height, readable };
    } catch {
      // Try the next way to get a picture.
    }
  }
  throw new Error("No picture could be loaded");
}

/** Places a picture inside a box with an empty margin around it. */
export function framePicture(
  picture: Picture,
  boxWidth: number,
  boxHeight: number,
  margin: number,
  fit: PictureFit,
): Frame {
  const width = Math.max(1, boxWidth - margin * 2);
  const height = Math.max(1, boxHeight - margin * 2);
  const ratioX = width / picture.width;
  const ratioY = height / picture.height;

  if (fit === "contain") {
    const ratio = Math.min(ratioX, ratioY);
    const w = picture.width * ratio;
    const h = picture.height * ratio;
    return {
      x: (boxWidth - w) / 2,
      y: (boxHeight - h) / 2,
      width: w,
      height: h,
      sx: 0,
      sy: 0,
      sw: picture.width,
      sh: picture.height,
    };
  }

  const ratio = Math.max(ratioX, ratioY);
  const sw = width / ratio;
  const sh = height / ratio;
  return {
    x: margin,
    y: margin,
    width,
    height,
    sx: (picture.width - sw) / 2,
    sy: (picture.height - sh) / 2,
    sw,
    sh,
  };
}

export interface Sample {
  canvas: HTMLCanvasElement;
  /** RGBA bytes, or null when the browser does not let scripts read the picture. */
  data: Uint8ClampedArray | null;
}

/** Scales the framed part of a picture to `cols` x `rows` and reads its colours. */
export function samplePicture(picture: Picture, frame: Frame, cols: number, rows: number): Sample {
  const canvas = document.createElement("canvas");
  canvas.width = cols;
  canvas.height = rows;
  const ctx = canvas.getContext("2d", { willReadFrequently: picture.readable });
  if (!ctx) return { canvas, data: null };
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(picture.source, frame.sx, frame.sy, frame.sw, frame.sh, 0, 0, cols, rows);
  if (!picture.readable) return { canvas, data: null };
  try {
    return { canvas, data: ctx.getImageData(0, 0, cols, rows).data };
  } catch {
    return { canvas, data: null };
  }
}
