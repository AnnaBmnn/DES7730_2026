import SceneManager from './SceneManager.js';
import GazeGallery from './GazeGallery.js';
import PointerInput from './PointerInput.js';
import { PANEL_SOURCES } from './assets.js';
// Previous layout (images on a cylinder): MediaCylinder.js + Shape.js
// import Sphere from './Sphere.js';

/**
 * App — base class shared by the mobile (AR) and desktop (3D) versions.
 * Holds the DOM elements, the SceneManager and the scene content.
 */
export default class App {
  constructor(canvasId) {
    this.canvas = document.getElementById(canvasId);
    this.loadingEl = document.getElementById('loading');
    this.hintEl = document.getElementById('hint');

    this.sceneManager = new SceneManager();
    this.clock = new THREE.Clock();

    // Seconds between two images appearing where you look (ARApp overrides it).
    this.revealEvery = 0.2;
  }

  /** World tracking (SLAM) only works on phones/tablets. */
  static isMobile() {
    const ua = navigator.userAgent;
    const isIPadOS = /Macintosh/.test(ua) && navigator.maxTouchPoints > 1;
    return /Android|iPhone|iPad|iPod/i.test(ua) || isIPadOS;
  }

  /** Scene content — identical on mobile and desktop (world space, meters). */
  buildScene() {
    // Media from assets.js appear in front of where you look, facing you,
    // only while you press (mouse held on desktop, finger on the screen on mobile).
    this.input = new PointerInput(this.canvas);
    const gallery = new GazeGallery({
      sources: PANEL_SOURCES,
      input: this.input, // remove this line to draw all the time
      distance: 2.5, // meters in front of you where an image appears
      spread: 0.4,   // meters of random offset around the gaze point
      height: 1.2,   // image height, in meters
      maxWidth: 1.2, // meters: wider images/videos are scaled down (ratio kept)
      order: 'random', // 'random' | 'list' (order of assets.js)
      opacity: 0.95, // 0 = invisible, 1 = opaque
      feather: 0.2,  // 0 → 0.5: fade on the left/right edges
      featherY: 0.2, // 0 → 0.5: fade on the top/bottom edges
      blending: 'additive', // 'additive' | 'normal' — while entering / leaving
      blendingIn: 'normal', // 'additive' | 'normal' — once the image is fully in

      // Trail left behind when a panel moves. All settings: see PanelTrail.js.
      // Override per panel in assets.js, e.g. { src: '…', trail: { enabled: false } }.
      trail: {
        enabled: true,
        count: 5,       // number of ghost copies
        spacing: 0.06,  // seconds between ghosts (bigger = longer trail)
        opacity: 0.5,   // first ghost opacity, relative to the image
      },

      // Default animation for every panel. All settings: see PanelAnimation.js.
      // Override per panel in assets.js.
      animation: {
        distance: 0.8,   // meters it comes toward you
        duration: 1.5,   // seconds to appear / come closer
        durationOut: 1,  // seconds to hide / go back
        linger: [4, 8],  // seconds it stays after you stop looking at it:
                         // a number, or [min, max] = random for each image, each time
        easing: 'sine',  // linear | sine | easeInOutCubic | easeOutBack | easeOutElastic
      },
      gazeAngle: 15, // degrees: looking at a visible image keeps it longer
      revealEvery: this.revealEvery, // seconds between two new images where you look
                      // (with linger, the images left behind form a trail following your gaze)
    });
    this.sceneManager.add(gallery);
  }

  /** Each subclass implements its own start(). */
  start() {
    throw new Error('start() must be implemented by a subclass');
  }

  hideLoading() {
    this.loadingEl.classList.add('hidden');
  }

  showHint(text) {
    this.hintEl.textContent = text;
    this.hintEl.classList.remove('hidden');
  }

  showError(message) {
    this.loadingEl.classList.remove('hidden');
    this.loadingEl.querySelector('p').textContent = message;
  }
}
