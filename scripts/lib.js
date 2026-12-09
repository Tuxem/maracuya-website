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

/** Formats an amount in euros the French way (narrow no-break space between thousands). */
export function formatEuro(n) {
  return `${n.toLocaleString('fr-FR')} €`;
}

const unitLabel = (opt, qty) => `${qty} ${qty > 1 ? opt.unitPlural : opt.unit}`;

/** Prices a quote selection: recap rows, total and the payload the server expects; incomplete until formule and formation are set. */
export function computeQuote(data, state) {
  const formule = data.formules.find((f) => f.id === state.formule);
  const formation = data.formations.find((f) => f.id === state.formation);
  if (!formule || !formation) return { complete: false, rows: [], total: 0, totalLabel: '', payload: null };

  const rows = [
    { label: formule.name, value: formatEuro(formule.price), supp: false },
    formation.supplement > 0
      ? { label: formation.name, value: `+${formatEuro(formation.supplement)}`, supp: true }
      : { label: formation.name, value: 'Inclus', supp: false },
  ];
  let total = formule.price + formation.supplement;
  const options = {};
  for (const opt of data.options) {
    const { active, qty } = state.options[opt.id];
    options[opt.id] = { active, qty };
    if (!active) continue;
    const price = opt.type === 'quantity' ? opt.unitPrice * qty : opt.price;
    const detail = opt.type === 'quantity' ? ` (${unitLabel(opt, qty)})` : '';
    rows.push({ label: opt.name.replace(/^Ajouter (un |une )?/i, '') + detail, value: `+${formatEuro(price)}`, supp: true });
    total += price;
  }
  return { complete: true, rows, total, totalLabel: formatEuro(total), payload: { formule: formule.id, formation: formation.id, options } };
}

/** Moves a quantity option by `delta`, kept between its minimum and maximum. */
export function stepQty(opt, qty, delta) {
  return Math.min(opt.max, Math.max(opt.min, qty + delta));
}

const QUOTE_FIELD_RULES = {
  firstName: { required: true, max: 100, label: 'Le prénom' },
  lastName: { required: true, max: 100, label: 'Le nom' },
  email: { required: true, max: 254, label: "L'adresse e-mail", email: true },
  company: { required: false, max: 150, label: 'La société' },
  eventName: { required: false, max: 150, label: "Le nom de l'événement" },
  location: { required: true, max: 300, label: "L'adresse de l'événement" },
  description: { required: false, max: 3000, label: 'La description' },
};
export const QUOTE_FIELDS = Object.keys(QUOTE_FIELD_RULES);
const EMAIL_RE = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*\.[a-zA-Z]{2,}$/;

/** Returns the error message of a quote form field, or null when valid (same rules as the server). */
export function validateQuoteField(name, value) {
  const rule = QUOTE_FIELD_RULES[name];
  if (!rule) return null;
  const v = String(value).trim();
  if (rule.required && !v) return `${rule.label} est obligatoire.`;
  if (v && v.length > rule.max) return `${rule.label} est trop long(ue).`;
  if (v && rule.email && !EMAIL_RE.test(v)) return "L'adresse e-mail n'est pas valide.";
  return null;
}

/**
 * Spaces a phone number in pairs as it is typed (06 12 34 56 78), keeping a leading + with its dial code.
 * @param {{ dialCode: string, maxDigits: number }} country selected country code and digit cap
 */
export function formatPhoneValue(raw, { dialCode, maxDigits }) {
  const hasPlus = raw.trim().startsWith('+');
  const digits = raw.replace(/\D/g, '').slice(0, hasPlus ? 15 : maxDigits);
  if (!digits) return hasPlus ? '+' : '';
  const pairs = (s) => (s.match(/.{1,2}/g) || []).join(' ');
  if (hasPlus) {
    const headLen = Math.min((dialCode.length || 2) + 1, digits.length);
    const rest = pairs(digits.slice(headLen));
    return `+${digits.slice(0, headLen)}${rest ? ` ${rest}` : ''}`;
  }
  if (digits.startsWith('0')) return pairs(digits);
  const rest = pairs(digits.slice(1));
  return rest ? `${digits[0]} ${rest}` : digits[0];
}

/** Builds the JSON body of POST /api/quote-request: trimmed fields, empty optional ones as null. */
export function buildQuoteRequest(fields, phone, configuration) {
  const v = (name) => String(fields[name] ?? '').trim();
  const opt = (name) => v(name) || null;
  return {
    contact: { firstName: v('firstName'), lastName: v('lastName'), email: v('email'), phone: phone || null, company: opt('company') },
    event: { location: v('location'), name: opt('eventName'), description: opt('description') },
    configuration,
  };
}
