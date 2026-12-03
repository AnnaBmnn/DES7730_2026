/**
 * KeyboardControls — move a camera with the arrow keys.
 *   ↑ / ↓ : move forward / backward (stays at the same height)
 *   ← / → : turn left / right
 */
export default class KeyboardControls {
  constructor(camera, { moveSpeed = 2, turnSpeed = 1.5 } = {}) {
    this.camera = camera;
    this.moveSpeed = moveSpeed; // meters per second
    this.turnSpeed = turnSpeed; // radians per second
    this.pressed = new Set();

    this.direction = new THREE.Vector3();

    window.addEventListener('keydown', (e) => this.onKeyDown(e));
    window.addEventListener('keyup', (e) => this.pressed.delete(e.key));
    window.addEventListener('blur', () => this.pressed.clear());
  }

  onKeyDown(event) {
    if (event.key.startsWith('Arrow')) {
      event.preventDefault(); // don't scroll the page
      this.pressed.add(event.key);
    }
  }

  update(delta) {
    if (this.pressed.has('ArrowLeft')) this.camera.rotation.y += this.turnSpeed * delta;
    if (this.pressed.has('ArrowRight')) this.camera.rotation.y -= this.turnSpeed * delta;

    let move = 0;
    if (this.pressed.has('ArrowUp')) move += 1;
    if (this.pressed.has('ArrowDown')) move -= 1;

    if (move !== 0) {
      // Forward direction on the floor plane (ignore looking up/down).
      this.camera.getWorldDirection(this.direction);
      this.direction.y = 0;
      this.direction.normalize();
      this.camera.position.addScaledVector(this.direction, move * this.moveSpeed * delta);
    }
  }
}
