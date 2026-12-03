import SceneManager from './SceneManager.js';
import Shape from './Shape.js';
import MediaCylinder from './MediaCylinder.js';
import { PANEL_SOURCES } from './assets.js';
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
  }

  /** World tracking (SLAM) only works on phones/tablets. */
  static isMobile() {
    const ua = navigator.userAgent;
    const isIPadOS = /Macintosh/.test(ua) && navigator.maxTouchPoints > 1;
    return /Android|iPhone|iPad|iPod/i.test(ua) || isIPadOS;
  }

  /** Scene content — identical on mobile and desktop (world space, meters). */
  buildScene() {
    // Size and position of the cylinder: defaults in Shape.js
    // (or override here, e.g. new Shape({ position: { x: 0, y: 1, z: -3 } })).
    const shape = new Shape({ color: 0xfffa5f });
    this.sceneManager.add(shape);

    // All media from assets.js, around the cylinder (same center as the shape).
    const position = shape.basePosition;
    const mediaCylinder = new MediaCylinder({
      sources: PANEL_SOURCES,
      // Slightly larger radius than the cylinder to avoid flickering (z-fighting).
      radius: shape.radius + 0.005,
      height: shape.height,
      position,
      opacity: 0.95, // video transparency (0 = invisible, 1 = opaque)
      rows: 3,       // grid rows: null = automatic, or a number
      maxWidth: 1.2, // meters: wider images/videos are scaled down (ratio kept)
      overlap: 0.3, // 30 % of each panel is covered by the next one (bigger panels)
      feather: 0.2,  // 0 → 0.5: fade on the left/right edges → neighbours blend
      featherY: 0.2, // 0 → 0.5: fade on the top/bottom edges → rows blend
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
        trigger: 'gaze', // 'gaze' = hidden, appears + comes closer when looked at
                         // 'loop' = always visible, goes out and back forever
        distance: 0.8,   // meters toward the viewer
        duration: 1.5,   // seconds to appear / come closer
        durationOut: 1,  // seconds to hide / go back
        linger: [4, 8],  // seconds it stays after you stop looking at it:
                         // a number, or [min, max] = random for each image, each time
        easing: 'sine',  // linear | sine | easeInOutCubic | easeOutBack | easeOutElastic
      },
      gazeAngle: 15, // degrees from the center of the view to "gaze" a panel
      stagger: 0.3,  // loop mode only: each panel starts 0.3 s after the previous one
    });
    this.sceneManager.add(mediaCylinder);
    // this.sceneManager.add(new Sphere({ radius: 0.3, color: 0xff5a5f, position }));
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
