/**
 * GazeDetector — finds which panel the viewer is looking at.
 * The gaze is the center of the screen (camera forward direction).
 * Works from inside the cylinder. A panel is "gazed" when:
 *   - it is in front of the viewer (panels behind are ignored)
 *   - the angle between the gaze and the panel center is below maxAngle
 * If several panels qualify, the closest to the gaze wins.
 */
export default class GazeDetector {
  constructor({ maxAngle = 15 } = {}) {
    this.maxAngle = THREE.MathUtils.degToRad(maxAngle);

    // Reused vectors (no allocation every frame).
    this.cameraPosition = new THREE.Vector3();
    this.cameraForward = new THREE.Vector3();
    this.center = new THREE.Vector3();
    this.normal = new THREE.Vector3();
    this.toPanel = new THREE.Vector3();
  }

  /**
   * Returns the gazed panel, or null.
   * filter (optional): only consider panels for which filter(panel) is true.
   * Assumes the camera is inside the cylinder (MediaCylinder checks it).
   */
  find(panels, camera, filter = null) {
    camera.getWorldPosition(this.cameraPosition);
    camera.getWorldDirection(this.cameraForward);

    let best = null;
    let bestAngle = this.maxAngle;

    for (const panel of panels) {
      if (!panel.built || (filter && !filter(panel))) continue;

      panel.getWorldCenter(this.center, this.normal);
      this.toPanel.subVectors(this.center, this.cameraPosition);

      // From inside we see the inner side: the panel's outward normal must
      // point away from us (ignores panels behind the viewer).
      if (this.normal.dot(this.toPanel) <= 0) continue;

      const angle = this.cameraForward.angleTo(this.toPanel);
      if (angle < bestAngle) {
        bestAngle = angle;
        best = panel;
      }
    }

    return best;
  }
}
