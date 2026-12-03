import App from './App.js';

/**
 * ARApp — mobile version.
 * Starts the 8th Wall engine (world tracking) and renders the scene in AR.
 */
export default class ARApp extends App {
  /** Waits for the 8th Wall engine (XR8) to be loaded, then starts. */
  start() {
    if (window.XR8) {
      this.run();
    } else {
      window.addEventListener('xrloaded', () => this.run(), { once: true });
    }
  }

  /**
   * Match the canvas drawing buffer to the window size.
   * Without this the canvas stays at its default 300×150 px.
   * CSS pixels only: 8th Wall handles devicePixelRatio itself.
   */
  resizeCanvas() {
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
  }

  async run() {
    this.resizeCanvas();
    window.addEventListener('resize', () => this.resizeCanvas());

    // XR8.XrController only exists once the 'slam' chunk is loaded.
    await XR8.loadChunk('slam');

    XR8.addCameraPipelineModules([
      XR8.GlTextureRenderer.pipelineModule(), // draws the camera feed
      XR8.Threejs.pipelineModule(),           // creates the Three.js scene
      XR8.XrController.pipelineModule(),      // world tracking (SLAM)
      this.createPipelineModule(),            // our own module
    ]);

    XR8.run({ canvas: this.canvas });
  }

  /** Custom 8th Wall pipeline module: hooks into the engine lifecycle. */
  createPipelineModule() {
    return {
      name: 'ar-app',
      onStart: () => this.onStart(),
      onUpdate: () => this.onUpdate(),
      onException: (error) => this.onError(error),
    };
  }

  onStart() {
    const { scene, camera, renderer } = XR8.Threejs.xrScene();
    this.sceneManager.init({ scene, camera, renderer });
    this.buildScene();

    // Sync the 8th Wall camera with our Three.js camera start position.
    XR8.XrController.updateCameraProjectionMatrix({
      origin: camera.position,
      facing: camera.quaternion,
    });

    this.canvas.addEventListener('touchstart', (e) => this.onTouch(e), true);

    this.hideLoading();
    this.showHint("Touchez l'écran pour recentrer la scène");
  }

  onUpdate() {
    this.sceneManager.update(this.clock.getDelta());
  }

  /** Tap with one finger to recenter the scene in front of the camera. */
  onTouch(event) {
    if (event.touches.length === 1) {
      XR8.XrController.recenter();
    }
  }

  onError(error) {
    console.error('[8th Wall]', error);
    this.showError(
      "Impossible de démarrer la réalité augmentée. Vérifiez l'accès à la caméra (HTTPS requis)."
    );
  }
}
