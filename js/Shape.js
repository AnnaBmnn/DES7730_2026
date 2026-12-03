/**
 * Shape — a cylinder placed in the AR scene.
 * Encapsulates its geometry, material, mesh and animation.
 * Sizes are in meters (1 unit = 1 m in 8th Wall).
 */
export default class Shape {
  constructor({
    radiusTop = 3,
    radiusBottom = 3,
    height = 4,
    color = 0x4f8cff,
    opacity = 0.0, // 0 = invisible, 1 = opaque
    // y = center of the cylinder. height / 2 → its bottom rests on the floor (y = 0),
    // so the bottom row of images is fully above ground.
    position = { x: 0, y: height / 2, z: 0 },
  } = {}) {
    this.radius = Math.max(radiusTop, radiusBottom);
    this.height = height;
    this.basePosition = position;
    this.elapsed = 0;

    const geometry = new THREE.CylinderGeometry(radiusTop, radiusBottom, height, 32);
    const material = new THREE.MeshStandardMaterial({
      color,
      roughness: 0.3,
      metalness: 0.2,
      wireframe: true,
      transparent: true,
      opacity,
      depthWrite: false, // lets objects behind/inside the cylinder show through
    });

    this.mesh = new THREE.Mesh(geometry, material);
    this.mesh.position.set(position.x, position.y, position.z);
    this.mesh.castShadow = false;
  }

  /** Add the shape to a Three.js scene (or any Object3D, e.g. the camera). */
  addTo(parent) {
    parent.add(this.mesh);
  }

  /** Called every frame: gentle floating + rotation. */
  update(delta) {
    this.elapsed += delta;
    this.mesh.position.y = this.basePosition.y + Math.sin(this.elapsed * 2) * 0.1;
    this.mesh.rotation.y += delta * 0.5;
  }
}
