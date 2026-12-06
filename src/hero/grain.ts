// The paper grain as a ready-made picture, for the low quality level. The grain is an SVG noise filter
// (#grain in styles/defs.ts) laid over the whole frame, and a browser computes that filter again every
// time the frame repaints. Here the same filter is drawn once into a 256 px tile, which the page then
// simply repeats. It looks the same; only the pattern repeats every 256 px, too fine to notice.
// `k` draws the tile with more pixels (2 on a 2x screen, lab fix 3), so the grain stays as fine as the filter's.

import { punchRgb } from "../perf/punch";

const TILE = 256;
const tiles = new Map<number, Promise<string>>();

/** A blob URL of one grain tile (made once per k, then shared). `punched`: its colours get the hero's colour
 *  punch (lab fix 3, which drops the live filter that otherwise does it). */
export function grainTile(k = 1, punched = false): Promise<string> {
  const key = punched ? -k : k;
  let tile = tiles.get(key);
  if (tile) return tile;
  tile = new Promise((done, fail) => {
    const px = TILE * k;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}"${k > 1 ? ` viewBox="0 0 ${TILE} ${TILE}"` : ""}>
      <filter id="g" x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" stitchTiles="stitch"/>
        <feColorMatrix type="saturate" values="0"/>
        <feComponentTransfer><feFuncA type="table" tableValues="0 .09"/></feComponentTransfer>
      </filter><rect width="${TILE}" height="${TILE}" filter="url(#g)"/></svg>`;
    const img = new Image();
    img.onload = () => {
      const c = document.createElement("canvas");
      c.width = c.height = px;
      const g = c.getContext("2d")!;
      g.drawImage(img, 0, 0);
      if (punched) {
        const d = g.getImageData(0, 0, px, px), a = d.data;
        for (let i = 0; i < a.length; i += 4) {
          const [r, gg, b] = punchRgb(a[i] / 255, a[i + 1] / 255, a[i + 2] / 255);
          a[i] = r * 255; a[i + 1] = gg * 255; a[i + 2] = b * 255;
        }
        g.putImageData(d, 0, 0);
      }
      c.toBlob((b) => (b ? done(URL.createObjectURL(b)) : fail(new Error("grain tile"))));
    };
    img.onerror = fail;
    img.src = "data:image/svg+xml," + encodeURIComponent(svg);
  });
  tiles.set(key, tile);
  return tile;
}
