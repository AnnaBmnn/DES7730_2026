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
    video.preload = 'auto'; // load now so it starts instantly when revealed
    // No autoplay: CurvedPanel calls play() / pause() when the panel shows / hides.
    return video;
  }

  /** Start the video (no-op for images or if already playing). */
  play() {
    if (!this.video || this.playing) return;
    this.playing = true;
    this.video.play().catch(() => {
      // Phones can block play() until the user taps the page.
      if (this.playing) MediaTexture.retryOnTap(this);
    });
  }

  /** Pause the video (no-op for images or if already paused). */
  pause() {
    if (!this.video || !this.playing) return;
    this.playing = false;
    this.video.pause();
  }

  /**
   * Autoplay blocked: on the first tap anywhere, start every video that
   * should be playing. One shared listener for all videos.
   */
  static retryOnTap(media) {
    MediaTexture.waiting ??= new Set();
    MediaTexture.waiting.add(media);
    if (MediaTexture.unlock) return; // listener already installed

    console.info('[MediaTexture] autoplay blocked — waiting for a tap');
    MediaTexture.unlock = () => {
      MediaTexture.waiting.forEach((m) => {
        if (m.playing) m.video.play().catch((err) => console.warn('[MediaTexture]', err));
      });
      MediaTexture.waiting.clear();
      // touchend/click count as a "user gesture" for iOS; touchstart doesn't always.
      document.removeEventListener('touchend', MediaTexture.unlock);
      document.removeEventListener('click', MediaTexture.unlock);
      MediaTexture.unlock = null;
    };
    document.addEventListener('touchend', MediaTexture.unlock);
    document.addEventListener('click', MediaTexture.unlock);
  }
}
