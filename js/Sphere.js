/**
 * Sphere — a 3D object placed in the AR scene.
 * Encapsulates its geometry, material, mesh and animation.
 */
export default class Sphere {
  constructor({ radius = 0.5, color = 0x4f8cff, position = { x: 0, y: 0.5, z: -2 } } = {}) {
    this.radius = radius;
    this.basePosition = position;
    this.elapsed = 0;

    const geometry = new THREE.SphereGeometry(radius, 48, 32);
    const material = new THREE.MeshStandardMaterial({
      color,
      roughness: 0.3,
      metalness: 0.2,
    });

    this.mesh = new THREE.Mesh(geometry, material);
    this.mesh.position.set(position.x, position.y, position.z);
    this.mesh.castShadow = true;
  }

  /** Add the sphere to a Three.js scene (or any Object3D, e.g. the camera). */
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
