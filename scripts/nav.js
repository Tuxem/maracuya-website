const SCROLLED_AT = 50;

/** Hides section #id and its menu entry. */
export function hideSection(id) {
  document.getElementById(id)?.classList.add('is-hidden');
  document.querySelector(`#nav-links a[href="#${id}"]`)?.closest('li')?.classList.add('is-hidden');
}

/** Wires the mobile burger menu and the opaque navbar once scrolled. */
export function initNav() {
  const nav = document.getElementById('site-nav');
  const toggle = document.getElementById('nav-toggle');
  const links = document.getElementById('nav-links');
  if (!nav || !toggle || !links) return;

  const setOpen = (open) => {
    nav.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
  };
  toggle.addEventListener('click', () => setOpen(!nav.classList.contains('is-open')));
  nav.addEventListener('click', (e) => {
    if (e.target.closest('a')) setOpen(false);
  });

  const onScroll = () => nav.classList.toggle('is-scrolled', window.scrollY > SCROLLED_AT);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
}
