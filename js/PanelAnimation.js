/**
 * Easing functions: take a progress 0 → 1, return an eased 0 → 1.
 * Use the name in the animation settings, e.g. { easing: 'easeOutBack' }.
 */
export const EASINGS = {
  linear: (t) => t,
  sine: (t) => (1 - Math.cos(Math.PI * t)) / 2,
  easeInOutCubic: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  easeOutBack: (t) => {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  },
  easeOutElastic: (t) => {
    if (t === 0 || t === 1) return t;
    return Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1;
  },
};

/**
 * PanelAnimation — moves a panel along its normal (toward the viewer and back).
 *
 * Timeline of one cycle (when loop = true):
 *   delay → go out (duration) → hold → come back (duration) → hold → go out …
 */
export default class PanelAnimation {
  static DEFAULTS = {
    enabled: true,
    distance: 0.5,     // meters the panel moves out along its normal
    duration: 2,       // seconds to go out (same to come back)
    delay: 0,          // seconds before the first movement
    hold: 0.5,         // seconds paused at each end
    easing: 'sine',    // see EASINGS above
    loop: true,        // false = go out once and stay there
  };

  constructor(options = {}) {
    Object.assign(this, PanelAnimation.DEFAULTS, options);
    this.elapsed = 0;
  }

  /** Returns the current distance from the cylinder surface, in meters. */
  update(delta) {
    if (!this.enabled) return 0;

    this.elapsed += delta;
    const t = this.elapsed - this.delay;
    if (t <= 0) return 0;

    const ease = EASINGS[this.easing] || EASINGS.sine;

    if (!this.loop) {
      return this.distance * ease(Math.min(t / this.duration, 1));
    }

    const cycle = 2 * (this.duration + this.hold);
    const time = t % cycle;

    let progress;
    if (time < this.duration) {
      progress = time / this.duration;                      // going out
    } else if (time < this.duration + this.hold) {
      progress = 1;                                         // hold out
    } else if (time < 2 * this.duration + this.hold) {
      progress = 1 - (time - this.duration - this.hold) / this.duration; // coming back
    } else {
      progress = 0;                                         // hold in
    }

    return this.distance * ease(progress);
  }
}
