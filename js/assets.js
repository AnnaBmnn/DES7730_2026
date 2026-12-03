/**
 * List of media shown around the cylinder — one panel per entry.
 * Videos: .mp4 .webm .mov .m4v   Images: .jpg .jpeg .png .webp .gif
 * Add, remove or reorder lines here; panels are placed around the cylinder in this order.
 *
 * File names: YYYY-MM-DD_place_NN (date the media was taken).
 * Optimized files (originals are kept in assets/originals/, not used by the app):
 *   images → JPEG, longest side 1440 px, quality 80
 *   videos → MP4 H.264, max 720×1280, CRF 28, HDR converted to SDR, no audio, faststart
 *
 * Each entry is a path, or an object to tweak that panel's animation:
 *   { src: 'assets/img/2019-03-02.jpg', animation: { distance: 1, duration: 3, easing: 'easeOutBack' } }
 *   { src: 'assets/img/2019-03-30.jpg', animation: { enabled: false } }   // no animation
 * Settings not given here use the defaults from App.js → buildScene().
 */
export const PANEL_SOURCES = [
  // 2018 – 2022
  'assets/video/2018-10-23.mp4',
  'assets/img/2019-03-02.jpg',
  'assets/img/2019-03-30.jpg',
  'assets/img/2019-04-18.jpg',
  'assets/video/2019-12-10.mp4',
  'assets/img/2020-06-28.jpg',
  'assets/img/2020-09-04.jpg',
  'assets/img/2022-02-05.jpg',
  'assets/video/2022-09-18.mp4',

  // 2025 — Gaspésie / Côte-Nord
  'assets/video/2025-05-29_ste-flavie_01.mp4',
  'assets/video/2025-05-29_ste-flavie_02.mp4',
  'assets/video/2025-05-30_cap-au-renard.mp4',
  'assets/img/2025-05-30_ste-anne-des-monts.jpg',
  'assets/video/2025-06-01_rimouski-neigette_01.mp4',
  'assets/video/2025-06-01_rimouski-neigette_02.mp4', // landscape
  'assets/img/2025-06-01_rimouski-neigette.jpg',
  'assets/img/2025-08-08_baie-saint-paul-les-escoumins.jpg',
  'assets/video/2025-08-08_quebec-boischatel.mp4',
  'assets/video/2025-08-09_tadoussac-les-escoumins.mp4',
  'assets/img/2025-08-09_tadoussac-les-escoumins_01.jpg',
  'assets/img/2025-08-09_tadoussac-les-escoumins_02.jpg',
  'assets/video/2025-08-10_tadoussac-st-simeon_01.mp4',
  'assets/video/2025-08-10_tadoussac-st-simeon_02.mp4',
  'assets/video/2025-08-10_tadoussac-st-simeon_03.mp4',
  'assets/video/2025-08-10_tadoussac-st-simeon_04.mp4',
  'assets/video/2025-08-10_tadoussac-st-simeon_05.mp4',
  'assets/video/2025-08-10_tadoussac-st-simeon_06.mp4',

  // 2025 — Sicily
  'assets/video/2025-08-22_catane.mp4',
  'assets/video/2025-08-23_noto.mp4',
  'assets/img/2025-08-29_01.jpg', // landscape
  'assets/img/2025-08-29_02.jpg', // square
  'assets/video/2025-09-01_etna.mp4',

  // 2025 – December
  'assets/img/2025-12-26.jpg',
  'assets/video/2025-12-26.mp4',

  // Undated
  'assets/img/dunes_01.jpg',
  'assets/video/mountains_01.mp4',
  'assets/img/dunes_02.jpg',
  'assets/img/waterfall_01.jpg',
  'assets/video/stream_01.mp4',
  'assets/img/dunes_03.jpg',
  'assets/img/village_01.jpg',
  'assets/img/lagoon_01.jpg',
  'assets/video/volcano_01.mp4',
  'assets/img/dunes_04.jpg',
  'assets/img/dunes_05.jpg',
  'assets/video/sun_01.mp4',
  { src: 'assets/video/sun_02.mp4', animation: { distance: 0.8, easing: 'easeOutBack' } },

  // Animals
  'assets/img/buffalo_01.jpg',
  'assets/img/wild-boars_01.jpg',
  'assets/img/mountain-meadow_01.jpg',
  'assets/img/cows_01.jpg',
  'assets/img/chipmunk_01.jpg',
  'assets/img/geese_01.jpg',
  'assets/img/whales_01.jpg', // square
  'assets/img/cows_02.jpg',
  'assets/img/deer_01.jpg',
  'assets/img/parakeets_01.jpg',
  'assets/img/monkeys_01.jpg',
  'assets/img/koi_01.jpg',
  'assets/img/squirrel_01.jpg',
  'assets/img/shorebirds_01.jpg',
  'assets/img/raccoons_01.jpg',
];
