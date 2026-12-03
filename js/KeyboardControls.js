/**
 * KeyboardControls — move a camera with the arrow keys.
 *   ↑ / ↓          : move forward / backward (stays at the same height)
 *   ← / →          : turn left / right
 *   Shift + ↑ / ↓  : look up / down
 */
export default class KeyboardControls {
  constructor(camera, { moveSpeed = 2, turnSpeed = 1.5, maxPitch = 1.2 } = {}) {
    this.camera = camera;
    this.moveSpeed = moveSpeed; // meters per second
    this.turnSpeed = turnSpeed; // radians per second
    this.maxPitch = maxPitch;   // radians, limit when looking up/down
    this.pressed = new Set();
    this.shift = false;

    this.direction = new THREE.Vector3();

    window.addEventListener('keydown', (e) => this.onKeyDown(e));
    window.addEventListener('keyup', (e) => {
      this.pressed.delete(e.key);
      this.shift = e.shiftKey;
    });
    window.addEventListener('blur', () => {
      this.pressed.clear();
      this.shift = false;
    });
  }

  onKeyDown(event) {
    this.shift = event.shiftKey;
    if (event.key.startsWith('Arrow')) {
      event.preventDefault(); // don't scroll the page
      this.pressed.add(event.key);
    }
  }

  update(delta) {
    if (this.pressed.has('ArrowLeft')) this.camera.rotation.y += this.turnSpeed * delta;
    if (this.pressed.has('ArrowRight')) this.camera.rotation.y -= this.turnSpeed * delta;

    let vertical = 0;
    if (this.pressed.has('ArrowUp')) vertical += 1;
    if (this.pressed.has('ArrowDown')) vertical -= 1;
    if (vertical === 0) return;

    if (this.shift) {
      // Look up / down (pitch), clamped so the camera never flips.
      const pitch = this.camera.rotation.x + vertical * this.turnSpeed * delta;
      this.camera.rotation.x = Math.max(-this.maxPitch, Math.min(this.maxPitch, pitch));
      return;
    }

    // Forward direction on the floor plane (ignore looking up/down).
    this.camera.getWorldDirection(this.direction);
    this.direction.y = 0;
    this.direction.normalize();
    this.camera.position.addScaledVector(this.direction, vertical * this.moveSpeed * delta);
  }
}
