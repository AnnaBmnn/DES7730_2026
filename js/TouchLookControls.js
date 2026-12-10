/**
 * TouchLookControls — look around by sliding a finger on the screen.
 * Used by the desktop version when it runs on a phone (camera refused):
 * no arrow keys there, so the finger turns the view instead.
 *   slide left / right : turn
 *   slide up / down    : look down / up
 * (Like moving a 360° photo: the scene follows the finger.)
 */
export default class TouchLookControls {
  constructor(camera, element, { speed = 0.005, maxPitch = 1.2 } = {}) {
    this.camera = camera;
    this.speed = speed;       // radians per pixel of finger movement
    this.maxPitch = maxPitch; // radians, limit when looking up/down
    this.pointerId = null;    // the finger that controls the view
    this.lastX = 0;
    this.lastY = 0;

    element.addEventListener('pointerdown', (e) => {
      if (this.pointerId !== null) return; // first finger only
      this.pointerId = e.pointerId;
      this.lastX = e.clientX;
      this.lastY = e.clientY;
    });

    element.addEventListener('pointermove', (e) => {
      if (e.pointerId !== this.pointerId) return;
      const dx = e.clientX - this.lastX;
      const dy = e.clientY - this.lastY;
      this.lastX = e.clientX;
      this.lastY = e.clientY;

      this.camera.rotation.y += dx * this.speed;
      const pitch = this.camera.rotation.x + dy * this.speed;
      this.camera.rotation.x = Math.max(-this.maxPitch, Math.min(this.maxPitch, pitch));
    });

    const release = (e) => {
      if (e.pointerId === this.pointerId) this.pointerId = null;
    };
    window.addEventListener('pointerup', release);
    window.addEventListener('pointercancel', release);
  }
}
