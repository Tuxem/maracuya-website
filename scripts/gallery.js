import { stepIndex, renderGalleryItems } from './lib.js';
import { PHOTOS } from './content.js';
import { hideSection } from './nav.js';

const SWIPE_MIN_PX = 50;

/** Builds the photo mosaic and its full-screen viewer; hides the section when there is no photo. */
export function initGallery() {
  const grid = document.getElementById('gallery-grid');
  if (!grid || PHOTOS.length === 0) {
    hideSection('photos');
    return;
  }
  grid.innerHTML = renderGalleryItems(PHOTOS);

  const dialog = document.createElement('dialog');
  dialog.className = 'lightbox';
  dialog.setAttribute('aria-label', 'Visionneuse de photos');
  dialog.innerHTML = `
    <button type="button" class="lightbox-btn lightbox-close" aria-label="Fermer">&times;</button>
    <button type="button" class="lightbox-btn lightbox-prev" aria-label="Photo précédente">&#8249;</button>
    <figure class="lightbox-figure"><img class="lightbox-img" alt=""><figcaption class="lightbox-caption"></figcaption></figure>
    <button type="button" class="lightbox-btn lightbox-next" aria-label="Photo suivante">&#8250;</button>`;
  document.body.appendChild(dialog);

  const img = dialog.querySelector('.lightbox-img');
  const caption = dialog.querySelector('.lightbox-caption');
  let current = 0;
  let opener = null;

  const show = (i) => {
    current = i;
    const { src, alt, caption: text } = PHOTOS[i];
    img.src = src;
    img.alt = alt;
    caption.textContent = text || '';
    caption.hidden = !text;
  };
  const step = (delta) => show(stepIndex(current, delta, PHOTOS.length));

  grid.addEventListener('click', (e) => {
    const item = e.target.closest('.gallery-item');
    if (!item) return;
    opener = item;
    show(Number(item.dataset.index));
    dialog.showModal();
  });

  dialog.querySelector('.lightbox-close').addEventListener('click', () => dialog.close());
  dialog.querySelector('.lightbox-prev').addEventListener('click', () => step(-1));
  dialog.querySelector('.lightbox-next').addEventListener('click', () => step(1));
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close();
  });
  dialog.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') step(-1);
    else if (e.key === 'ArrowRight') step(1);
  });
  dialog.addEventListener('close', () => opener?.focus());

  let startX = null;
  dialog.addEventListener('touchstart', (e) => {
    startX = e.changedTouches[0].clientX;
  }, { passive: true });
  dialog.addEventListener('touchend', (e) => {
    if (startX === null) return;
    const dx = e.changedTouches[0].clientX - startX;
    startX = null;
    if (Math.abs(dx) > SWIPE_MIN_PX) step(dx < 0 ? 1 : -1);
  }, { passive: true });
}
