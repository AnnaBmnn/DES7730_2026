/**
 * List of media shown around the cylinder — one panel per entry.
 * Videos: .mp4 .webm .mov .m4v   Images: .jpg .jpeg .png .webp .gif
 * Add or remove lines here; the panels are spread evenly around the cylinder.
 *
 * Optimized files (originals are kept in assets/originals/, not used by the app):
 *   images → JPEG 1080×1440, quality 80
 *   videos → MP4 H.264 720×1280, CRF 28, no audio, faststart
 *
 * Each entry is a path, or an object to tweak that panel's animation:
 *   { src: 'assets/img/1.jpg', animation: { distance: 1, duration: 3, easing: 'easeOutBack' } }
 *   { src: 'assets/img/2.jpg', animation: { enabled: false } }   // no animation
 * Settings not given here use the defaults from App.js → buildScene().
 */
export const PANEL_SOURCES = [
  { src: 'assets/video/sun_2.mp4', animation: { distance: 0.8, easing: 'easeOutBack' } },
  'assets/img/1.jpg',
  'assets/video/1.mp4',
  'assets/img/2.jpg',
  'assets/video/2.mp4',
  'assets/img/3.jpg',
  'assets/video/3.mp4',
  'assets/img/4.jpg',
  'assets/video/sun.mp4',
  'assets/img/5.jpg',
  'assets/img/6.jpg',
];
