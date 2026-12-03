/**
 * SceneManager — builds the Three.js content (lights, objects)
 * inside the scene provided by 8th Wall.
 */
export default class SceneManager {
  constructor() {
    this.scene = null;
    this.camera = null;
    this.renderer = null;
    this.objects = [];
  }

  /** Receives the scene/camera/renderer created by XR8.Threejs. */
  init({ scene, camera, renderer }) {
    this.scene = scene;
    this.camera = camera;
    this.renderer = renderer;

    this.renderer.shadowMap.enabled = true;

    // The camera starts 1.6 m above the ground (eye level).
    this.camera.position.set(0, 1.6, 0);

    this.addLights();
  }

  addLights() {
    const ambient = new THREE.AmbientLight(0xffffff, 0.6);

    const directional = new THREE.DirectionalLight(0xffffff, 0.8);
    directional.position.set(2, 5, 3);
    directional.castShadow = true;

    this.scene.add(ambient, directional);
  }

  /**
   * Any object with addTo(parent) and update(delta) can be added.
   * By default it goes in the scene (world space); pass the camera
   * as parent to keep it fixed in front of the view.
   */
  add(object, parent = this.scene) {
    if (parent === this.camera && !this.camera.parent) {
      this.scene.add(this.camera); // camera children only render if the camera is in the scene
    }
    object.addTo(parent);
    this.objects.push(object);
  }

  update(delta) {
    // The camera is passed too, for objects that react to the viewer (gaze).
    this.objects.forEach((object) => object.update(delta, this.camera));
  }
}
