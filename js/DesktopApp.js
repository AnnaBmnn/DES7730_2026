import App from './App.js';
import KeyboardControls from './KeyboardControls.js';
import TouchLookControls from './TouchLookControls.js';

/**
 * DesktopApp — desktop version.
 * No 8th Wall: a plain Three.js 3D space (black room, white grid) that you can
 * explore with the arrow keys. Same scene content as the AR version.
 */
export default class DesktopApp extends App {
  start() {
    const renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x000000);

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

    if (App.isMobile()) {
      // Phone without AR (camera refused): no arrow keys → slide the finger to look around.
      this.touchLook = new TouchLookControls(camera, this.canvas);
      this.showHint('Gardez le doigt sur l\'écran et glissez pour regarder autour de vous et dessiner');
    } else {
      this.showHint('Clic maintenu : dessiner · ← → tourner · Maj + ↑ ↓ regarder en haut / en bas · ↑ ↓ avancer');
    }

    renderer.setAnimationLoop(() => this.loop());
  }

  /**
   * Black space with a white grid on the floor, the ceiling and 4 walls around you.
   * size = width/depth of the room, height = wall height, step = cell size (meters).
   */
  addEnvironment(scene, { size = 20, height = 10, step = 1, color = 0xffffff } = {}) {
    const material = new THREE.LineBasicMaterial({ color });
    const half = size / 2;

    // Floor (y = 0)
    scene.add(this.createGrid(size, size, step, material, (u, v) => [u, 0, v]));

    // Ceiling (y = wall height)
    scene.add(this.createGrid(size, size, step, material, (u, v) => [u, height, v]));

    // 4 walls: u = horizontal along the wall, v = height
    scene.add(this.createGrid(size, height, step, material, (u, v) => [u, v + height / 2, -half])); // front
    scene.add(this.createGrid(size, height, step, material, (u, v) => [u, v + height / 2, half]));  // back
    scene.add(this.createGrid(size, height, step, material, (u, v) => [-half, v + height / 2, u])); // left
    scene.add(this.createGrid(size, height, step, material, (u, v) => [half, v + height / 2, u]));  // right
  }

  /**
   * Flat grid of lines, width × height, centered on (0, 0) in its own (u, v) plane.
   * toWorld(u, v) → [x, y, z] places it in the scene.
   */
  createGrid(width, height, step, material, toWorld) {
    const points = [];
    const w = width / 2;
    const h = height / 2;
    for (let u = -w; u <= w + 1e-6; u += step) points.push(...toWorld(u, -h), ...toWorld(u, h));
    for (let v = -h; v <= h + 1e-6; v += step) points.push(...toWorld(-w, v), ...toWorld(w, v));

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
    return new THREE.LineSegments(geometry, material);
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
