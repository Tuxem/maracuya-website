import { buildMailto } from './lib.js';
import { CONTACT } from './content.js';
import { track } from './track.js';

const COPIED_LABEL = 'Copié !';
const COPIED_MS = 2000;

/** Copies text through a temporary textarea and execCommand; returns whether it worked. */
function legacyCopy(text) {
  const area = document.createElement('textarea');
  area.value = text;
  area.setAttribute('readonly', '');
  area.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
  document.body.appendChild(area);
  area.select();
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  }
  area.remove();
  return ok;
}

/** Selects the visible address so the visitor can copy it by hand. */
function selectVisibleAddress() {
  const target = document.getElementById('contact-email-text');
  if (!target) return;
  const range = document.createRange();
  range.selectNodeContents(target);
  const selection = window.getSelection();
  selection.removeAllRanges();
  selection.addRange(range);
}

/** Copies with the Clipboard API, then the legacy copy, then leaves the address selected. */
async function copyAddress(text) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through to the legacy copy */
  }
  if (legacyCopy(text)) return true;
  selectVisibleAddress();
  return false;
}

/** Wires every [data-mailto] link and [data-copy-email] button. */
export function initContact() {
  const href = buildMailto({
    to: CONTACT.email,
    subject: CONTACT.subject,
    body: CONTACT.bodyLines.join('\n'),
  });
  document.querySelectorAll('[data-mailto]').forEach((link) => {
    link.href = href;
    link.addEventListener('click', () => track('Contact email'));
  });

  document.querySelectorAll('[data-copy-email]').forEach((button) => {
    const label = button.textContent;
    const status = button.parentElement.querySelector('[data-copy-status]');
    let timer;
    button.addEventListener('click', async () => {
      track('Contact copy');
      if (!(await copyAddress(CONTACT.email))) return;
      button.textContent = COPIED_LABEL;
      if (status) status.textContent = COPIED_LABEL;
      clearTimeout(timer);
      timer = setTimeout(() => {
        button.textContent = label;
        if (status) status.textContent = '';
      }, COPIED_MS);
    });
  });
}
