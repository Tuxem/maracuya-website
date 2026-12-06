import { shouldPlayBackgroundVideo } from './lib.js';

const video = () => document.querySelector('.bg-video');

/** Pauses the background video (the poster stays visible). */
export function pauseBackground() {
  video()?.pause();
}

/** Loads the video source on first use, then plays; without it the poster stays and nothing is fetched. */
function startBackground(v) {
  if (!v.getAttribute('src') && v.dataset.src) {
    v.src = v.dataset.src;
    v.load();
  }
  v.play()?.catch(() => {});
}

/** Shows on the nav button the action it will perform: pause while playing, play otherwise. */
function refreshToggle(v, button) {
  const label = v.paused ? 'Relancer la vidéo de fond' : 'Mettre en pause la vidéo de fond';
  button.textContent = v.paused ? '▶︎' : '⏸︎';
  button.setAttribute('aria-label', label);
  button.title = label;
}

/** Starts the silent background once the page has loaded, per motion/data preferences, and wires the nav pause/play button. */
export function initHeroVideo() {
  const v = video();
  if (!v) return;
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const apply = () => {
    const saveData = Boolean(navigator.connection?.saveData);
    if (shouldPlayBackgroundVideo({ reducedMotion: motion.matches, saveData })) startBackground(v);
    else v.pause();
  };
  if (document.readyState === 'complete') apply();
  else window.addEventListener('load', apply, { once: true });
  motion.addEventListener?.('change', apply);

  const button = document.getElementById('bg-toggle');
  if (!button) return;
  button.addEventListener('click', () => (v.paused ? startBackground(v) : v.pause()));
  v.addEventListener('play', () => refreshToggle(v, button));
  v.addEventListener('pause', () => refreshToggle(v, button));
  refreshToggle(v, button);
}
