// Stands in for remotion/studio.tsx when the video's popup.ts is bundled for the browser: only the helpers popup.ts imports.
// The live page never builds a pop-up book backdrop, so `backdrop` is a stub.
import type * as THREE from "three";

export type Rig = { scene: THREE.Scene; env: THREE.Texture; set: unknown };
export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const held = (frame: number, fps: number, seconds = 0.1) => { const n = Math.max(1, Math.round(fps * seconds)); return Math.floor(frame / n) * n; };
export const backdrop = (): never => { throw new Error("backdrop is not part of the live table"); };
