/**
 * CurvedPanel — one media (video or image) bent onto a cylinder surface.
 * Its size and position are decided by MediaCylinder (see build()),
 * once every media's proportions are known.
 */
import PanelAnimation from './PanelAnimation.js';
import PanelTrail from './PanelTrail.js';

const BLENDINGS = {
  normal: THREE.NormalBlending,
  additive: THREE.AdditiveBlending,
};

export default class CurvedPanel {
  constructor({
    media,
    radius,
    opacity = 0.95,
    feather = 0,
    featherY = feather,
    blending = 'additive',   // while entering / leaving
    blendingIn = 'normal',   // once fully arrived ("in")
    animation = {},
    trail = {},
  }) {
    this.media = media;
    this.radius = radius;
    this.blending = BLENDINGS[blending] ?? THREE.AdditiveBlending;
    this.blendingIn = BLENDINGS[blendingIn] ?? THREE.NormalBlending;
    this.animation = new PanelAnimation(animation);
    this.normal = new THREE.Vector3(0, 0, 1); // direction the panel faces
    this.built = false;
    this.maxOpacity = opacity;
    this.gazed = false; // set every frame by MediaCylinder (GazeDetector)
    this.baseY = 0; // vertical position of the panel's row (set in build())

    const material = new THREE.MeshBasicMaterial({
      map: media.texture,
      side: THREE.DoubleSide, // visible from inside the cylinder too
      transparent: true,      // needed for opacity < 1 and PNG transparency
      // 0 = invisible, 1 = opaque. Gaze mode: starts hidden.
      opacity: this.animation.hiddenByDefault ? 0 : opacity,
      // Soft edges: left/right (feather) and top/bottom (featherY).
      alphaMap: feather > 0 || featherY > 0 ? CurvedPanel.featherTexture(feather, featherY) : null,
      // false = overlapping panels blend together instead of hiding each other.
      depthWrite: false,
      blending: this.blending, // switched to blendingIn once the panel is in (see update)
    });

    // Empty geometry until MediaCylinder calls build().
    this.mesh = new THREE.Mesh(new THREE.BufferGeometry(), material);

    // Fading copies left behind when the panel moves (see PanelTrail.js).
    this.trail = new PanelTrail(this.mesh, trail);
  }

  /** The panel mesh + its trail ghosts, to add to the scene. */
  get meshes() {
    return [this.mesh, ...this.trail.ghosts];
  }

  /**
   * Create the curved geometry. width / height must match the media ratio
   * (MediaCylinder takes care of it), so the media is never cropped or squashed.
   * angle = where the middle of the panel sits around the cylinder (radians).
   * y = vertical center of the panel (its grid row), relative to the cylinder center.
   */
  build({ width, height, angle, y = 0 }) {
    this.baseY = y;
    // Many width segments so the curve is smooth.
    const geometry = new THREE.PlaneGeometry(width, height, 64, 1);
    CurvedPanel.bend(geometry, this.radius);

    this.mesh.geometry.dispose();
    this.mesh.geometry = geometry;
    this.mesh.rotation.y = angle;
    this.mesh.position.set(0, y, 0);
    this.trail.setShape(geometry, angle);

    // Normal of the panel's middle = from the cylinder axis outward.
    this.normal.set(Math.sin(angle), 0, Math.cos(angle));
    this.built = true;
  }

  /** Called every frame: slide along the normal and (gaze mode) fade in/out. */
  update(delta) {
    if (!this.built) return; // wait until the media is loaded and placed

    const progress = this.animation.update(delta, this.gazed);
    // Viewer is inside the cylinder: "closer" = inward, against the outward normal.
    this.mesh.position
      .copy(this.normal)
      .multiplyScalar(-progress * this.animation.distance);
    this.mesh.position.y = this.baseY; // stay on its grid row

    if (this.animation.hiddenByDefault) {
      const visibility = Math.min(Math.max(progress, 0), 1);
      this.mesh.material.opacity = this.maxOpacity * visibility;
      this.mesh.visible = visibility > 0.001; // skip drawing fully hidden panels
    }

    // Fully arrived → blendingIn (normal); entering / leaving → blending (additive).
    this.mesh.material.blending = this.animation.isIn ? this.blendingIn : this.blending;

    this.trail.update(delta);

    // Videos only play while visible: saves decoding/battery, esp. on phones.
    if (this.media.isVideo) {
      if (this.mesh.visible) this.media.play();
      else this.media.pause();
    }
  }

  /**
   * World-space center of the panel (at rest, on the cylinder) and its normal.
   * Used by GazeDetector.
   */
  getWorldCenter(targetCenter, targetNormal) {
    const parent = this.mesh.parent;
    targetCenter.copy(this.normal).multiplyScalar(this.radius);
    targetCenter.y = this.baseY;
    parent.localToWorld(targetCenter);
    targetNormal.copy(this.normal).transformDirection(parent.matrixWorld);
  }

  /**
   * Gradient used as alphaMap: transparent on all 4 edges, opaque in the middle,
   * so panels blend with their neighbours left/right AND with the rows above/below.
   * featherX / featherY = size of each fade, as a fraction of the panel (0 → 0.5).
   *   alpha (each axis):  0 ──/‾‾‾‾‾‾‾‾\── 0
   * Textures are cached: panels with the same values share one.
   */
  static featherTexture(featherX, featherY = featherX) {
    const key = `${featherX}|${featherY}`;
    CurvedPanel.featherCache ??= new Map();
    if (CurvedPanel.featherCache.has(key)) return CurvedPanel.featherCache.get(key);

    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    const fade = (feather, x0, y0, x1, y1) => {
      const f = Math.min(Math.max(feather, 0.001), 0.5);
      const gradient = ctx.createLinearGradient(x0, y0, x1, y1);
      gradient.addColorStop(0, '#000');     // black = transparent
      gradient.addColorStop(f, '#fff');     // white = opaque
      gradient.addColorStop(1 - f, '#fff');
      gradient.addColorStop(1, '#000');
      return gradient;
    };

    // Horizontal fade (left/right), then multiplied by the vertical fade (top/bottom).
    ctx.fillStyle = fade(featherX, 0, 0, size, 0);
    ctx.fillRect(0, 0, size, size);
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = fade(featherY, 0, 0, 0, size);
    ctx.fillRect(0, 0, size, size);

    const texture = new THREE.CanvasTexture(canvas);
    CurvedPanel.featherCache.set(key, texture);
    return texture;
  }

  /**
   * Wrap a flat plane around a cylinder of the given radius.
   * Each vertex keeps its distance along the plane (arc length = x),
   * so the media is not stretched:
   *   angle θ = x / radius
   *   x' = radius · sin θ
   *   z' = radius · cos θ   (the middle of the panel faces +z)
   */
  static bend(geometry, radius) {
    const positions = geometry.attributes.position;

    for (let i = 0; i < positions.count; i++) {
      const angle = positions.getX(i) / radius;
      positions.setX(i, radius * Math.sin(angle));
      positions.setZ(i, radius * Math.cos(angle));
    }

    positions.needsUpdate = true;
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere(); // keeps frustum culling correct
  }
}
