import App from './App.js';
import DesktopApp from './DesktopApp.js';

/**
 * ARApp — mobile version.
 * Starts the 8th Wall engine (world tracking) and renders the scene in AR.
 */
export default class ARApp extends App {
  // Images appear a little less often in AR than on desktop (0.2 s).
  revealEvery = 0.3;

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
      // Camera refused (or no camera) → status 'failed'.
      onCameraStatusChange: ({ status, reason }) => {
        if (status === 'failed') this.onError(new Error(`camera ${reason}`));
      },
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

    // Touching the screen now draws (see PointerInput / GazeGallery),
    // so it no longer recenters the scene.
    this.hideLoading();
    this.showHint("Gardez le doigt sur l'écran et regardez autour de vous pour dessiner");
  }

  onUpdate() {
    this.sceneManager.update(this.clock.getDelta());
  }

  /** AR cannot start (camera / motion sensors refused, no camera…) → desktop version. */
  onError(error) {
    console.warn('[8th Wall] AR unavailable, switching to the 3D version:', error);
    this.fallbackToDesktop();
  }

  fallbackToDesktop() {
    if (this.fellBack) return; // 8th Wall can report several errors in a row
    this.fellBack = true;

    try {
      XR8.stop();
      XR8.clearCameraPipelineModules();
    } catch (e) {
      // Engine was not running yet: nothing to stop.
    }

    // Fresh canvas: the old one keeps 8th Wall's WebGL context.
    const canvas = this.canvas.cloneNode(false);
    this.canvas.replaceWith(canvas);

    new DesktopApp(canvas.id).start();
  }
}
