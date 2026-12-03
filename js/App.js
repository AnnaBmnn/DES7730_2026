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
      opacity: 0.7, // video transparency (0 = invisible, 1 = opaque)
      overlap: 0.3, // 30 % of each panel is covered by the next one (bigger panels)
      feather: 0.0, // 20 % of each side fades out → overlapping panels blend

      // Default animation for every panel: comes closer along its normal and back.
      // All settings: see PanelAnimation.js. Override per panel in assets.js.
      animation: {
        distance: 10,   // meters toward the viewer
        duration: 25,     // seconds to go out (and to come back)
        hold: 0.5,       // seconds paused at each end
        easing: 'sine',  // linear | sine | easeInOutCubic | easeOutBack | easeOutElastic
        loop: true,
      },
      stagger: 0.3, // each panel starts 0.3 s after the previous one (wave)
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
