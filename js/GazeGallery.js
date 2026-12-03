import MediaTexture from './MediaTexture.js';
import FlatPanel from './FlatPanel.js';
import GazeDetector from './GazeDetector.js';

/**
 * GazeGallery — media appear in front of where you look, facing you.
 *
 * While you press (`input.pressed`: mouse held / finger on the screen),
 * every `revealEvery` seconds the next hidden media is placed `distance`
 * meters in front of your gaze (with a small random offset), then:
 *   appears + comes toward you → stays (`linger`, longer while you look at it)
 *   → goes back + disappears.
 * As you look around, the images left behind form a trail following your gaze.
 */
export default class GazeGallery {
  constructor({
    sources = [],
    distance = 2.5,      // meters in front of the viewer where images appear
    spread = 0.4,        // meters of random offset around the gaze point
    height = 1.2,        // image height, in meters
    maxWidth = 1.2,      // meters: wider media are scaled down (ratio kept)
    order = 'random',    // 'random' | 'list': which media comes next
    revealEvery = 2,     // seconds between two images
    input = null,        // { pressed } (PointerInput): draw only while pressed; null = always
    gazeAngle = 15,      // degrees: looking at a visible image keeps it longer
    opacity = 0.95,
    feather = 0,
    featherY = null,
    blending = 'additive',
    blendingIn = 'normal',
    animation = {},      // see PanelAnimation.js
    trail = {},          // see PanelTrail.js
  } = {}) {
    this.distance = distance;
    this.spread = spread;
    this.order = order;
    this.revealEvery = revealEvery;
    this.revealTimer = revealEvery; // first image appears right away
    this.input = input;
    this.wasPressed = false;
    this.nextIndex = 0;
    this.gazeDetector = new GazeDetector({ maxAngle: gazeAngle });

    this.group = new THREE.Group(); // stays at the origin: local = world

    this.panels = sources.map((source) => {
      // A source is either a path string or { src, animation: {...}, trail: {...} }.
      const item = typeof source === 'string' ? { src: source } : source;
      return new FlatPanel({
        media: new MediaTexture(item.src),
        height,
        maxWidth,
        opacity,
        feather,
        featherY: featherY ?? feather,
        blending,
        blendingIn,
        animation: { ...animation, trigger: 'gaze', ...item.animation },
        trail: { ...trail, ...item.trail },
      });
    });
    this.panels.forEach((panel) => this.group.add(...panel.meshes));

    // Reused vectors (no allocation every frame).
    this.eye = new THREE.Vector3();
    this.forward = new THREE.Vector3();
    this.right = new THREE.Vector3();
    this.up = new THREE.Vector3();
    this.target = new THREE.Vector3();
  }

  /** Add all panels to a Three.js scene (or any Object3D). */
  addTo(parent) {
    parent.add(this.group);
  }

  /** Called every frame. */
  update(delta, camera) {
    if (!camera) return;

    // The image you look at stays longer (resets its linger countdown).
    const gazed = this.gazeDetector.find(this.panels, camera);

    // Draw only while pressing (mouse held / finger down). Pressing again
    // makes the first image appear immediately.
    const drawing = this.input ? this.input.pressed : true;
    if (drawing && !this.wasPressed) this.revealTimer = this.revealEvery;
    this.wasPressed = drawing;

    // While drawing, every `revealEvery` seconds: a new image in front of your gaze.
    this.revealTimer += delta;
    if (drawing && this.revealTimer >= this.revealEvery) {
      const panel = this.nextPanel();
      if (panel) {
        this.spawn(panel, camera);
        this.revealTimer = 0;
      }
      // All images busy: the next one appears as soon as one is free.
    }

    this.panels.forEach((panel) => {
      panel.gazed = panel === gazed;
      panel.update(delta);
    });
  }

  /** Next media that is loaded and fully hidden (not visible anywhere). */
  nextPanel() {
    const free = this.panels.filter((p) => p.ready && p.animation.state === 'hidden');
    if (free.length === 0) return null;

    if (this.order === 'random') {
      return free[Math.floor(Math.random() * free.length)];
    }

    // 'list': follow the order of assets.js, looping.
    for (let i = 0; i < this.panels.length; i++) {
      const panel = this.panels[(this.nextIndex + i) % this.panels.length];
      if (free.includes(panel)) {
        this.nextIndex = (this.panels.indexOf(panel) + 1) % this.panels.length;
        return panel;
      }
    }
    return null;
  }

  /** Place a panel `distance` m in front of the camera (± spread), facing it, and reveal it. */
  spawn(panel, camera) {
    camera.getWorldPosition(this.eye);
    camera.getWorldDirection(this.forward);

    // Camera's right / up axes, for the random offset in the view plane.
    this.right.setFromMatrixColumn(camera.matrixWorld, 0).normalize();
    this.up.setFromMatrixColumn(camera.matrixWorld, 1).normalize();

    const offset = () => (Math.random() * 2 - 1) * this.spread;
    this.target
      .copy(this.eye)
      .addScaledVector(this.forward, this.distance)
      .addScaledVector(this.right, offset())
      .addScaledVector(this.up, offset());

    panel.place(this.target, this.eye);
    panel.animation.reveal();
  }
}
