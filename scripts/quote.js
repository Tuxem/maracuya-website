import { QUOTE } from './content.js';
import {
  escapeHtml,
  formatEuro,
  computeQuote,
  stepQty,
  validateQuoteField,
  QUOTE_FIELDS,
  formatPhoneValue,
  buildQuoteRequest,
} from './lib.js';
import { track } from './track.js';

const API_ENDPOINT = '/api/quote-request';
const ITI_BASE = 'https://cdn.jsdelivr.net/npm/intl-tel-input@18.2.1/build';
const E164_MAX_DIGITS = 15;

const state = { formule: null, formation: null, options: {} };
QUOTE.options.forEach((opt) => {
  state.options[opt.id] = { active: false, qty: opt.defaultQty || opt.min || 1 };
});

let phoneLibrary;
/** Loads the phone library (CSS and script) once; resolves to false when the CDN cannot be reached. */
function loadPhoneLibrary() {
  phoneLibrary ??= new Promise((resolve) => {
    const css = document.createElement('link');
    css.rel = 'stylesheet';
    css.href = `${ITI_BASE}/css/intlTelInput.css`;
    const script = document.createElement('script');
    script.src = `${ITI_BASE}/js/intlTelInput.min.js`;
    script.onload = () => resolve(typeof window.intlTelInput === 'function');
    script.onerror = () => resolve(false);
    document.head.append(css, script);
  });
  return phoneLibrary;
}

const check = '<span class="config-card-check" aria-hidden="true"><i>✓</i></span>';

/** Renders the formule and formation cards and the option switches of the configurator. */
function renderConfigurator(root) {
  root.querySelector('#config-formules').innerHTML = QUOTE.formules
    .map((f) => `<button type="button" class="config-card" data-formule="${f.id}" aria-pressed="false">${check}
      <span class="config-card-name">${escapeHtml(f.name)}</span>
      <span class="config-card-price">${formatEuro(f.price)}</span>
      <span class="config-card-desc">${escapeHtml(f.desc)}</span>
      <span class="config-card-features">${f.features.map((x) => `<span>${escapeHtml(x)}</span>`).join('')}</span>
    </button>`)
    .join('');

  root.querySelector('#config-formations').innerHTML = QUOTE.formations
    .map((f) => `<button type="button" class="config-card${f.badge ? ' config-card--featured' : ''}" data-formation="${f.id}" aria-pressed="false">${check}
      ${f.badge ? `<span class="config-card-badge">${escapeHtml(f.badge)}</span>` : ''}
      <span class="config-card-name">${escapeHtml(f.name)}</span>
      <span class="config-card-price">${f.supplement > 0 ? `<span class="from">Supplément</span> +${formatEuro(f.supplement)}` : 'Inclus'}</span>
      <span class="config-card-desc">${escapeHtml(f.desc)}</span>
    </button>`)
    .join('');

  root.querySelector('#config-options').innerHTML = QUOTE.options
    .map((opt) => {
      const price = opt.type === 'quantity' ? `${formatEuro(opt.unitPrice)} / ${opt.unit}` : `+${formatEuro(opt.price)}`;
      const stepper = opt.type !== 'quantity' ? '' : `
        <div class="config-option-detail"><div class="config-option-detail-inner">
          <span class="config-option-detail-label">${escapeHtml(opt.detailLabel)}</span>
          <div class="config-stepper">
            <button type="button" data-step="-1" aria-label="Diminuer">−</button>
            <span class="config-stepper-value" data-qty aria-live="polite"></span>
            <button type="button" data-step="1" aria-label="Augmenter">+</button>
          </div>
        </div></div>`;
      return `<div class="config-option" data-option="${opt.id}">
        <label class="config-option-toggle">
          <input type="checkbox" data-toggle>
          <span class="config-switch" aria-hidden="true"></span>
          <span class="config-option-label">
            <span class="config-option-name">${escapeHtml(opt.name)}</span>
            <span class="config-option-hint">${escapeHtml(opt.hint || '')}</span>
          </span>
          <span class="config-option-price">${price}</span>
        </label>${stepper}
      </div>`;
    })
    .join('');
}

