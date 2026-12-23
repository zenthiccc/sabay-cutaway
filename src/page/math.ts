export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v))
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
/** 0 before `from`, 1 after `to`, eased in between. */
export const ease = (v: number, from: number, to: number) => { const t = clamp((v - from) / (to - from)); return t * t * (3 - 2 * t) }
/** Like `ease`, but slower to leave and arrive, and quicker between. */
export const glide = (v: number, from: number, to: number) => { const t = clamp((v - from) / (to - from)); return t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2 }
