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
 * PanelAnimation — drives how far a panel moves along its normal
 * (toward the viewer) and, in gaze mode, how visible it is.
 *
 * trigger: 'gaze'  → hidden by default. Once revealed (reveal(), called by
 *                    MediaCylinder every `revealEvery` seconds where you look):
 *                    in (duration, finishes even if the gaze leaves)
 *                    → stays while gazed, then `linger` seconds after the gaze left
 *                    → out (durationOut): goes back and hides.
 *                    Looking at it again during "out" brings it back in.
 * trigger: 'loop'  → always visible; goes out and back forever:
 *                    delay → out (duration) → hold → back (duration) → hold → …
 */
export default class PanelAnimation {
  static DEFAULTS = {
    enabled: true,
    trigger: 'gaze',     // 'gaze' | 'loop'
    distance: 0.5,       // meters the panel moves toward the viewer
    duration: 1.5,       // seconds to come out
    durationOut: null,   // seconds to go back (null = same as duration)
    easing: 'sine',      // see EASINGS above
    // gaze mode only:
    linger: 2,           // seconds it stays visible after the gaze leaves:
                         // a number, or [min, max] = random each time it appears
    // loop mode only:
    delay: 0,            // seconds before the first movement
    hold: 0.5,           // seconds paused at each end
    loop: true,          // false = go out once and stay there
  };

  constructor(options = {}) {
    Object.assign(this, PanelAnimation.DEFAULTS, options);
    this.elapsed = 0;
    this.progress = 0; // gaze mode: 0 = hidden/back, 1 = visible/out
    this.state = 'hidden'; // gaze mode: hidden → in → shown → out → hidden
    this.lingerTime = 0;
  }

  /** True when the panel must be invisible while not revealed. */
  get hiddenByDefault() {
    return this.enabled && this.trigger === 'gaze';
  }

  /**
   * Returns the eased progress (0 → 1, can overshoot with easeOutBack).
   * gazed: is the viewer looking at this panel (gaze mode only).
   */
  update(delta, gazed = false) {
    if (!this.enabled) return 0;
    const ease = EASINGS[this.easing] || EASINGS.sine;
    this.raw = this.trigger === 'gaze' ? this.updateGaze(delta, gazed) : this.updateLoop(delta);
    return ease(this.raw);
  }

  /** Can this panel be revealed now (hidden, or on its way out)? */
  get canReveal() {
    return this.hiddenByDefault && (this.state === 'hidden' || this.state === 'out');
  }

  /** Start appearing (gaze mode). Called by MediaCylinder on its reveal beat. */
  reveal() {
    if (!this.canReveal) return;
    this.state = 'in';
    this.lingerFor = PanelAnimation.pick(this.linger); // new random stay each time
  }

  /** A number → itself; [min, max] → random value in that range. */
  static pick(value) {
    if (!Array.isArray(value)) return value;
    const [min, max] = value;
    return min + Math.random() * (max - min);
  }

  /** True when the panel has fully arrived (and not started leaving yet). */
  get isIn() {
    if (!this.enabled) return false;
    return this.trigger === 'gaze' ? this.state === 'shown' : this.raw >= 1;
  }

  /**
   * Gaze state machine:
   *   hidden ──reveal()──▶ in ──progress = 1──▶ shown ──linger s without gaze──▶ out ──▶ hidden
   *                         ▲                                                     │
   *                         └──────────── gazed again / reveal() ─────────────────┘
   */
  updateGaze(delta, gazed) {
    const outTime = this.durationOut ?? this.duration;

    switch (this.state) {
      case 'hidden':
        // Waits for reveal() (MediaCylinder's beat), not just for the gaze.
        break;

      case 'in': // keeps going even if the gaze leaves
        this.progress = Math.min(1, this.progress + delta / this.duration);
        if (this.progress >= 1) {
          this.state = 'shown';
          this.lingerTime = 0;
        }
        break;

      case 'shown':
        // Countdown only while not looked at; looking again resets it.
        this.lingerTime = gazed ? 0 : this.lingerTime + delta;
        if (this.lingerTime >= (this.lingerFor ?? PanelAnimation.pick(this.linger))) this.state = 'out';
        break;

      case 'out':
        if (gazed) {
          this.state = 'in'; // looked at again: come back
          break;
        }
        this.progress = Math.max(0, this.progress - delta / outTime);
        if (this.progress <= 0) this.state = 'hidden';
        break;
    }

    return this.progress;
  }

  updateLoop(delta) {
    this.elapsed += delta;
    const t = this.elapsed - this.delay;
    if (t <= 0) return 0;

    if (!this.loop) return Math.min(t / this.duration, 1);

    const cycle = 2 * (this.duration + this.hold);
    const time = t % cycle;

    if (time < this.duration) return time / this.duration;                 // going out
    if (time < this.duration + this.hold) return 1;                        // hold out
    if (time < 2 * this.duration + this.hold) {
      return 1 - (time - this.duration - this.hold) / this.duration;       // coming back
    }
    return 0;                                                              // hold in
  }
}