/** Reflects the selection on the cards, options and summary; the price shows only once formule and formation are chosen. */
function refreshConfigurator(root, previousTotal) {
  root.querySelectorAll('[data-formule]').forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.formule === state.formule)));
  root.querySelectorAll('[data-formation]').forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.formation === state.formation)));
  QUOTE.options.forEach((opt) => {
    const { active, qty } = state.options[opt.id];
    const wrap = root.querySelector(`[data-option="${opt.id}"]`);
    wrap.classList.toggle('is-active', active);
    wrap.querySelector('[data-toggle]').checked = active;
    const value = wrap.querySelector('[data-qty]');
    if (value) value.textContent = `${qty} ${qty > 1 ? opt.unitPlural : opt.unit}`;
    wrap.querySelectorAll('[data-step]').forEach((b) => {
      const delta = Number(b.dataset.step);
      b.disabled = stepQty(opt, qty, delta) === qty;
    });
  });

  const quote = computeQuote(QUOTE, state);
  const summary = root.querySelector('.config-summary');
  const total = root.querySelector('#config-total');
  const cta = root.querySelector('#config-cta');
  summary.classList.toggle('is-incomplete', !quote.complete);
  cta.setAttribute('aria-disabled', String(!quote.complete));
  root.querySelector('#config-recap').innerHTML = quote.rows
    .map((r) => `<div class="config-recap-row${r.supp ? ' is-supp' : ''}"><span class="config-recap-label">${escapeHtml(r.label)}</span><span class="config-recap-leader"></span><span class="config-recap-value">${escapeHtml(r.value)}</span></div>`)
    .join('');
  total.textContent = quote.complete ? quote.totalLabel : 'Faites votre choix pour découvrir le tarif';
  if (quote.complete && previousTotal !== null && previousTotal !== quote.total) {
    total.classList.remove('pulse');
    void total.offsetWidth;
    total.classList.add('pulse');
  }
  return quote.complete ? quote.total : null;
}

/** Positions of the caret by digit count, so reformatting the phone number does not move it. */
const digitsBefore = (str, caret) => str.slice(0, caret).replace(/\D/g, '').length;
function caretAfterDigit(str, n) {
  if (n <= 0) return str.startsWith('+') ? 1 : 0;
  let count = 0;
  for (let i = 0; i < str.length; i++) if (/\d/.test(str[i]) && ++count === n) return i + 1;
  return str.length;
}

