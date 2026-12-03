/**
 * VideoPlane — a plane textured with a video from the assets folder.
 * Encapsulates the <video> element, the VideoTexture, the geometry and the mesh.
 */
export default class VideoPlane {
  constructor({
    src = 'assets/video/sun_2.mp4',
    height = 1.6,
    aspect = 1080 / 1920, // video width / height (portrait)
    position = { x: 0, y: 0.5, z: -2 },
  } = {}) {
    this.height = height;
    this.width = height * aspect; // keep the video proportions

    this.video = VideoPlane.createVideo(src);

    const texture = new THREE.VideoTexture(this.video);
    texture.minFilter = THREE.LinearFilter;
    texture.magFilter = THREE.LinearFilter;

    // Many width segments: needed later (step 3) to bend the plane smoothly.
    const geometry = new THREE.PlaneGeometry(this.width, this.height, 64, 1);
    const material = new THREE.MeshBasicMaterial({
      map: texture,
      side: THREE.DoubleSide, // visible from both sides
      transparent: true,
      opacity: 0.7
    });

    this.mesh = new THREE.Mesh(geometry, material);
    this.mesh.position.set(position.x, position.y, position.z);
  }

  /** Hidden <video> element used as the texture source. */
  static createVideo(src) {
    const video = document.createElement('video');
    video.src = src;
    video.loop = true;
    video.muted = true;       // required for autoplay
    video.playsInline = true; // required on iOS (no fullscreen)
    // iOS reads the attributes, not only the properties.
    video.setAttribute('muted', '');
    video.setAttribute('playsinline', '');
    video.setAttribute('webkit-playsinline', '');
    video.preload = 'auto';

    video.play().catch(() => VideoPlane.playOnFirstTap(video));
    return video;
  }

  /**
   * Phones can block autoplay until the user interacts with the page.
   * Retry play() on the first tap anywhere on the screen.
   */
  static playOnFirstTap(video) {
    console.info('[VideoPlane] autoplay blocked — waiting for a tap');

    const tryPlay = () => {
      video.play()
        .then(() => {
          document.removeEventListener('touchend', tryPlay);
          document.removeEventListener('click', tryPlay);
        })
        .catch((err) => console.warn('[VideoPlane] play failed:', err));
    };

    // touchend/click count as a "user gesture" for iOS; touchstart doesn't always.
    document.addEventListener('touchend', tryPlay);
    document.addEventListener('click', tryPlay);
  }

  /**
   * Deform the flat plane so it wraps around a cylinder of the given radius.
   * Each vertex keeps its distance along the plane (arc length = x),
   * so the video is not stretched:
   *   angle θ = x / radius
   *   x' = radius · sin θ
   *   z' = radius · cos θ   (the middle of the video faces +z, toward the viewer)
   * The plane must be placed at the cylinder's center afterwards.
   */
  bendAround(radius) {
    const positions = this.mesh.geometry.attributes.position;

    for (let i = 0; i < positions.count; i++) {
      const x = positions.getX(i);
      const angle = x / radius;
      positions.setX(i, radius * Math.sin(angle));
      positions.setZ(i, radius * Math.cos(angle));
    }

    positions.needsUpdate = true;
    this.mesh.geometry.computeVertexNormals();
    this.mesh.geometry.computeBoundingSphere(); // keeps frustum culling correct

    this.wrapAngle = THREE.MathUtils.radToDeg(this.width / radius); // ≈ coverage in degrees
  }

  /** Add the plane to a Three.js scene (or any Object3D). */
  addTo(parent) {
    parent.add(this.mesh);
  }

  /** Called every frame (VideoTexture updates itself). */
  update() {}
}
