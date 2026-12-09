import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  parseTimecode,
  escapeHtml,
  buildMailto,
  youtubeEmbedUrl,
  shouldPlayBackgroundVideo,
  stepIndex,
  renderSetlist,
  renderGalleryItems,
  formatEuro,
  computeQuote,
  stepQty,
  validateQuoteField,
  formatPhoneValue,
  buildQuoteRequest,
} from '../scripts/lib.js';

test('parseTimecode', () => {
  assert.equal(parseTimecode('01:38'), 98);
  assert.equal(parseTimecode('59:30'), 3570);
  assert.equal(parseTimecode('01:04:34'), 3874);
});
test('escapeHtml', () => assert.equal(escapeHtml(`<a href="x">'&'</a>`), '&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;'));
test('buildMailto encode accents, &, ? et sauts de ligne', () => {
  const url = buildMailto({ to: 'maracuya.groupe@gmail.com', subject: 'Demande de date – Maracuya', body: 'Événement : mariage & fête ?\nLieu : Nantes' });
  assert.ok(url.startsWith('mailto:maracuya.groupe@gmail.com?subject='));
  assert.ok(url.includes('%C3%89v%C3%A9nement'));
  assert.ok(url.includes('%26') && url.includes('%3F'));
  assert.ok(url.includes('%0D%0ALieu'));
  assert.ok(!url.includes(' ') && !url.includes('+'));
});
test('youtubeEmbedUrl', () => {
  assert.equal(youtubeEmbedUrl('16tOXlTmISQ'), 'https://www.youtube-nocookie.com/embed/16tOXlTmISQ?autoplay=1&rel=0&enablejsapi=1');
  assert.equal(youtubeEmbedUrl('16tOXlTmISQ', 98.7), 'https://www.youtube-nocookie.com/embed/16tOXlTmISQ?autoplay=1&rel=0&enablejsapi=1&start=98');
});
test('shouldPlayBackgroundVideo', () => {
  assert.equal(shouldPlayBackgroundVideo({ reducedMotion: false, saveData: false }), true);
  assert.equal(shouldPlayBackgroundVideo({ reducedMotion: true, saveData: false }), false);
  assert.equal(shouldPlayBackgroundVideo({ reducedMotion: false, saveData: true }), false);
});
test('stepIndex boucle dans les deux sens', () => {
  assert.equal(stepIndex(11, 1, 12), 0);
  assert.equal(stepIndex(0, -1, 12), 11);
  assert.equal(stepIndex(3, 1, 12), 4);
});
test('renderSetlist', () => {
  const html = renderSetlist([
    { time: '01:04:34', title: 'Antisocial', artist: 'Trust' },
    { time: '26:26', title: 'Medley', artist: '' },
    { time: '00:10', title: '<b>', artist: 'A&B' },
  ]);
  assert.ok(html.includes('data-start="3874"'));
  assert.ok(html.includes('data-start="1586"'));
  assert.ok(html.includes('&lt;b&gt;'));
  assert.ok(html.includes('A&amp;B'));
  assert.equal(html.match(/<li/g).length, 3);
});

