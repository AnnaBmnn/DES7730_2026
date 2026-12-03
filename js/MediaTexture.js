const VIDEO_EXTENSIONS = /\.(mp4|webm|mov|m4v)$/i;

/**
 * MediaTexture — turns an asset path (video or image) into a Three.js texture.
 * `ready` is a Promise resolving to the media aspect ratio (width / height)
 * once its size is known.
 */
export default class MediaTexture {
  constructor(src) {
    this.src = src;
    this.isVideo = VIDEO_EXTENSIONS.test(src);
    this.ready = this.isVideo ? this.loadVideo() : this.loadImage();
  }

  loadImage() {
    return new Promise((resolve, reject) => {
      this.texture = new THREE.TextureLoader().load(
        this.src,
        (texture) => resolve(texture.image.width / texture.image.height),
        undefined,
        () => reject(new Error(`[MediaTexture] cannot load image ${this.src}`))
      );
    });
  }

  loadVideo() {
    this.video = MediaTexture.createVideo(this.src);

    this.texture = new THREE.VideoTexture(this.video);
    this.texture.minFilter = THREE.LinearFilter;
    this.texture.magFilter = THREE.LinearFilter;

    return new Promise((resolve, reject) => {
      this.video.addEventListener(
        'loadedmetadata',
        () => resolve(this.video.videoWidth / this.video.videoHeight),
        { once: true }
      );
      this.video.addEventListener(
        'error',
        () => reject(new Error(`[MediaTexture] cannot load video ${this.src}`)),
        { once: true }
      );
    });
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

    video.play().catch(() => MediaTexture.playOnFirstTap(video));
    return video;
  }

  /**
   * Phones can block autoplay until the user interacts with the page.
   * Retry play() on the first tap anywhere on the screen.
   */
  static playOnFirstTap(video) {
    console.info('[MediaTexture] autoplay blocked — waiting for a tap');

    const tryPlay = () => {
      video.play()
        .then(() => {
          document.removeEventListener('touchend', tryPlay);
          document.removeEventListener('click', tryPlay);
        })
        .catch((err) => console.warn('[MediaTexture] play failed:', err));
    };

    // touchend/click count as a "user gesture" for iOS; touchstart doesn't always.
    document.addEventListener('touchend', tryPlay);
    document.addEventListener('click', tryPlay);
  }
}
