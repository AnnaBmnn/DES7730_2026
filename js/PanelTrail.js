/**
 * PanelTrail — leaves a fading trail behind a moving panel.
 *
 * A few "ghost" copies of the panel (same geometry and texture, no extra
 * memory) are drawn where the panel was a moment ago:
 *   ghost 1 = position `spacing` seconds ago, ghost 2 = 2 × spacing ago, …
 * Each ghost is more transparent than the previous one. When the panel
 * stops moving, the ghosts catch up with it and fade away.
 */
export default class PanelTrail {
  static DEFAULTS = {
    enabled: true,
    count: 5,        // number of ghosts
    spacing: 0.06,   // seconds between two ghosts (bigger = longer trail)
    opacity: 0.5,    // opacity of the first ghost, relative to the panel
  };

  constructor(source, options = {}) {
    Object.assign(this, PanelTrail.DEFAULTS, options);
    this.source = source; // the panel's mesh
    this.time = 0;
    this.history = []; // past states of the panel, newest first

    this.ghosts = [];
    if (!this.enabled) return;

    for (let i = 0; i < this.count; i++) {
      // clone() shares the textures (video, alphaMap) → no extra memory.
      const ghost = new THREE.Mesh(source.geometry, source.material.clone());
      ghost.visible = false;
      this.ghosts.push(ghost);
    }
  }

  /** Called when the panel geometry changes (ghosts use the same shape). */
  setShape(geometry) {
    this.ghosts.forEach((ghost) => {
      ghost.geometry = geometry;
    });
  }

  /** Forget the past positions (e.g. the panel was moved somewhere else). */
  reset() {
    this.history.length = 0;
    this.ghosts.forEach((ghost) => {
      ghost.visible = false;
    });
  }

  /** Called every frame, after the panel has moved. */
  update(delta) {
    if (this.ghosts.length === 0) return;

    const { position, quaternion, material, visible } = this.source;
    this.time += delta;

    // Record the current state, keep only what the trail needs.
    this.history.unshift({
      time: this.time,
      x: position.x,
      y: position.y,
      z: position.z,
      opacity: material.opacity,
      visible,
    });
    const maxAge = (this.count + 1) * this.spacing;
    while (this.history.length > 1 && this.time - this.history[this.history.length - 1].time > maxAge) {
      this.history.pop();
    }

    this.ghosts.forEach((ghost, i) => {
      const past = this.sampleAt(this.time - (i + 1) * this.spacing);
      if (!past || !past.visible) {
        ghost.visible = false;
        return;
      }

      // Fade the ghost when it sits on top of the panel (panel not moving).
      const distance = Math.hypot(past.x - position.x, past.y - position.y, past.z - position.z);
      const separation = Math.min(1, distance / 0.05);

      // Further ghosts = more transparent.
      const falloff = 1 - i / this.count;

      ghost.position.set(past.x, past.y, past.z);
      ghost.quaternion.copy(quaternion); // same orientation as the panel
      ghost.material.opacity = past.opacity * this.opacity * falloff * separation;
      ghost.visible = ghost.material.opacity > 0.001;
    });
  }

  /** Most recent recorded state at or before the given time. */
  sampleAt(time) {
    return this.history.find((entry) => entry.time <= time) ?? null;
  }
}
