import PanelAnimation from './PanelAnimation.js';
import PanelTrail from './PanelTrail.js';

const BLENDINGS = {
  normal: THREE.NormalBlending,
  additive: THREE.AdditiveBlending,
};

/**
 * MediaPanel — base class for one media (video or image) shown in the scene.
 * Handles everything that does not depend on the panel's shape or placement:
 *   material (opacity, soft edges, blending), animation (appear / come closer /
 *   linger / leave), trail, and video play / pause.
 *
 * Subclasses decide the geometry and where the panel sits:
 *   - FlatPanel:   flat, placed in front of the viewer's gaze, facing them
 *   - CurvedPanel: bent onto a cylinder
 * They set `basePosition` (rest position) and `direction` (unit vector
 * "toward the viewer"), then `built = true`.
 */
export default class MediaPanel {
  constructor({
    media,
    opacity = 0.95,
    feather = 0,
    featherY = feather,
    blending = 'additive', // while entering / leaving
    blendingIn = 'normal', // once fully arrived ("in")
    animation = {},
    trail = {},
  }) {
    this.media = media;
    this.blending = BLENDINGS[blending] ?? THREE.AdditiveBlending;
    this.blendingIn = BLENDINGS[blendingIn] ?? THREE.NormalBlending;
    this.animation = new PanelAnimation(animation);
    this.maxOpacity = opacity;
    this.gazed = false; // set every frame by the gallery (GazeDetector)
    this.built = false; // true once geometry + placement are ready

    this.basePosition = new THREE.Vector3(); // rest position (local to parent)
    this.direction = new THREE.Vector3(0, 0, 1); // "toward the viewer" (unit)

    const material = new THREE.MeshBasicMaterial({
      map: media.texture,
      side: THREE.DoubleSide,
      transparent: true, // needed for opacity < 1 and PNG transparency
      // 0 = invisible, 1 = opaque. Gaze mode: starts hidden.
      opacity: this.animation.hiddenByDefault ? 0 : opacity,
      // Soft edges: left/right (feather) and top/bottom (featherY).
      alphaMap: feather > 0 || featherY > 0 ? MediaPanel.featherTexture(feather, featherY) : null,
      // false = overlapping panels blend together instead of hiding each other.
      depthWrite: false,
      blending: this.blending, // switched to blendingIn once the panel is in (see update)
    });

    // Empty geometry until the subclass sets one (see setGeometry()).
    this.mesh = new THREE.Mesh(new THREE.BufferGeometry(), material);
    this.mesh.visible = !this.animation.hiddenByDefault;

    // Fading copies left behind when the panel moves (see PanelTrail.js).
    this.trail = new PanelTrail(this.mesh, trail);
  }

  /** The panel mesh + its trail ghosts, to add to the scene. */
  get meshes() {
    return [this.mesh, ...this.trail.ghosts];
  }

  /** Replace the panel geometry (also used by the trail ghosts). */
  setGeometry(geometry) {
    this.mesh.geometry.dispose();
    this.mesh.geometry = geometry;
    this.trail.setShape(geometry);
  }

  /** Called every frame: move toward the viewer, fade in / out, blending, trail, video. */
  update(delta) {
    if (!this.built) return; // wait until the media is loaded and placed

    const progress = this.animation.update(delta, this.gazed);
    this.mesh.position
      .copy(this.basePosition)
      .addScaledVector(this.direction, progress * this.animation.distance);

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
   * World-space center of the panel (at rest) and its normal pointing AWAY
   * from the viewer (GazeDetector uses it to ignore panels behind you).
   */
  getWorldCenter(targetCenter, targetNormal) {
    const parent = this.mesh.parent;
    targetCenter.copy(this.basePosition);
    parent.localToWorld(targetCenter);
    targetNormal.copy(this.direction).negate().transformDirection(parent.matrixWorld);
  }

  /**
   * Gradient used as alphaMap: transparent on all 4 edges, opaque in the middle.
   * featherX / featherY = size of each fade, as a fraction of the panel (0 → 0.5).
   *   alpha (each axis):  0 ──/‾‾‾‾‾‾‾‾\── 0
   * Textures are cached: panels with the same values share one.
   */
  static featherTexture(featherX, featherY = featherX) {
    const key = `${featherX}|${featherY}`;
    MediaPanel.featherCache ??= new Map();
    if (MediaPanel.featherCache.has(key)) return MediaPanel.featherCache.get(key);

    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    const fade = (feather, x0, y0, x1, y1) => {
      const f = Math.min(Math.max(feather, 0.001), 0.5);
      const gradient = ctx.createLinearGradient(x0, y0, x1, y1);
      gradient.addColorStop(0, '#000'); // black = transparent
      gradient.addColorStop(f, '#fff'); // white = opaque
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
    MediaPanel.featherCache.set(key, texture);
    return texture;
  }
}
