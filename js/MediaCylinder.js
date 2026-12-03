import MediaTexture from './MediaTexture.js';
import CurvedPanel from './CurvedPanel.js';

/**
 * MediaCylinder — several media panels placed side by side around a cylinder.
 * Every media keeps its own ratio (no crop, no stretch):
 *   - each panel's width = height × media ratio
 *   - if all panels don't fit around the cylinder at full height,
 *     they are all scaled down together (same height for every panel).
 */
export default class MediaCylinder {
  constructor({
    sources = [],
    radius = 0.4,
    height = 1.6, // maximum panel height, in meters
    position = { x: 0, y: 0, z: 0 },
    gap = 0.02, // space between panels, in meters (ignored when overlap > 0)
    overlap = 0, // 0 → 0.9: part of each panel's width covered by the next one
    feather = 0, // 0 → 0.5: part of each panel's width that fades out on each side
    opacity = 1, // panels transparency: 0 = invisible, 1 = opaque
    animation = {}, // default animation for every panel (see PanelAnimation.js)
    stagger = 0, // extra delay added per panel (s) → wave effect around the cylinder
  } = {}) {
    this.radius = radius;
    this.maxHeight = height;
    this.overlap = Math.min(Math.max(overlap, 0), 0.9);
    this.gap = this.overlap > 0 ? 0 : gap;

    this.group = new THREE.Group();
    this.group.position.set(position.x, position.y, position.z);

    this.panels = sources.map((source, i) => {
      // A source is either a path string or { src, animation: {...} }.
      const item = typeof source === 'string' ? { src: source } : source;
      return new CurvedPanel({
        media: new MediaTexture(item.src),
        // Each panel 2 mm further out than the previous one: overlapping
        // panels never sit on the exact same surface (no flickering).
        radius: radius + i * 0.002,
        opacity,
        feather,
        // Per-panel settings override the defaults.
        animation: { ...animation, delay: (animation.delay || 0) + i * stagger, ...item.animation },
      });
    });
    this.panels.forEach((panel) => this.group.add(panel.mesh));

    this.layout();
  }

  /** Wait for every media's size, then place the panels. */
  async layout() {
    const results = await Promise.allSettled(this.panels.map((p) => p.media.ready));

    // Keep only the media that loaded (a broken file shouldn't break the others).
    const items = [];
    results.forEach((result, i) => {
      if (result.status === 'fulfilled') {
        items.push({ panel: this.panels[i], aspect: result.value });
      } else {
        console.error(result.reason);
      }
    });
    if (items.length === 0) return;

    // With overlap, each panel only "uses" (1 - overlap) of its width:
    // the rest is covered by the next panel → panels get bigger.
    const step = 1 - this.overlap;

    // Height that makes all panels (+ gaps) fit exactly around the cylinder.
    const circumference = 2 * Math.PI * this.radius;
    const available = circumference - items.length * this.gap;
    const totalRatio = items.reduce((sum, item) => sum + item.aspect, 0);
    const height = Math.min(this.maxHeight, available / (totalRatio * step));

    // Place panels one after the other, panel 0 centered in front (+z).
    // A panel's arc length = its width, so its angle = width / radius.
    let angle = -(items[0].aspect * height) / 2 / this.radius;
    items.forEach(({ panel, aspect }) => {
      const width = aspect * height;
      const middle = angle + width / 2 / this.radius;
      panel.build({ width, height, angle: middle });
      angle += (width * step + this.gap) / this.radius;
    });

    this.panelHeight = height;
  }

  /** Add all panels to a Three.js scene (or any Object3D). */
  addTo(parent) {
    parent.add(this.group);
  }

  /** Called every frame: animate each panel. */
  update(delta) {
    this.panels.forEach((panel) => panel.update(delta));
  }
}
