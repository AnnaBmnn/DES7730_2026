import MediaTexture from './MediaTexture.js';
import CurvedPanel from './CurvedPanel.js';

/**
 * MediaCylinder — several media panels spread evenly around a cylinder.
 * Each source (video or image) gets an equal slice of the circumference.
 */
export default class MediaCylinder {
  constructor({
    sources = [],
    radius = 0.4,
    height = 1.6,
    position = { x: 0, y: 0, z: 0 },
    gap = 0.02, // space between panels, in meters
  } = {}) {
    this.group = new THREE.Group();
    this.group.position.set(position.x, position.y, position.z);

    const slice = (Math.PI * 2) / Math.max(sources.length, 1); // angle per panel
    const maxWidth = slice * radius - gap; // arc length available per panel

    this.panels = sources.map((src, i) => new CurvedPanel({
      media: new MediaTexture(src),
      radius,
      height,
      angle: i * slice, // panel 0 faces the viewer, the others go around
      maxWidth,
    }));

    this.panels.forEach((panel) => this.group.add(panel.mesh));
  }

  /** Add all panels to a Three.js scene (or any Object3D). */
  addTo(parent) {
    parent.add(this.group);
  }

  /** Called every frame (video textures update themselves). */
  update() {}
}
