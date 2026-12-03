import App from './App.js';
import KeyboardControls from './KeyboardControls.js';

/**
 * DesktopApp — desktop version.
 * No 8th Wall: a plain Three.js 3D space (floor grid) that you can
 * explore with the arrow keys. Same scene content as the AR version.
 */
export default class DesktopApp extends App {
  start() {
    const renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x1d2230);

    const camera = new THREE.PerspectiveCamera(60, 1, 0.01, 100);

    this.renderer = renderer;
    this.camera = camera;

    this.sceneManager.init({ scene, camera, renderer });
    this.addEnvironment(scene);
    this.buildScene();

    // Look slightly down so the object (on the floor area) is in view.
    camera.rotation.order = 'YXZ';
    camera.rotation.x = -0.3;

    this.controls = new KeyboardControls(camera);

    this.resize();
    window.addEventListener('resize', () => this.resize());

    this.hideLoading();
    this.showHint('Clic maintenu : dessiner · ← → tourner · Maj + ↑ ↓ regarder en haut / en bas · ↑ ↓ avancer');

    renderer.setAnimationLoop(() => this.loop());
  }

  /** Floor grid + axes so the 3D space is visible. */
  addEnvironment(scene) {
    const grid = new THREE.GridHelper(20, 20, 0x8899bb, 0x3a4256);
    scene.add(grid);

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(20, 20),
      new THREE.MeshStandardMaterial({ color: 0x262c3b })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.001; // just under the grid
    floor.receiveShadow = true;
    scene.add(floor);

    scene.add(new THREE.AxesHelper(1));
  }

  resize() {
    const width = window.innerWidth;
    const height = window.innerHeight;
    this.renderer.setSize(width, height, false); // CSS already sizes the canvas
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  }

  loop() {
    const delta = this.clock.getDelta();
    this.controls.update(delta);
    this.sceneManager.update(delta);
    this.renderer.render(this.sceneManager.scene, this.camera);
  }
}
