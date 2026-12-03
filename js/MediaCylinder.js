import MediaTexture from './MediaTexture.js';
import CurvedPanel from './CurvedPanel.js';
import GazeDetector from './GazeDetector.js';

/**
 * MediaCylinder — media panels laid out on a grid that covers the whole cylinder.
 *
 * Layout (like a "justified" photo gallery wrapped around the cylinder):
 *   - media are split into rows, in list order
 *   - every media keeps its own ratio (no crop, no stretch)
 *   - each row's height is computed so its panels fill the full circumference
 *   - rows are stacked to fill the cylinder height (they overlap a bit
 *     vertically when needed, and blend thanks to the feathered edges)
 */
export default class MediaCylinder {
  constructor({
    sources = [],
    radius = 0.4,
    height = 1.6, // cylinder height to cover, in meters
    position = { x: 0, y: 0, z: 0 },
    rows = null, // number of rows; null = automatic (best fit for the cylinder)
    gap = 0.02, // space between panels, in meters (ignored when overlap > 0)
    overlap = 0, // 0 → 0.9: part of each panel's width covered by the next one
    feather = 0, // 0 → 0.5: part of each panel's width that fades out (left + right)
    featherY = null, // 0 → 0.5: same for top + bottom (null = same as feather)
    opacity = 0.1, // panels transparency: 0 = invisible, 1 = opaque
    animation = {}, // default animation for every panel (see PanelAnimation.js)
    stagger = 0, // extra delay added per panel (s) → wave effect around the cylinder
    gazeAngle = 15, // degrees: how close to the center of the view a panel must be
  } = {}) {
    this.gazeDetector = new GazeDetector({ maxAngle: gazeAngle });
    this.radius = radius;
    this.height = height;
    this.rows = rows;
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
        featherY: featherY ?? feather,
        // Per-panel settings override the defaults.
        animation: { ...animation, delay: (animation.delay || 0) + i * stagger, ...item.animation },
      });
    });
    this.panels.forEach((panel) => this.group.add(panel.mesh));

    this.layout();
  }

  /** Wait for every media's size, then place the panels on the grid. */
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

    const circumference = 2 * Math.PI * this.radius;
    // With overlap, each panel only "uses" (1 - overlap) of its width.
    const step = 1 - this.overlap;

    const rows = this.splitIntoRows(items, circumference, step);

    // Height of each row so that its panels fill the whole circumference:
    //   Σ (aspect × h × step + gap) = circumference
    rows.forEach((row) => {
      const rowAspect = row.items.reduce((sum, item) => sum + item.aspect, 0);
      const free = circumference - row.items.length * this.gap;
      row.height = free / (rowAspect * step);
    });

    // Stack rows to fill the cylinder height exactly.
    // seam > 0: rows overlap vertically by that much; seam < 0: gap between rows.
    const total = rows.reduce((sum, row) => sum + row.height, 0);
    const seam = rows.length > 1 ? (total - this.height) / (rows.length - 1) : 0;
    let top = rows.length > 1 ? this.height / 2 : rows[0].height / 2;

    rows.forEach((row) => {
      const h = row.height;
      const y = top - h / 2; // vertical center of the row (cylinder center = 0)

      // Place panels side by side around the cylinder, first one centered in front.
      let angle = -(row.items[0].aspect * h) / 2 / this.radius;
      row.items.forEach(({ panel, aspect }) => {
        const width = aspect * h;
        const middle = angle + width / 2 / this.radius;
        panel.build({ width, height: h, angle: middle, y });
        angle += (width * step + this.gap) / this.radius;
      });

      top -= h - seam;
    });

    this.rowCount = rows.length;
  }

  /**
   * Split items (in order) into rows with roughly the same total width.
   * Automatic row count: the one that makes the grid about as tall as the cylinder.
   */
  splitIntoRows(items, circumference, step) {
    const totalAspect = items.reduce((sum, item) => sum + item.aspect, 0);

    // rows ≈ √(height × step × Σaspect / circumference)
    const auto = Math.round(Math.sqrt((this.height * step * totalAspect) / circumference));
    const count = Math.min(items.length, Math.max(1, this.rows ?? auto));
    const target = totalAspect / count;

    const rows = Array.from({ length: count }, () => ({ items: [] }));
    let before = 0;
    items.forEach((item) => {
      // Row chosen by where the middle of the item falls in the sequence.
      const index = Math.min(count - 1, Math.floor((before + item.aspect / 2) / target));
      rows[index].items.push(item);
      before += item.aspect;
    });

    return rows.filter((row) => row.items.length > 0);
  }

  /** Add all panels to a Three.js scene (or any Object3D). */
  addTo(parent) {
    parent.add(this.group);
  }

  /** Called every frame: find the gazed panel, then animate each panel. */
  update(delta, camera) {
    // Gaze only works from inside the cylinder: outside, everything stays hidden.
    const inside = camera ? this.isInside(camera) : false;
    const gazed = inside ? this.gazeDetector.find(this.panels, camera) : null;

    this.panels.forEach((panel) => {
      panel.gazed = panel === gazed;
      panel.update(delta);
    });
  }

  /** Is the camera inside the cylinder (horizontal distance to its axis < radius)? */
  isInside(camera) {
    this.cameraLocal ??= new THREE.Vector3();
    camera.getWorldPosition(this.cameraLocal);
    this.group.worldToLocal(this.cameraLocal);
    return Math.hypot(this.cameraLocal.x, this.cameraLocal.z) < this.radius;
  }
}
