import MediaPanel from './MediaPanel.js';

/**
 * CurvedPanel — a media panel bent onto a cylinder surface (used by MediaCylinder).
 * Its size and position are decided by MediaCylinder (see build()),
 * once every media's proportions are known.
 */
export default class CurvedPanel extends MediaPanel {
  constructor({ radius, ...options }) {
    super(options);
    this.radius = radius;
    this.normal = new THREE.Vector3(0, 0, 1); // outward normal of the panel's middle
  }

  /**
   * Create the curved geometry. width / height must match the media ratio.
   * angle = where the middle of the panel sits around the cylinder (radians).
   * y = vertical center of the panel (its grid row), relative to the cylinder center.
   */
  build({ width, height, angle, y = 0 }) {
    // Many width segments so the curve is smooth.
    const geometry = new THREE.PlaneGeometry(width, height, 64, 1);
    CurvedPanel.bend(geometry, this.radius);
    this.setGeometry(geometry);

    this.mesh.rotation.y = angle;
    this.normal.set(Math.sin(angle), 0, Math.cos(angle));

    // Viewer is inside the cylinder: "toward the viewer" = inward.
    this.basePosition.set(0, y, 0);
    this.direction.copy(this.normal).negate();
    this.mesh.position.copy(this.basePosition);
    this.built = true;
  }

  /** Center on the cylinder surface (not on its axis) + outward normal. */
  getWorldCenter(targetCenter, targetNormal) {
    const parent = this.mesh.parent;
    targetCenter.copy(this.normal).multiplyScalar(this.radius);
    targetCenter.y = this.basePosition.y;
    parent.localToWorld(targetCenter);
    targetNormal.copy(this.normal).transformDirection(parent.matrixWorld);
  }

  /**
   * Wrap a flat plane around a cylinder of the given radius.
   * Each vertex keeps its distance along the plane (arc length = x):
   *   angle θ = x / radius,  x' = radius · sin θ,  z' = radius · cos θ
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
