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
    const position = { x: 0, y: 0.5, z: -2 };
    const shape = new Shape({ color: 0xfffa5f, position });
    this.sceneManager.add(shape);

    // All media from assets.js, spread around the cylinder (same center).
    const mediaCylinder = new MediaCylinder({
      sources: PANEL_SOURCES,
      // Slightly larger radius than the cylinder to avoid flickering (z-fighting).
      radius: shape.radius + 0.005,
      height: shape.height,
      position,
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