/** Wires the quote dialog: recap, validation, phone field, sending to the server and confirmation. */
function initQuoteDialog(getQuote) {
  const dialog = document.getElementById('quote-modal');
  const form = document.getElementById('quote-form');
  const recap = document.getElementById('quote-recap');
  const status = document.getElementById('quote-status');
  const submit = document.getElementById('quote-submit');
  const success = document.getElementById('quote-success');
  const phone = form.elements.phone;
  let iti = null;
  let current = null;

  const maxPhoneDigits = () => {
    try {
      const utils = window.intlTelInputUtils;
      const example = utils.getExampleNumber(iti.getSelectedCountryData().iso2, true, utils.numberType.MOBILE);
      const n = (example.match(/\d/g) || []).length;
      if (n) return n + 1;
    } catch {
      /* utils not ready yet */
    }
    return E164_MAX_DIGITS;
  };

  const showError = (name, message) => {
    const slot = form.querySelector(`[data-error-for="${name}"]`);
    if (slot) slot.textContent = message || '';
    form.elements[name]?.classList.toggle('is-invalid', Boolean(message));
  };
  const phoneError = () => (iti && phone.value.trim() && !iti.isValidNumber() ? "Le numéro de téléphone n'est pas valide." : null);
  const setStatus = (type, message) => {
    status.hidden = !message;
    status.className = message ? `quote-status quote-status--${type}` : 'quote-status';
    status.textContent = message || '';
  };
  const setLoading = (loading) => {
    submit.disabled = loading;
    submit.classList.toggle('is-loading', loading);
  };

  async function setUpPhone() {
    if (iti || !(await loadPhoneLibrary())) return;
    iti = window.intlTelInput(phone, {
      initialCountry: 'fr',
      preferredCountries: ['fr', 'be', 'ch', 'lu'],
      separateDialCode: true,
      formatOnDisplay: false,
      utilsScript: `${ITI_BASE}/js/utils.js`,
    });
  }

  function open() {
    current = getQuote();
    if (!current.complete) return;
    recap.innerHTML = `<h4 class="quote-recap-title">Votre prestation</h4>
      ${current.rows.map((r) => `<div class="quote-recap-row"><span class="quote-recap-label">${escapeHtml(r.label)}</span><span class="quote-recap-value">${escapeHtml(r.value)}</span></div>`).join('')}
      <div class="quote-recap-total"><span>Total estimatif</span><span class="quote-recap-total-amount">${escapeHtml(current.totalLabel)}</span></div>
      <p class="quote-recap-note">+ frais de déplacement selon le lieu de votre événement</p>`;
    success.hidden = true;
    success.innerHTML = '';
    form.hidden = false;
    [...QUOTE_FIELDS, 'phone'].forEach((name) => showError(name, ''));
    setStatus(null);
    setLoading(false);
    dialog.showModal();
    form.elements.firstName.focus();
    track('Quote open', { formule: current.payload.formule });
    setUpPhone();
  }

  dialog.querySelectorAll('[data-qmodal-close]').forEach((b) => b.addEventListener('click', () => dialog.close()));
  let pressedOnBackdrop = false;
  dialog.addEventListener('mousedown', (e) => { pressedOnBackdrop = e.target === dialog; });
  dialog.addEventListener('mouseup', (e) => {
    if (pressedOnBackdrop && e.target === dialog) dialog.close();
    pressedOnBackdrop = false;
  });

  form.addEventListener('input', (e) => {
    const { name } = e.target;
    if (QUOTE_FIELDS.includes(name) && e.target.classList.contains('is-invalid')) showError(name, validateQuoteField(name, e.target.value));
  });
  phone.addEventListener('input', () => {
    const before = phone.value;
    const caret = digitsBefore(before, phone.selectionStart);
    const formatted = formatPhoneValue(before, { dialCode: iti?.getSelectedCountryData().dialCode || '', maxDigits: iti ? maxPhoneDigits() : E164_MAX_DIGITS });
    if (formatted !== before) {
      phone.value = formatted;
      const pos = caretAfterDigit(formatted, caret);
      phone.setSelectionRange(pos, pos);
    }
    if (phone.classList.contains('is-invalid')) showError('phone', phoneError());
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    setStatus(null);
    let firstInvalid = null;
    for (const name of QUOTE_FIELDS) {
      const message = validateQuoteField(name, form.elements[name].value);
      showError(name, message);
      if (message && !firstInvalid) firstInvalid = form.elements[name];
    }
    const phoneMessage = phoneError();
    showError('phone', phoneMessage);
    if (phoneMessage && !firstInvalid) firstInvalid = phone;
    if (firstInvalid) {
      firstInvalid.focus();
      return;
    }

    const utils = window.intlTelInputUtils;
    const number = iti ? (utils && iti.getNumber(utils.numberFormat.INTERNATIONAL)) || iti.getNumber() : phone.value.trim();
    const fields = Object.fromEntries(QUOTE_FIELDS.map((name) => [name, form.elements[name].value]));
    const body = buildQuoteRequest(fields, number, current.payload);

    setLoading(true);
    setStatus('loading', 'Envoi…');
    try {
      const res = await fetch(API_ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      if (!res.ok) {
        let detail = '';
        try {
          detail = (await res.json()).detail;
        } catch {
          /* no JSON body */
        }
        setStatus('error', typeof detail === 'string' && detail ? detail : 'Une erreur est survenue. Merci de réessayer.');
        return;
      }
      setStatus(null);
      const sent = [
        ['Prénom', body.contact.firstName],
        ['Nom', body.contact.lastName],
        ['E-mail', body.contact.email],
        ['Téléphone', body.contact.phone],
        ['Société', body.contact.company],
        ["Nom de l'événement", body.event.name],
        ["Adresse de l'événement", body.event.location],
        ['Description', body.event.description],
      ].filter(([, value]) => value);
      success.innerHTML = `<div class="quote-success-icon" aria-hidden="true">✓</div>
        <h4 class="quote-success-title">Demande envoyée avec succès !</h4>
        <p class="quote-success-lead">Merci, nous avons bien reçu votre demande et vous répondrons rapidement.</p>
        <h5 class="quote-success-subtitle">Informations transmises</h5>
        <div class="quote-success-summary">${sent.map(([label, value]) => `<div class="quote-recap-row"><span class="quote-recap-label">${escapeHtml(label)}</span><span class="quote-recap-value">${escapeHtml(value)}</span></div>`).join('')}</div>`;
      form.hidden = true;
      success.hidden = false;
      form.reset();
      iti?.setNumber('');
      track('Quote request', { formule: body.configuration.formule });
    } catch {
      setStatus('error', 'Impossible de contacter le serveur. Vérifiez votre connexion et réessayez.');
    } finally {
      setLoading(false);
    }
  });

  return open;
}

/** Renders the quote configurator in #tarif and opens the quote dialog from its button. */
export function initQuote() {
  const root = document.getElementById('configurator');
  if (!root || !document.getElementById('quote-modal')) return;
  renderConfigurator(root);
  let total = refreshConfigurator(root, null);
  const update = () => {
    total = refreshConfigurator(root, total);
  };

  root.addEventListener('click', (e) => {
    const formule = e.target.closest('[data-formule]');
    const formation = e.target.closest('[data-formation]');
    const step = e.target.closest('[data-step]');
    if (formule) state.formule = formule.dataset.formule;
    else if (formation) state.formation = formation.dataset.formation;
    else if (step) {
      const opt = QUOTE.options.find((o) => o.id === step.closest('[data-option]').dataset.option);
      state.options[opt.id].qty = stepQty(opt, state.options[opt.id].qty, Number(step.dataset.step));
    } else return;
    update();
  });
  root.addEventListener('change', (e) => {
    const toggle = e.target.closest('[data-toggle]');
    if (!toggle) return;
    state.options[toggle.closest('[data-option]').dataset.option].active = toggle.checked;
    update();
  });

  const open = initQuoteDialog(() => computeQuote(QUOTE, state));
  root.querySelector('#config-cta').addEventListener('click', open);
}