test('renderGalleryItems rend un bouton par photo, lazy, alt échappé', () => {
  const html = renderGalleryItems([
    { src: 'a.jpg', thumb: 'a-t.jpg', alt: 'Scène "live" <1>' },
    { src: 'b.jpg', thumb: 'b-t.jpg', alt: 'B' },
  ]);
  assert.equal(html.match(/data-index="/g).length, 2);
  assert.equal(html.match(/loading="lazy"/g).length, 2);
  assert.ok(html.includes('src="a-t.jpg"'));
  assert.ok(html.includes('alt="Scène &quot;live&quot; &lt;1&gt;"'));
});

test('renderGalleryItems applique la taille de case de chaque photo', () => {
  const html = renderGalleryItems([
    { src: 'a.jpg', thumb: 'a-t.jpg', alt: 'A' },
    { src: 'b.jpg', thumb: 'b-t.jpg', alt: 'B', size: 'wide' },
    { src: 'c.jpg', thumb: 'c-t.jpg', alt: 'C', size: 'big' },
  ]);
  const rows = html.split('\n');
  assert.ok(rows[0].includes('class="gallery-item"'));
  assert.ok(rows[1].includes('class="gallery-item gallery-item--wide"'));
  assert.ok(rows[2].includes('class="gallery-item gallery-item--big"'));
});

const QUOTE_DATA = {
  formules: [{ id: 'musiciens', name: 'Musiciens uniquement', price: 1000 }, { id: 'son-lumieres', name: 'Musiciens + Son + Lumières', price: 2300 }],
  formations: [{ id: 'double', name: 'Double voix', supplement: 250 }, { id: 'simple', name: 'Simple voix', supplement: 0 }],
  options: [{ id: 'dj', type: 'quantity', name: 'Ajouter un DJ', unitPrice: 200, unit: 'heure', unitPlural: 'heures', min: 1, max: 4, defaultQty: 2 }],
};

test('formatEuro : séparateur de milliers français', () => {
  assert.equal(formatEuro(1000), '1 000 €');
  assert.equal(formatEuro(250), '250 €');
});

test('computeQuote : incomplet tant que formule et formation ne sont pas choisies', () => {
  const q = computeQuote(QUOTE_DATA, { formule: 'musiciens', formation: null, options: { dj: { active: false, qty: 2 } } });
  assert.equal(q.complete, false);
  assert.equal(q.payload, null);
});

test('computeQuote : formule seule, formation simple incluse', () => {
  const q = computeQuote(QUOTE_DATA, { formule: 'musiciens', formation: 'simple', options: { dj: { active: false, qty: 2 } } });
  assert.equal(q.total, 1000);
  assert.deepEqual(q.rows, [
    { label: 'Musiciens uniquement', value: '1 000 €', supp: false },
    { label: 'Simple voix', value: 'Inclus', supp: false },
  ]);
  assert.deepEqual(q.payload, { formule: 'musiciens', formation: 'simple', options: { dj: { active: false, qty: 2 } } });
});

test('computeQuote : son et lumières, double voix et 3 h de DJ', () => {
  const q = computeQuote(QUOTE_DATA, { formule: 'son-lumieres', formation: 'double', options: { dj: { active: true, qty: 3 } } });
  assert.equal(q.total, 2300 + 250 + 600);
  assert.equal(q.totalLabel, '3 150 €');
  assert.deepEqual(q.rows.slice(1), [
    { label: 'Double voix', value: '+250 €', supp: true },
    { label: 'DJ (3 heures)', value: '+600 €', supp: true },
  ]);
  assert.deepEqual(q.payload.options, { dj: { active: true, qty: 3 } });
});

test('stepQty reste entre le minimum et le maximum de l’option', () => {
  const dj = QUOTE_DATA.options[0];
  assert.equal(stepQty(dj, 2, 1), 3);
  assert.equal(stepQty(dj, 4, 1), 4);
  assert.equal(stepQty(dj, 1, -1), 1);
});

test('validateQuoteField : obligatoires, longueur, e-mail', () => {
  assert.equal(validateQuoteField('firstName', '  '), 'Le prénom est obligatoire.');
  assert.equal(validateQuoteField('company', ''), null);
  assert.equal(validateQuoteField('eventName', 'x'.repeat(151)), "Le nom de l'événement est trop long(ue).");
  assert.equal(validateQuoteField('email', 'jean@exemple'), "L'adresse e-mail n'est pas valide.");
  assert.equal(validateQuoteField('email', 'jean.dupont@exemple.fr'), null);
  assert.equal(validateQuoteField('location', 'Nantes'), null);
});

test('formatPhoneValue : espacement à la française, comme l’ancien formulaire', () => {
  assert.equal(formatPhoneValue('0612345678', { dialCode: '33', maxDigits: 11 }), '06 12 34 56 78');
  assert.equal(formatPhoneValue('612345678', { dialCode: '33', maxDigits: 11 }), '6 12 34 56 78');
  assert.equal(formatPhoneValue('+33612345678', { dialCode: '33', maxDigits: 11 }), '+336 12 34 56 78');
  assert.equal(formatPhoneValue('06 12 34 56 78 99 99', { dialCode: '33', maxDigits: 11 }), '06 12 34 56 78 9');
  assert.equal(formatPhoneValue('', { dialCode: '33', maxDigits: 11 }), '');
});

test('buildQuoteRequest : même corps JSON que l’ancien site, champs facultatifs à null', () => {
  const body = buildQuoteRequest(
    { firstName: ' Jean ', lastName: 'Dupont', email: 'jean@exemple.fr', company: '', eventName: '', location: ' Nantes ', description: '' },
    null,
    { formule: 'musiciens', formation: 'simple', options: { dj: { active: false, qty: 2 } } },
  );
  assert.deepEqual(body, {
    contact: { firstName: 'Jean', lastName: 'Dupont', email: 'jean@exemple.fr', phone: null, company: null },
    event: { location: 'Nantes', name: null, description: null },
    configuration: { formule: 'musiciens', formation: 'simple', options: { dj: { active: false, qty: 2 } } },
  });
});
