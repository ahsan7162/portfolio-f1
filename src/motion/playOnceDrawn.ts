import { gsap } from './gsap';

/**
 * Plays an animation built paused, once what was just mounted has been drawn. Played in the task that
 * mounts it, it counts the time that took, and a short move is mostly over by its first frame.
 */
export function playOnceDrawn(animation: gsap.core.Animation) {
  // On a tick, where GSAP's clock is this frame's and not the last one's.
  requestAnimationFrame(() => requestAnimationFrame(() => gsap.ticker.add(() => { animation.play(); }, true)));
}
