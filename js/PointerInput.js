/**
 * PointerInput — is the user pressing? (mouse button held on desktop,
 * finger on the screen on mobile). Uses Pointer Events, which cover both.
 *
 *   const input = new PointerInput(canvas);
 *   if (input.pressed) { … }
 */
export default class PointerInput {
  constructor(element = window) {
    this.pointers = new Set(); // ids of the pointers currently down

    element.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return; // left button only
      this.pointers.add(e.pointerId);
    });

    // Release can happen outside the element: listen on the window.
    const release = (e) => this.pointers.delete(e.pointerId);
    window.addEventListener('pointerup', release);
    window.addEventListener('pointercancel', release);
    window.addEventListener('blur', () => this.pointers.clear());
  }

  /** True while at least one mouse button / finger is down. */
  get pressed() {
    return this.pointers.size > 0;
  }
}
