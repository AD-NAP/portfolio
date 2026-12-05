// The paper grain as a ready-made picture, for the low quality level. The grain is an SVG noise filter
// (#grain in styles/defs.ts) laid over the whole frame, and a browser computes that filter again every
// time the frame repaints. Here the same filter is drawn once into a 256 px tile, which the page then
// simply repeats. It looks the same; only the pattern repeats every 256 px, too fine to notice.

const TILE = 256;
let tile: Promise<string> | null = null;

/** A blob URL of one grain tile (made once, then shared). */
export function grainTile(): Promise<string> {
  tile ??= new Promise((done, fail) => {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${TILE}" height="${TILE}">
      <filter id="g" x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" stitchTiles="stitch"/>
        <feColorMatrix type="saturate" values="0"/>
        <feComponentTransfer><feFuncA type="table" tableValues="0 .09"/></feComponentTransfer>
      </filter><rect width="${TILE}" height="${TILE}" filter="url(#g)"/></svg>`;
    const img = new Image();
    img.onload = () => {
      const c = document.createElement("canvas");
      c.width = c.height = TILE;
      c.getContext("2d")!.drawImage(img, 0, 0);
      c.toBlob((b) => (b ? done(URL.createObjectURL(b)) : fail(new Error("grain tile"))));
    };
    img.onerror = fail;
    img.src = "data:image/svg+xml," + encodeURIComponent(svg);
  });
  return tile;
}
