/** Sends a custom Plausible event; does nothing when Plausible is absent. */
export function track(name, props) {
  try {
    if (typeof window.plausible === 'function') window.plausible(name, { props });
  } catch {
    /* analytics must never break the page */
  }
}
