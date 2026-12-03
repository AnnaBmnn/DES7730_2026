import MediaTexture from './MediaTexture.js';
import CurvedPanel from './CurvedPanel.js';
import GazeDetector from './GazeDetector.js';

/**
 * MediaCylinder — media panels laid out on a grid that covers the whole cylinder.
 *
 * Layout:
 *   - media are split into rows, in list order
 *   - rows share the cylinder height exactly (overlapping vertically by `overlap`)
 *   - every media keeps its own ratio (no crop, no stretch), width capped at maxWidth
 *   - in each row, panels are spread evenly all around the circumference:
 *     the horizontal overlap adapts per row so the row closes perfectly
 *   - automatic row count: the one whose horizontal overlap is closest to `overlap`
 */
export default class MediaCylinder {
  constructor({
    sources = [],
    radius = 0.4,
    height = 1.6, // cylinder height to cover, in meters
    position = { x: 0, y: 0.5, z: 0 },
    rows = null, // number of rows; null = automatic (best fit for the cylinder)
    maxWidth = Infinity, // meters: wider media are scaled down (ratio kept)
    overlap = 0, // 0 → 0.9: target part of each panel covered by its neighbours
                 // (vertical: exact; horizontal: adapts per row to close the circle)
    feather = 0, // 0 → 0.5: part of each panel's width that fades out (left + right)
    featherY = null, // 0 → 0.5: same for top + bottom (null = same as feather)
    opacity = 0.1, // panels transparency: 0 = invisible, 1 = opaque
    blending = 'additive', // 'additive' | 'normal' — while entering / leaving
    blendingIn = 'normal', // 'additive' | 'normal' — once fully arrived
    animation = {}, // default animation for every panel (see PanelAnimation.js)
    trail = {}, // default trail for every panel (see PanelTrail.js)
    stagger = 0, // extra delay added per panel (s) → wave effect around the cylinder
    gazeAngle = 15, // degrees: how close to the center of the view a panel must be
    revealEvery = 2, // seconds between two images appearing where you look
  } = {}) {
    this.gazeDetector = new GazeDetector({ maxAngle: gazeAngle });
    this.revealEvery = revealEvery;
    this.revealTimer = revealEvery; // first image appears as soon as you look
    this.radius = radius;
    this.height = height;
    this.rows = rows;
    this.maxWidth = maxWidth;
    this.overlap = Math.min(Math.max(overlap, 0), 0.9);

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
        blending,
        blendingIn,
        // Per-panel settings override the defaults.
        animation: { ...animation, delay: (animation.delay || 0) + i * stagger, ...item.animation },
        trail: { ...trail, ...item.trail },
      });
    });
    this.panels.forEach((panel) => this.group.add(...panel.meshes));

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
    const grid = this.buildGrid(items, circumference);

    // Rows from top to bottom, each overlapping the previous by `overlap`.
    const h = grid.rowHeight;
    let y = this.height / 2 - h / 2; // vertical center of the first row

    grid.rows.forEach((row) => {
      // Spread panels evenly: each one advances by width × row.step.
      // step < 1 → panels overlap, step > 1 → small gaps; the row always closes.
      let angle = -row.widths[0] / 2 / this.radius; // first panel centered in front
      row.items.forEach(({ panel, aspect }, i) => {
        const width = row.widths[i];
        const middle = angle + width / 2 / this.radius;
        // Capped panels are shorter than the row (ratio kept), centered vertically.
        panel.build({ width, height: width / aspect, angle: middle, y });
        angle += (width * row.step) / this.radius;
      });

      y -= h * (1 - this.overlap);
    });

    this.rowCount = grid.rows.length;
    this.rowHeight = h;
  }

  /** Width of a panel in a row of height h, capped at maxWidth. */
  panelWidth(aspect, h) {
    return Math.min(aspect * h, this.maxWidth);
  }

  /**
   * Build the grid for a given number of rows (or the best one when rows = null):
   *   rowHeight = height of every row, so the rows cover the cylinder height exactly:
   *     h × (count − (count − 1) × overlap) = cylinder height
   *   row.widths = each panel's width (ratio kept, capped at maxWidth)
   *   row.step   = how far each panel advances, as a fraction of its width,
   *                so the row exactly closes around the circumference
   */
  buildGrid(items, circumference) {
    const make = (count) => {
      const rowHeight = this.height / (count - (count - 1) * this.overlap);
      const rows = this.splitIntoRows(items, count, rowHeight).map((row) => {
        const widths = row.items.map((item) => this.panelWidth(item.aspect, rowHeight));
        const total = widths.reduce((sum, w) => sum + w, 0);
        return { ...row, widths, step: circumference / total };
      });
      return { rowHeight, rows };
    };

    if (this.rows) return make(Math.min(items.length, this.rows));

    // Automatic: the row count whose actual horizontal overlap (1 − step)
    // is closest to the wanted `overlap`, on average over the rows.
    let best = null;
    let bestError = Infinity;
    for (let count = 1; count <= Math.min(items.length, 12); count++) {
      const grid = make(count);
      const actual = grid.rows.reduce((sum, row) => sum + (1 - row.step), 0) / grid.rows.length;
      const error = Math.abs(actual - this.overlap);
      if (error < bestError) {
        bestError = error;
        best = grid;
      }
    }
    return best;
  }

  /**
   * Split items (in order) into rows with roughly the same total width.
   * Uses the real panel widths (capped at maxWidth) so every row is equally full.
   */
  splitIntoRows(items, count, rowHeight) {
    const widths = items.map((item) => this.panelWidth(item.aspect, rowHeight));
    const target = widths.reduce((sum, w) => sum + w, 0) / count;

    const rows = Array.from({ length: count }, () => ({ items: [] }));
    let before = 0;
    items.forEach((item, i) => {
      // Row chosen by where the middle of the item falls in the sequence.
      const index = Math.min(count - 1, Math.floor((before + widths[i] / 2) / target));
      rows[index].items.push(item);
      before += widths[i];
    });

    return rows.filter((row) => row.items.length > 0);
  }

  /** Add all panels to a Three.js scene (or any Object3D). */
  addTo(parent) {
    parent.add(this.group);
  }

  /**
   * Called every frame:
   *   1. find the panel you look at (keeps a visible panel from leaving)
   *   2. every `revealEvery` seconds, reveal the hidden panel closest to your gaze
   *      → the revealed panels linger, then leave: a trail following your gaze
   *   3. animate each panel
   */
  update(delta, camera) {
    // Gaze only works from inside the cylinder: outside, everything stays hidden.
    const inside = camera ? this.isInside(camera) : false;
    const gazed = inside ? this.gazeDetector.find(this.panels, camera) : null;

    this.revealTimer += delta;
    if (inside && this.revealTimer >= this.revealEvery) {
      const next = this.gazeDetector.find(this.panels, camera, (p) => p.animation.canReveal);
      if (next) {
        next.animation.reveal();
        this.revealTimer = 0; // next reveal in `revealEvery` seconds
      }
      // No hidden panel where you look: reveal as soon as there is one.
    }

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
