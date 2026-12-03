import MediaPanel from './MediaPanel.js';

/**
 * FlatPanel — a flat media panel placed anywhere, facing the viewer.
 * Used by GazeGallery: each time it appears, it is moved in front of
 * where the viewer looks (see place()).
 */
export default class FlatPanel extends MediaPanel {
  constructor({ height = 1.2, maxWidth = Infinity, ...options }) {
    super(options);
    this.ready = false; // true once the media size is known and the geometry built

    // Build the plane once, with the media's real ratio (width capped at maxWidth).
    this.media.ready
      .then((aspect) => {
        const width = Math.min(aspect * height, maxWidth);
        this.width = width;
        this.height = width / aspect;
        this.setGeometry(new THREE.PlaneGeometry(this.width, this.height));
        this.ready = true;
      })
      .catch((err) => console.error(err));
  }

  /**
   * Put the panel at `position`, facing `viewer` (both THREE.Vector3, world space;
   * the gallery group sits at the origin so world = local).
   * The panel then comes toward the viewer along that line.
   */
  place(position, viewer) {
    this.basePosition.copy(position);
    this.direction.subVectors(viewer, position).normalize();

    this.mesh.position.copy(position);
    this.mesh.lookAt(viewer); // a plane's front (+z) now faces the viewer

    this.trail.reset(); // no ghosts jumping from the previous location
    this.built = true;
  }
}
