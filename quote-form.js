/* =========================================================================
   Modale « Demander un devis »
   - Modal : petit composant réutilisable (ouverture/fermeture, ESC, clic sur
     le fond, verrouillage du scroll, gestion basique du focus).
   - Contrôleur de formulaire : formulaire entièrement contrôlé, validation
     front, appel de l'API, états loader / succès / erreur.
   La page n'est jamais rechargée.
   ========================================================================= */
(function () {
    'use strict';

    const API_ENDPOINT = '/api/quote-request';

    /* ---------------------------------------------------------------------
       Composant Modal réutilisable
       --------------------------------------------------------------------- */
    function Modal(overlay) {
        let lastFocused = null;

        function open() {
            lastFocused = document.activeElement;
            overlay.hidden = false;
            document.body.classList.add('qmodal-open');
            document.addEventListener('keydown', onKeydown);
            // Focus le premier champ pour un remplissage immédiat.
            const first = overlay.querySelector('input, textarea, button');
            if (first) first.focus();
        }

        function close() {
            overlay.hidden = true;
            document.body.classList.remove('qmodal-open');
            document.removeEventListener('keydown', onKeydown);
            if (lastFocused && typeof lastFocused.focus === 'function') lastFocused.focus();
        }

        function onKeydown(e) {
            if (e.key === 'Escape') close();
        }

        // Fermeture : bouton(s) [data-qmodal-close] et clic sur le fond.
        // On n'ferme que si l'appui ET le relâchement ont lieu sur le fond
        // lui-même : une sélection de texte qui déborde d'un champ ne ferme
        // donc jamais la modale par accident.
        overlay.querySelectorAll('[data-qmodal-close]').forEach(btn =>
            btn.addEventListener('click', close));
        let pressedOnBackdrop = false;
        overlay.addEventListener('mousedown', e => { pressedOnBackdrop = e.target === overlay; });
        overlay.addEventListener('mouseup', e => {
            if (pressedOnBackdrop && e.target === overlay) close();
            pressedOnBackdrop = false;
        });

        return { open, close, get isOpen() { return !overlay.hidden; } };
    }

    /* ---------------------------------------------------------------------
       Contrôleur du formulaire de devis
       --------------------------------------------------------------------- */
    document.addEventListener('DOMContentLoaded', function () {
        const overlay = document.getElementById('quote-modal');
        const cta = document.getElementById('config-cta');
        if (!overlay || !cta) return;

        const modal = Modal(overlay);
        const form = document.getElementById('quote-form');
        const recapEl = document.getElementById('quote-recap');
        const statusEl = document.getElementById('quote-status');
        const submitBtn = document.getElementById('quote-submit');
        const successEl = document.getElementById('quote-success');
        const phoneInput = document.getElementById('qf-phone');

        // Champ téléphone enrichi (drapeau pays, formatage, validation E.164).
        let iti = null;
        if (phoneInput && window.intlTelInput) {
            iti = window.intlTelInput(phoneInput, {
                initialCountry: 'fr',
                preferredCountries: ['fr', 'be', 'ch', 'lu'],
                separateDialCode: true,
                // On gère nous-mêmes l'espacement (voir formatPhoneValue) ;
                // on désactive donc le reformatage au blur de la lib.
                formatOnDisplay: false,
                // La liste des pays est ajoutée au <body> pour ne pas être coupée
                // par le dépassement (overflow) de la modale.
                dropdownContainer: document.body,
                utilsScript: 'https://cdn.jsdelivr.net/npm/intl-tel-input@18.2.1/build/js/utils.js'
            });
        }

        // État courant, capturé à l'ouverture (identique à ce que verra le backend).
        let currentSelection = null;

        // Règles de validation front (miroir du backend).
        const RULES = {
            firstName: { required: true, max: 100, label: 'Le prénom' },
            lastName: { required: true, max: 100, label: 'Le nom' },
            email: { required: true, max: 254, label: "L'adresse e-mail", email: true },
            company: { required: false, max: 150, label: 'La société' },
            eventName: { required: false, max: 150, label: "Le nom de l'événement" },
            location: { required: true, max: 300, label: "L'adresse de l'événement" },
            description: { required: false, max: 3000, label: 'La description' }
        };
        // Contrôle de conformité de l'adresse e-mail : partie locale RFC-friendly,
        // domaine en labels valides (pas de tiret/point en bord, pas de double
        // point) et un TLD d'au moins 2 lettres. Miroir front du EmailStr backend.
        const EMAIL_RE = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*\.[a-zA-Z]{2,}$/;

        /* ---- Récapitulatif de la prestation dans la modale ---- */
        function renderRecap(selection) {
            const rows = selection.summary.map(r => `
                <div class="quote-recap-row">
                    <span class="quote-recap-label">${escapeHtml(r.label)}</span>
                    <span class="quote-recap-value">${escapeHtml(r.value)}</span>
                </div>`).join('');
            recapEl.innerHTML = `
                <h4 class="quote-recap-title">Votre prestation</h4>
                ${rows}
                <div class="quote-recap-total">
                    <span>Total estimatif</span>
                    <span class="quote-recap-total-amount">${escapeHtml(selection.totalLabel)}</span>
                </div>
                <p class="quote-recap-note">+ frais de déplacement selon le lieu de votre événement</p>`;
        }

        /* ---- Validation d'un champ ---- */
        function validateField(name, value) {
            const rule = RULES[name];
            if (!rule) return null;
            const v = value.trim();
            if (rule.required && !v) return `${rule.label} est obligatoire.`;
            if (v && rule.max && v.length > rule.max) return `${rule.label} est trop long(ue).`;
            if (v && rule.email && !EMAIL_RE.test(v)) return "L'adresse e-mail n'est pas valide.";
            return null;
        }

        function showFieldError(name, message) {
            const errEl = form.querySelector(`[data-error-for="${name}"]`);
            const input = form.elements[name];
            if (errEl) errEl.textContent = message || '';
            if (input) input.classList.toggle('is-invalid', Boolean(message));
        }

        function clearErrors() {
            Object.keys(RULES).forEach(name => showFieldError(name, ''));
            showFieldError('phone', '');
        }

        /* ---- Validation du téléphone (facultatif) ----
           Vide → valide. Sinon, on s'appuie sur intl-tel-input (utils) pour
           vérifier que le numéro est plausible pour le pays sélectionné. */
        function validatePhone() {
            if (!iti || !phoneInput.value.trim()) return null;
            if (typeof iti.isValidNumber === 'function' && !iti.isValidNumber()) {
                return "Le numéro de téléphone n'est pas valide.";
            }
            return null;
        }

        /* ---- Espacement visuel « à la française » du téléphone ----
           - commence par « 0 »  → paires dès le début : 06 12 34 56 78
           - commence par « + »  → « + » collé, puis paires : +33 61 23 45 67 8
           - autre chiffre        → 1er chiffre isolé, puis paires : 6 12 34 56 78
           On limite aussi le nombre de chiffres pour éviter les saisies aberrantes
           (max propre au pays via les utils, repli à 15 = maximum E.164). */
        function maxPhoneDigits() {
            try {
                const utils = window.intlTelInputUtils;
                if (iti && utils && utils.getExampleNumber) {
                    const iso2 = iti.getSelectedCountryData().iso2;
                    const example = utils.getExampleNumber(iso2, true, utils.numberType.MOBILE);
                    const n = (example.match(/\d/g) || []).length;
                    if (n) return n + 1; // petite marge (préfixe 0 optionnel, etc.)
                }
            } catch (_) { /* utils pas encore prêts : repli */ }
            return 15;
        }

        function formatPhoneValue(raw) {
            const hasPlus = raw.trim().charAt(0) === '+';
            const cap = hasPlus ? 15 : maxPhoneDigits(); // 15 = maximum E.164
            const digits = raw.replace(/\D/g, '').slice(0, cap);
            if (!digits) return hasPlus ? '+' : '';

            if (hasPlus) {
                // Indicatif pays + 1er chiffre national collés, puis des paires,
                // pour ne pas laisser un chiffre seul en fin (ex : +33 6 12 34 56 78
                // → « +336 12 34 56 78 »).
                const dial = (iti && iti.getSelectedCountryData().dialCode) || '';
                const headLen = Math.min((dial.length || 2) + 1, digits.length);
                const head = digits.slice(0, headLen);
                const pairs = (digits.slice(headLen).match(/.{1,2}/g) || []).join(' ');
                return ('+' + head + (pairs ? ' ' + pairs : '')).trim();
            }

            let head = '';
            let rest = digits;
            if (digits.charAt(0) !== '0') {
                head = digits.charAt(0); // 1er chiffre isolé, puis des paires
                rest = digits.slice(1);
            }
            const pairs = (rest.match(/.{1,2}/g) || []).join(' ');
            return (head ? head + ' ' + pairs : pairs).trim();
        }

        // Nombre de chiffres situés avant la position du curseur (pour le repositionner).
        function digitsBeforeCaret(str, caret) {
            return (str.slice(0, caret).replace(/\D/g, '')).length;
        }
        function caretAfterNthDigit(str, n) {
            if (n <= 0) return str.charAt(0) === '+' ? 1 : 0;
            let count = 0;
            for (let i = 0; i < str.length; i++) {
                if (/\d/.test(str[i]) && ++count === n) return i + 1;
            }
            return str.length;
        }

        function validateAll() {
            let firstInvalid = null;
            Object.keys(RULES).forEach(name => {
                const input = form.elements[name];
                const message = validateField(name, input ? input.value : '');
                showFieldError(name, message);
                if (message && !firstInvalid) firstInvalid = input;
            });
            const phoneMsg = validatePhone();
            showFieldError('phone', phoneMsg);
            if (phoneMsg && !firstInvalid) firstInvalid = phoneInput;
            if (firstInvalid) firstInvalid.focus();
            return !firstInvalid;
        }

        /* ---- États d'envoi ---- */
        function setStatus(type, message) {
            if (!message) { statusEl.hidden = true; statusEl.textContent = ''; return; }
            statusEl.hidden = false;
            statusEl.className = 'quote-status quote-status--' + type;
            statusEl.textContent = message;
        }

        function setLoading(loading) {
            submitBtn.disabled = loading;
            submitBtn.classList.toggle('is-loading', loading);
        }

        /* ---- Bascule formulaire ⇄ confirmation ---- */
        // Remet la modale dans son état « saisie » (utilisé à chaque ouverture).
        function showForm() {
            successEl.hidden = true;
            successEl.innerHTML = '';
            form.hidden = false;
        }

        // Affiche uniquement le message de confirmation avec le résumé des
        // informations transmises ; les champs de saisie sont masqués.
        function showSuccess(rows) {
            const list = rows
                .filter(r => r.value)
                .map(r => `
                    <div class="quote-recap-row">
                        <span class="quote-recap-label">${escapeHtml(r.label)}</span>
                        <span class="quote-recap-value">${escapeHtml(r.value)}</span>
                    </div>`).join('');
            successEl.innerHTML = `
                <div class="quote-success-icon" aria-hidden="true">✓</div>
                <h4 class="quote-success-title">Demande envoyée avec succès !</h4>
                <p class="quote-success-lead">Merci, nous avons bien reçu votre demande et vous répondrons rapidement.</p>
                <h5 class="quote-success-subtitle">Informations transmises</h5>
                <div class="quote-success-summary">${list}</div>`;
            form.hidden = true;
            successEl.hidden = false;
        }

        /* ---- Ouverture depuis le configurateur ---- */
        cta.addEventListener('click', function () {
            const selection = window.MaracuyaConfigurator
                && window.MaracuyaConfigurator.getSelection();
            if (!selection || !selection.complete) return; // sécurité (CTA désactivé)

            currentSelection = selection;
            renderRecap(selection);
            showForm();
            clearErrors();
            setStatus(null);
            setLoading(false);
            modal.open();
        });

        // Validation à la volée après une première tentative (retour visuel).
        form.addEventListener('input', function (e) {
            const name = e.target.name;
            if (name && RULES[name] && e.target.classList.contains('is-invalid')) {
                showFieldError(name, validateField(name, e.target.value));
            }
        });

        // Téléphone : espacement visuel à la volée (en conservant la position du
        // curseur) + re-validation une fois qu'une erreur a déjà été signalée.
        if (phoneInput) {
            phoneInput.addEventListener('input', function () {
                const before = phoneInput.value;
                const caretDigits = digitsBeforeCaret(before, phoneInput.selectionStart);
                const formatted = formatPhoneValue(before);
                if (formatted !== before) {
                    phoneInput.value = formatted;
                    const pos = caretAfterNthDigit(formatted, caretDigits);
                    phoneInput.setSelectionRange(pos, pos);
                }
                if (phoneInput.classList.contains('is-invalid')) {
                    showFieldError('phone', validatePhone());
                }
            });
        }

        /* ---- Soumission ---- */
        form.addEventListener('submit', async function (e) {
            e.preventDefault(); // jamais de rechargement de page
            setStatus(null);

            if (!validateAll()) return;
            if (!currentSelection || !currentSelection.payload) {
                setStatus('error', 'Votre configuration est incomplète. Merci de la revérifier.');
                return;
            }

            // Téléphone au format international lisible (ex : « +33 6 12 34 56 78 »)
            // pour l'e-mail et le récapitulatif ; repli sur l'E.164 puis la saisie
            // brute si les utils intl-tel-input ne sont pas encore chargés.
            let phone = null;
            if (iti) {
                const utils = window.intlTelInputUtils;
                phone = (utils && iti.getNumber(utils.numberFormat.INTERNATIONAL))
                    || iti.getNumber()
                    || null;
            } else {
                phone = phoneInput.value.trim() || null;
            }

            const body = {
                contact: {
                    firstName: form.elements.firstName.value.trim(),
                    lastName: form.elements.lastName.value.trim(),
                    email: form.elements.email.value.trim(),
                    phone: phone,
                    company: form.elements.company.value.trim() || null
                },
                event: {
                    location: form.elements.location.value.trim(),
                    name: form.elements.eventName.value.trim() || null,
                    description: form.elements.description.value.trim() || null
                },
                configuration: currentSelection.payload
            };

            setLoading(true);
            setStatus('loading', 'Envoi…');
            try {
                const res = await fetch(API_ENDPOINT, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(body)
                });

                if (res.ok) {
                    // On remplace les champs par un récapitulatif de ce qui a été envoyé.
                    setStatus(null);
                    showSuccess([
                        { label: 'Prénom', value: body.contact.firstName },
                        { label: 'Nom', value: body.contact.lastName },
                        { label: 'E-mail', value: body.contact.email },
                        { label: 'Téléphone', value: body.contact.phone },
                        { label: 'Société', value: body.contact.company },
                        { label: "Nom de l'événement", value: body.event.name },
                        { label: "Adresse de l'événement", value: body.event.location },
                        { label: 'Description', value: body.event.description }
                    ]);
                    form.reset();
                    if (iti) iti.setNumber('');
                } else {
                    let detail = '';
                    try { detail = (await res.json()).detail; } catch (_) { /* noop */ }
                    setStatus('error', typeof detail === 'string' && detail
                        ? detail
                        : 'Une erreur est survenue. Merci de réessayer.');
                }
            } catch (_) {
                setStatus('error', 'Impossible de contacter le serveur. Vérifiez votre connexion et réessayez.');
            } finally {
                setLoading(false);
            }
        });
    });

    function escapeHtml(str) {
        return String(str).replace(/[&<>"']/g, s => ({
            '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
        }[s]));
    }
})();
