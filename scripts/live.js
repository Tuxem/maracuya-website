import { youtubeEmbedUrl, renderSetlist } from './lib.js';
import { VIDEOS, SETLIST } from './content.js';
import { pauseBackground } from './hero-video.js';
import { track } from './track.js';

const PAUSE_COMMAND = '{"event":"command","func":"pauseVideo","args":""}';
const YOUTUBE_ORIGIN = 'https://www.youtube-nocookie.com';

/** Pauses every YouTube player of the section except the one in `keep`. */
function pauseOthers(keep) {
  keep.closest('section')?.querySelectorAll('[data-video]').forEach((box) => {
    if (box !== keep) box.querySelector('iframe')?.contentWindow?.postMessage(PAUSE_COMMAND, YOUTUBE_ORIGIN);
  });
}

/** Replaces a video thumbnail with its YouTube iframe (or reloads it at `start`), pausing the other players and the background. */
function play(box, key, start = 0) {
  const { id, title } = VIDEOS[key];
  const src = youtubeEmbedUrl(id, start);
  const existing = box.querySelector('iframe');
  if (existing) {
    existing.src = src;
  } else {
    const frame = document.createElement('iframe');
    frame.src = src;
    frame.title = title;
    frame.allow = 'autoplay; encrypted-media; picture-in-picture';
    frame.allowFullscreen = true;
    box.replaceChildren(frame);
    frame.focus();
  }
  pauseOthers(box);
  pauseBackground();
  track('Video play', { video: key });
}

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Renders the setlist and wires the lazy thumbnails and setlist clicks. */
export function initLive() {
  const section = document.getElementById('live');
  if (!section) return;
  const list = section.querySelector('.setlist');
  if (list) list.innerHTML = renderSetlist(SETLIST);

  const boxes = {};
  section.querySelectorAll('[data-video]').forEach((box) => {
    const key = box.dataset.video;
    boxes[key] = box;
    box.querySelector('.video-thumb')?.addEventListener('click', () => play(box, key));
  });

  list?.addEventListener('click', (e) => {
    const button = e.target.closest('button[data-start]');
    if (!button || !boxes.live) return;
    play(boxes.live, 'live', Number(button.dataset.start));
    boxes.live.scrollIntoView({ block: 'nearest', behavior: reducedMotion() ? 'auto' : 'smooth' });
  });
}
