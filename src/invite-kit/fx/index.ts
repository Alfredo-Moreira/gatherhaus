// Shared effects. Check here before writing a new one; an effect two themes need moves here.
//
// | Effect      | What it does                                                             | Used by |
// | ----------- | ------------------------------------------------------------------------ | ------- |
// | Particles   | Ambient canvas particles: snow, fireflies, gold dust, embers. `burst`    | holiday-glow, elegant-soiree, backyard-summer |
// |             | stirs them up. Pauses off screen; nothing with reduced motion.           |         |
// | Confetti    | Full-screen confetti from the bottom corners, the top or the middle,     | birthday-bash |
// |             | fired by changing `fireKey`. Nothing with reduced motion.                |         |
// | useCanvasLoop | The rAF loop behind both: DPR-capped canvas, pauses when hidden.        | (fx)    |

export { Confetti, type ConfettiOrigin } from './confetti';
export { Particles, type ParticleKind } from './particles';
export { useCanvasLoop, type Frame } from './canvas-loop';
