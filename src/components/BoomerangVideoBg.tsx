import { useEffect, useRef } from 'react';

/**
 * Hero background: the wave video, pinned full screen behind the page.
 *
 * The video file already plays forward and then in reverse (a "boomerang"), so it
 * simply loops natively. Earlier versions copied every frame into memory to play
 * it backwards, which can use several GB for a long 1080p clip.
 *
 * The cardstock is not here: it is a sheet that belongs to the page and scrolls
 * over this pinned video, clear at the top of the story, fading in along a
 * decay curve and solid from the orb section down (see .paper-sheet in story.css).
 *
 * VITE_HERO_VIDEO_URL can point at the file; otherwise the CDN copy is used.
 */
const VIDEO_URL =
  import.meta.env.VITE_HERO_VIDEO_URL ||
  'https://blizticvids.b-cdn.net/wakevideos/wake-hero-loop.mp4';

export default function BoomerangVideoBg() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  // The cardstock sheet that scrolls over the video does the fading (see
  // StorySections). Here we only switch the pinned layer to navy once the dark
  // section fills the screen, and pause the video when nothing can see it.
  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const dark = document.getElementById('ghost-os');
      wrap.classList.toggle('is-dark', !!dark && dark.getBoundingClientRect().top <= 0);
      // the sheet is solid from the orb section down
      const solid = document.getElementById('balance');
      const hidden = !!solid && solid.getBoundingClientRect().top < 0;
      const video = videoRef.current;
      if (video) {
        if (hidden && !video.paused) video.pause();
        else if (!hidden && video.paused) video.play().catch(() => {});
      }
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  return (
    <div ref={wrapRef} className="hero-photo">
      <div className="hero-video-frame">
        <video
          ref={videoRef}
          src={VIDEO_URL}
          autoPlay
          loop
          muted
          playsInline
          preload="auto"
          poster={`${import.meta.env.BASE_URL}media/wake-hero-poster.jpg`}
          disablePictureInPicture
          aria-hidden="true"
        />
      </div>
    </div>
  );
}
