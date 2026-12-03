/**
 * CurvedPanel — one media (video or image) bent onto a cylinder surface.
 * Its size and position are decided by MediaCylinder (see build()),
 * once every media's proportions are known.
 */
import PanelAnimation from './PanelAnimation.js';

export default class CurvedPanel {
  constructor({ media, radius, opacity = 0.95, feather = 0, animation = {} }) {
    this.media = media;
    this.radius = radius;
    this.animation = new PanelAnimation(animation);
    this.normal = new THREE.Vector3(0, 0, 1); // direction the panel faces
    this.built = false;

    const material = new THREE.MeshBasicMaterial({
      map: media.texture,
      side: THREE.DoubleSide, // visible from inside the cylinder too
      transparent: true,      // needed for opacity < 1 and PNG transparency
      opacity,                // 0 = invisible, 1 = opaque
      alphaMap: feather > 0 ? CurvedPanel.featherTexture(feather) : null, // soft edges
      // false = overlapping panels blend together instead of hiding each other.
      depthWrite: false,
      blending: THREE.SubtractiveBlending
    });

    // Empty geometry until MediaCylinder calls build().
    this.mesh = new THREE.Mesh(new THREE.BufferGeometry(), material);
  }

  /**
   * Create the curved geometry. width / height must match the media ratio
   * (MediaCylinder takes care of it), so the media is never cropped or squashed.
   * angle = where the middle of the panel sits around the cylinder (radians).
   */
  build({ width, height, angle }) {
    // Many width segments so the curve is smooth.
    const geometry = new THREE.PlaneGeometry(width, height, 64, 1);
    CurvedPanel.bend(geometry, this.radius);

    this.mesh.geometry.dispose();
    this.mesh.geometry = geometry;
    this.mesh.rotation.y = angle;

    // Normal of the panel's middle = from the cylinder axis outward.
    this.normal.set(Math.sin(angle), 0, Math.cos(angle));
    this.built = true;
  }

  /** Called every frame: slide the panel along its normal. */
  update(delta) {
    if (!this.built) return; // wait until the media is loaded and placed
    const offset = this.animation.update(delta);
    this.mesh.position.copy(this.normal).multiplyScalar(offset);
  }

  /**
   * Horizontal gradient used as alphaMap: transparent on the left and right
   * edges, opaque in the middle. feather = width of each fade (0 → 0.5).
   *   alpha:  0 ──/‾‾‾‾‾‾‾‾\── 0
   * Textures are cached: panels with the same feather share one.
   */
  static featherTexture(feather) {
    CurvedPanel.featherCache ??= new Map();
    if (CurvedPanel.featherCache.has(feather)) return CurvedPanel.featherCache.get(feather);

    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 1;
    const ctx = canvas.getContext('2d');

    const f = Math.min(Math.max(feather, 0.001), 0.5);
    const gradient = ctx.createLinearGradient(0, 0, canvas.width, 0);
    gradient.addColorStop(0, '#000');     // black = transparent
    gradient.addColorStop(f, '#fff');     // white = opaque
    gradient.addColorStop(1 - f, '#fff');
    gradient.addColorStop(1, '#000');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const texture = new THREE.CanvasTexture(canvas);
    CurvedPanel.featherCache.set(feather, texture);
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
