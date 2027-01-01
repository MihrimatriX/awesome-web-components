/**
 * The right half of a generic face, drawn by hand as landmarks: x, y (down) and z (towards
 * the viewer) in hundredths of half a face height. The left half is its mirror image.
 */
const HALF_POINTS =
  "0 -122 10, 0 -99 42, 0 -72 58, 0 -47 65, 0 -27 67, 0 -13 60, 0 3 72, 0 17 85, " +
  "0 29 97, 0 41 76, 0 52 79, 0 60 74, 0 70 78, 0 80 68, 0 93 74, 0 107 58, 27 -118 6, " +
  "51 -103 0, 69 -80 -8, 79 -50 -15, 81 -18 -20, 79 10 -20, 72.5 38 -14, 59.5 66 0, " +
  "41 89 20, 21 103 42, 27 -94 37, 24 -66 55, 52 -76 27, 47 -50 44, 67 -47 13, " +
  "13 -28 65, 30 -35 63, 47 -32 53, 62 -22 30, 15 -10 46, 23 -17 52, 36 -17 50, " +
  "48 -8 34, 37 -2 44, 24 -2 47, 18 8 50, 35 10 47, 53 6 38, 68 2 10, 43 24 45, " +
  "62 24 20, 25 24 50, 7 7 64, 9 20 72, 16 33 60, 8 38 73, 6 27 90, 28 43 53, 26 60 54, " +
  "7 50 79, 16 55 68, 13 68 71, 12 60 70, 44 46 40, 60 46 14, 40 67 36, 26 77 52, " +
  "12 82 64, 12 95 69, 30 90 38";

/** Triangles between those points, all with the same winding. */
const HALF_FACETS =
  "1 0 16,2 1 26,1 16 26,16 17 26,3 2 27,2 26 27,17 18 28,26 17 28,27 26 28,27 28 29," +
  "18 19 30,28 18 30,19 20 30,29 28 30,5 4 31,4 3 31,3 27 32,31 3 32,27 29 32,29 30 33," +
  "32 29 33,30 20 34,33 30 34,6 5 35,5 31 35,31 32 36,35 31 36,32 33 37,36 32 37," +
  "33 34 38,37 33 38,37 38 39,35 36 40,36 37 40,37 39 40,35 40 41,40 39 42,41 40 42," +
  "39 38 43,42 39 43,20 21 44,34 20 44,38 34 44,43 38 44,42 43 45,21 22 46,43 44 46," +
  "44 21 46,45 43 46,41 42 47,42 45 47,7 6 48,6 35 48,35 41 48,41 47 49,7 48 49," +
  "48 41 49,49 47 50,9 8 51,8 7 52,7 49 52,49 50 52,50 51 52,51 8 52,47 45 53,50 47 53," +
  "51 50 53,10 9 55,9 51 55,11 10 55,51 53 56,55 51 56,53 54 56,12 11 57,11 55 58," +
  "55 56 58,57 11 58,56 54 58,54 57 58,53 45 59,54 53 59,22 23 60,23 59 60,45 46 60," +
  "59 45 60,46 22 60,23 24 61,54 59 61,59 23 61,61 24 62,57 54 62,54 61 62,13 12 63," +
  "12 57 63,14 13 63,57 62 63,15 14 64,25 15 64,14 63 64,24 25 65,62 24 65,25 64 65," +
  "63 62 65,64 63 65";

/** Points on the middle line of the face; both halves share them. */
const MIDLINE = 16;

export type Vec3 = [x: number, y: number, z: number];
export type Facet = [a: number, b: number, c: number];

export interface FacePoint {
  position: Vec3;
  normal: Vec3;
}

export interface FaceModel {
  vertices: Vec3[];
  facets: Facet[];
  /** A regular grid of points on the surface, for the dotted version of the face. */
  cloud: FacePoint[];
}

const numbers = (text: string) => text.split(" ").map(Number);

export function facetNormal(a: Vec3, b: Vec3, c: Vec3): Vec3 {
  const ux = b[0] - a[0];
  const uy = b[1] - a[1];
  const uz = b[2] - a[2];
  const vx = c[0] - a[0];
  const vy = c[1] - a[1];
  const vz = c[2] - a[2];
  const x = uy * vz - uz * vy;
  const y = uz * vx - ux * vz;
  const z = ux * vy - uy * vx;
  const length = Math.hypot(x, y, z) || 1;
  return [x / length, y / length, z / length];
}

/** Lays a grid over the face and lifts every grid point onto the facet below it. */
function samplePoints(vertices: Vec3[], facets: Facet[], spacing: number): FacePoint[] {
  const sums = vertices.map((): Vec3 => [0, 0, 0]);
  for (const facet of facets) {
    const normal = facetNormal(vertices[facet[0]]!, vertices[facet[1]]!, vertices[facet[2]]!);
    for (const index of facet) {
      for (let axis = 0; axis < 3; axis += 1) sums[index]![axis]! += normal[axis]!;
    }
  }

  const cloud: FacePoint[] = [];
  const rows = Math.ceil(2.3 / spacing);
  const half = Math.ceil(0.85 / spacing);
  for (let row = 0; row <= rows; row += 1) {
    const y = -1.21 + row * spacing;
    for (let column = -half; column <= half; column += 1) {
      const x = (column + (row % 2) / 2) * spacing;
      for (const [ia, ib, ic] of facets) {
        const a = vertices[ia]!;
        const b = vertices[ib]!;
        const c = vertices[ic]!;
        const area = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
        const wb = ((x - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y - a[1])) / area;
        const wc = ((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) / area;
        const wa = 1 - wb - wc;
        if (wa < 0 || wb < 0 || wc < 0) continue;
        const normal = [0, 1, 2].map(
          (axis) => wa * sums[ia]![axis]! + wb * sums[ib]![axis]! + wc * sums[ic]![axis]!,
        ) as Vec3;
        const length = Math.hypot(...normal) || 1;
        cloud.push({
          position: [x, y, wa * a[2] + wb * b[2] + wc * c[2]],
          normal: [normal[0] / length, normal[1] / length, normal[2] / length],
        });
        break;
      }
    }
  }
  return cloud;
}

/** The whole face, with `spacing` between the points of its cloud. */
export function buildFace(spacing: number): FaceModel {
  const right = HALF_POINTS.split(", ").map((point) => {
    const [x, y, z] = numbers(point);
    return [x! / 100, y! / 100, z! / 100] as Vec3;
  });
  const left = right.slice(MIDLINE).map(([x, y, z]): Vec3 => [-x, y, z]);
  const mirrored = (index: number) => (index < MIDLINE ? index : index + right.length - MIDLINE);

  const facets: Facet[] = [];
  for (const facet of HALF_FACETS.split(",")) {
    const [a, b, c] = numbers(facet) as Facet;
    facets.push([a, b, c], [mirrored(a), mirrored(c), mirrored(b)]);
  }
  const vertices = [...right, ...left];
  return { vertices, facets, cloud: samplePoints(vertices, facets, spacing) };
}

/** Index of the mirror image of a landmark on the right half. */
export const MIRROR_OFFSET = HALF_POINTS.split(", ").length - MIDLINE;
