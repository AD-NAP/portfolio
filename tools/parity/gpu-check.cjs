// Lab fix 1: the starting level for a few GPUs and screens. The GPU's name is stood in by window.__gpuName (a
// Mac can't be borrowed for a test), the screen by the window size and device ratio. Without ?fix=1 every row
// starts where the device's memory and cores put it (high here).
//   node tools/parity/gpu-check.cjs <page url>
const { chromium } = require("module").createRequire(process.env.PW_PATH || "C:/Users/Admin/Documents/Workspace/projects/portfolio-lab/package.json")("playwright");
const CASES = [
  ["Apple M2 in Chrome, 14-inch window", "ANGLE (Apple, ANGLE Metal Renderer: Apple M2, Unspecified Version)", 1512, 860, 2],
  ["Apple in Safari, 14-inch window", "Apple GPU", 1440, 900, 2],
  ["Apple in Safari, 16-inch full screen", "Apple GPU", 1728, 1117, 2],
  ["Apple on a 1x external screen", "Apple GPU", 1440, 900, 1],
  ["Intel Iris laptop at 1.5x", "ANGLE (Intel, Intel(R) Iris(R) Xe Graphics Direct3D11 vs_5_0 ps_5_0, D3D11)", 1536, 864, 1.5],
  ["NVIDIA desktop at 2x", "ANGLE (NVIDIA, NVIDIA GeForce RTX 3070 Direct3D11 vs_5_0 ps_5_0, D3D11)", 1440, 900, 2],
  ["SwiftShader (software)", "ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)", 1440, 900, 2],
];
(async () => {
  const b = await chromium.launch();
  for (const fix of [false, true]) {
    console.log(fix ? "\n?fix=1" : "\nno flag (live)");
    for (const [name, gpu, w, h, dpr] of CASES) {
      const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr });
      const p = await ctx.newPage();
      await p.addInitScript((g) => { window.__gpuName = g; }, gpu);
      const u = new URL(process.argv[2]); if (fix) u.searchParams.set("fix", "1");
      await p.goto(u.toString()); await p.waitForTimeout(300);
      const q = await p.evaluate(() => ["low", "medium", "high"][+document.querySelector(".hero12").dataset.quality]);
      console.log(`  ${name.padEnd(38)} ${((w * h * dpr * dpr) / 1e6).toFixed(1).padStart(4)} M px  ${q}`);
      await ctx.close();
    }
  }
  await b.close();
})();
