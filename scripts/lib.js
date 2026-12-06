/** Converts a "mm:ss" or "hh:mm:ss" timecode to seconds. */
export function parseTimecode(tc) {
  return String(tc).split(':').reduce((acc, part) => acc * 60 + Number(part), 0);
}

/** Escapes the five HTML-significant characters so text can be injected into markup. */
export function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Builds a mailto: URL whose subject and body are CRLF-normalised and percent-encoded. */
export function buildMailto({ to, subject, body }) {
  const crlf = (t) => String(t).replace(/\r\n|\r|\n/g, '\r\n');
  return `mailto:${to}?subject=${encodeURIComponent(crlf(subject))}&body=${encodeURIComponent(crlf(body))}`;
}

/** Builds the privacy-enhanced autoplay embed URL, with the JS API on so other players can pause it. */
export function youtubeEmbedUrl(id, startSec = 0) {
  const base = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&enablejsapi=1`;
  return startSec > 0 ? `${base}&start=${Math.floor(startSec)}` : base;
}

/** Tells whether the background video may play: never with reduced motion or data saving. */
export function shouldPlayBackgroundVideo({ reducedMotion, saveData }) {
  return !reducedMotion && !saveData;
}

/** Moves an index by `delta`, wrapping around both ends of a list of `length` items. */
export function stepIndex(current, delta, length) {
  return (((current + delta) % length) + length) % length;
}

/** Renders the setlist as `<li>` buttons carrying their start time in seconds; text is escaped. */
export function renderSetlist(list) {
  return list
    .map(({ time, title, artist }) => {
      const by = artist ? ` <span class="setlist-artist">${escapeHtml(artist)}</span>` : '';
      return `<li><button type="button" data-start="${parseTimecode(time)}"><span class="setlist-time">${escapeHtml(time)}</span> <span class="setlist-title">${escapeHtml(title)}</span>${by}</button></li>`;
    })
    .join('\n');
}

/** Renders the gallery as one thumbnail button per photo, carrying its index and tile size; alt text is escaped. */
export function renderGalleryItems(photos) {
  return photos
    .map(({ thumb, alt, size }, i) => `<button type="button" class="gallery-item${size ? ` gallery-item--${size}` : ''}" data-index="${i}"><img src="${escapeHtml(thumb)}" alt="${escapeHtml(alt)}" loading="lazy"></button>`)
    .join('\n');
}
