const WIDGET_SRC = 'https://cdn1.mariages.net/js/wp-widget.js?symfnw-FR48-1-20261203-005-0_www_m_';
const LISTING_ID = 270405;

/** Loads the Mariages.net widget only when #avis nears the viewport, then renders it; the fallback link stays on failure. */
export function initReviewsWidget() {
  const section = document.getElementById('avis');
  if (!section) return;

  const load = () => {
    const script = document.createElement('script');
    script.src = WIDGET_SRC;
    script.async = true;
    script.addEventListener('load', () => window.wpShowReviews?.(LISTING_ID, 'red'));
    document.head.appendChild(script);
  };

  if (!('IntersectionObserver' in window)) {
    load();
    return;
  }
  const observer = new IntersectionObserver((entries) => {
    if (!entries.some((en) => en.isIntersecting)) return;
    observer.disconnect();
    load();
  }, { rootMargin: '400px' });
  observer.observe(section);
}
