/**
 * CurvedPanel — one media (video or image) bent onto a cylinder surface.
 * The panel is built once the media size is known, to keep its proportions.
 */
export default class CurvedPanel {
  constructor({ media, radius, height, angle = 0, maxWidth = Infinity }) {
    this.media = media;
    this.radius = radius;
    this.height = height;
    this.maxWidth = maxWidth;

    const material = new THREE.MeshBasicMaterial({
      map: media.texture,
      side: THREE.DoubleSide,     // visible from inside the cylinder too
      transparent: !media.isVideo, // keep PNG transparency
    });

    // Empty geometry until the media is loaded (see build()).
    this.mesh = new THREE.Mesh(new THREE.BufferGeometry(), material);
    this.mesh.rotation.y = angle; // position of the panel around the cylinder

    media.ready
      .then((aspect) => this.build(aspect))
      .catch((err) => console.error(err));
  }

  /** Create the curved geometry with the media's real proportions. */
  build(aspect) {
    const naturalWidth = this.height * aspect;
    const width = Math.min(naturalWidth, this.maxWidth);

    // If the slice is narrower than the media: crop the sides (like CSS
    // object-fit: cover) instead of squashing the image.
    const visible = width / naturalWidth;
    this.media.texture.repeat.set(visible, 1);
    this.media.texture.offset.set((1 - visible) / 2, 0);

    // Many width segments so the curve is smooth.
    const geometry = new THREE.PlaneGeometry(width, this.height, 64, 1);
    CurvedPanel.bend(geometry, this.radius);

    this.mesh.geometry.dispose();
    this.mesh.geometry = geometry;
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
