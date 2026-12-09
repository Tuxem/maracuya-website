import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { SETLIST, QUOTE } from '../scripts/content.js';
import { parseTimecode, QUOTE_FIELDS } from '../scripts/lib.js';

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const html = read('index.html');
const css = read('css/style.css');
const section = (id) => html.slice(html.indexOf(`<section id="${id}"`)).split('</section>')[0];
const jsonLd = () => [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
/** Returns the declarations of the CSS rule whose selector list is exactly `selector`. */
const cssRule = (selector) => {
  const start = css.indexOf(`${selector} {`);
  return start < 0 ? '' : css.slice(start, css.indexOf('}', start));
};
const ANALYTICS = '<script defer data-domain="maracuya.fr" data-api="/api/event" src="/js/analytics.js"></script>';

test('head: canonical and no legacy dependencies', () => {
  assert.ok(html.includes('<link rel="canonical" href="https://maracuya.fr/">'));
  for (const bad of ['maracuya-groupe', 'bootstrap', 'quote-form.js', 'intlTelInput']) {
    assert.ok(!html.includes(bad), `index.html must not contain ${bad}`);
  }
});

test('scripts: analytics unchanged and module entry point', () => {
  assert.ok(html.includes(ANALYTICS));
  assert.ok(html.includes('<script type="module" src="scripts/main.js">'));
});

test('sections: the 7 anchors exist', () => {
  for (const id of ['accueil', 'references', 'live', 'photos', 'avis', 'tarif', 'contact']) {
    assert.match(html, new RegExp(`id="${id}"`), `missing #${id}`);
  }
});

test('menu: exactly the five expected links', () => {
  const nav = html.match(/<nav[\s\S]*?<\/nav>/)[0];
  const hrefs = [...nav.matchAll(/<a [^>]*href="(#[^"]*)"/g)].map((m) => m[1]);
  const menu = hrefs.filter((h) => h !== '#accueil');
  assert.deepEqual(menu, ['#live', '#photos', '#avis', '#tarif', '#contact']);
});

test('JSON-LD: the three quote formulas as offers, under makesOffer', () => {
  const band = jsonLd()[0];
  assert.deepEqual(band.makesOffer.map((o) => [o.name, Number(o.price), o.priceCurrency]),
    QUOTE.formules.map((f) => [f.name, f.price, 'EUR']));
  assert.equal(band.offers, undefined, 'offers is not a MusicGroup property');
});

test('JSON-LD: both YouTube videos described, live never presented as La Corde Raide', () => {
  const videos = jsonLd().flat().filter((d) => d['@type'] === 'VideoObject');
  assert.deepEqual(videos.map((v) => v.embedUrl), [
    'https://www.youtube.com/embed/16tOXlTmISQ',
    'https://www.youtube.com/embed/vUbJl8cQj6U',
  ]);
  assert.deepEqual(videos.map((v) => v.duration), ['PT1H13M5S', 'PT6M37S']);
  for (const v of videos) {
    for (const key of ['name', 'description', 'uploadDate', 'thumbnailUrl']) assert.ok(v[key], `${v.embedUrl} needs ${key}`);
  }
  assert.doesNotMatch(JSON.stringify(videos), /corde raide/i);
});

test('JSON-LD: one key moment per setlist song, same start times as the page', () => {
  const live = jsonLd().flat().find((d) => d.embedUrl?.endsWith('16tOXlTmISQ'));
  const starts = SETLIST.map((s) => parseTimecode(s.time));
  assert.equal(live.hasPart.length, SETLIST.length);
  live.hasPart.forEach((clip, i) => {
    assert.equal(clip['@type'], 'Clip');
    assert.ok(clip.name.startsWith(SETLIST[i].title), clip.name);
    assert.equal(clip.startOffset, starts[i]);
    assert.equal(clip.endOffset, starts[i + 1] ?? 4385);
    assert.equal(clip.url, `https://www.youtube.com/watch?v=16tOXlTmISQ&t=${starts[i]}`);
  });
});

test('groupe: short presentation between the hero and the references', () => {
  assert.ok(html.indexOf('id="accueil"') < html.indexOf('id="groupe"'));
  assert.ok(html.indexOf('id="groupe"') < html.indexOf('id="references"'));
  const groupe = section('groupe');
  for (const fact of ['région nantaise', '2018', 'Grand Ouest']) assert.ok(groupe.includes(fact), `missing ${fact}`);
});

test('JSON-LD: founding year and area served match the presentation', () => {
  const band = jsonLd()[0];
  assert.equal(band.foundingDate, '2018');
  assert.deepEqual(band.areaServed.map((a) => a.name), ['Bretagne', 'Pays de la Loire']);
});

test('sitemap and robots', () => {
  const sitemap = read('sitemap.xml');
  const locs = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
  assert.deepEqual(locs, ['https://maracuya.fr/']);
  assert.ok(read('robots.txt').includes('Sitemap: https://maracuya.fr/sitemap.xml'));
});

test('legacy root files are gone', () => {
  for (const f of ['style.css', 'script.js', 'quote-form.js']) {
    assert.ok(!existsSync(new URL(`../${f}`, import.meta.url)), `${f} should be deleted`);
  }
});

test('background video: single tag with mobile-safe attributes and poster', () => {
  const tags = html.match(/<video[^>]*>/g) || [];
  assert.equal(tags.length, 1);
  for (const attr of ['autoplay', 'muted', 'loop', 'playsinline', 'poster="assets/video/hero-poster.jpg"', 'data-src="assets/video/hero.mp4"', 'preload="none"']) {
    assert.ok(tags[0].includes(attr), `video tag must contain ${attr}`);
  }
  assert.ok(!/\ssrc=/.test(tags[0]) && !/<source/.test(html), 'video URL must not be fetched by the HTML');
});

test('background video: one pause/play toggle in the nav, never a sound control', () => {
  const nav = html.match(/<nav[\s\S]*?<\/nav>/)[0];
  assert.match(nav, /<button[^>]*id="bg-toggle"[^>]*aria-label="Mettre en pause la vidéo de fond"/);
  assert.equal((html.match(/id="bg-toggle"/g) || []).length, 1);
  assert.ok(!/bg-sound|Activer le son/.test(html));
});

test('hero title is the band logo with a text alternative', () => {
  const h1 = html.match(/<h1[\s\S]*?<\/h1>/)[0];
  assert.match(h1, /<img[^>]*class="hero-logo"[^>]*alt="Maracuya"/);
  assert.match(h1, /srcset="assets\/img\/logo-500\.webp 500w, assets\/img\/logo-1000\.webp 1000w"/);
  for (const f of ['logo-500.webp', 'logo-1000.webp']) {
    assert.ok(existsSync(new URL(`../assets/img/${f}`, import.meta.url)), f);
  }
});

test('hero title carries the search keywords as visually hidden text', () => {
  const h1 = html.match(/<h1[\s\S]*?<\/h1>/)[0];
  assert.match(h1, /alt="Maracuya"><span class="visually-hidden">, groupe de reprises rock à Nantes<\/span>/);
  assert.match(cssRule('.visually-hidden'), /clip: rect\(0 0 0 0\)/);
});

test('favicon: root ICO, 192 px PNG for Google and apple-touch icon, all present', () => {
  for (const tag of [
    '<link rel="icon" href="favicon.ico" sizes="48x48">',
    '<link rel="icon" href="assets/img/icon-192.png" type="image/png" sizes="192x192">',
    '<link rel="apple-touch-icon" href="assets/img/apple-touch-icon.png">',
  ]) {
    assert.ok(html.includes(tag), tag);
    const file = tag.match(/href="([^"]+)"/)[1];
    assert.ok(existsSync(new URL(`../${file}`, import.meta.url)), file);
  }
  assert.ok(!html.includes('favicon.svg'), 'the old fruit icon is gone');
});

test('media files exist and the hero video stays light', () => {
  const video = new URL('../assets/video/hero.mp4', import.meta.url);
  assert.ok(existsSync(video));
  assert.ok(statSync(video).size < 4.5 * 1024 * 1024);
  assert.ok(existsSync(new URL('../assets/video/hero-poster.jpg', import.meta.url)));
  assert.ok(existsSync(new URL('../assets/img/og-image.jpg', import.meta.url)));
});

test('tarif: quote configurator in three steps, total and quote button', () => {
  const tarif = section('tarif');
  for (const id of ['configurator', 'config-formules', 'config-formations', 'config-options', 'config-recap', 'config-total', 'config-cta']) {
    assert.match(tarif, new RegExp(`id="${id}"`), `missing #${id}`);
  }
  assert.ok(tarif.includes('+ frais de déplacement selon le lieu de votre événement'));
  assert.match(tarif, /<button type="button" id="config-cta"[^>]*aria-disabled="true"/);
});

test('quote dialog: every field the server expects, required ones marked, phone library not preloaded', () => {
  const dialog = html.match(/<dialog[^>]*id="quote-modal"[\s\S]*?<\/dialog>/)[0];
  for (const name of [...QUOTE_FIELDS, 'phone']) {
    assert.match(dialog, new RegExp(`name="${name}"`), `missing field ${name}`);
    assert.match(dialog, new RegExp(`data-error-for="${name}"`), `missing error slot for ${name}`);
  }
  for (const name of ['firstName', 'lastName', 'email', 'location']) {
    assert.match(dialog, new RegExp(`name="${name}"[^>]*required`), `${name} must be required`);
  }
  assert.match(dialog, /<form id="quote-form"[^>]*novalidate/);
  assert.ok(!/intl-tel-input|intlTelInput/.test(html), 'loaded on first opening only');
});

test('references: the six names, Mercedes without a count', () => {
  const refs = section('references');
  for (const name of ['La Corde Raide', 'FestiBannes', 'Les Esprits du Son', 'Mercedes', 'SodaStream', 'Binocle']) {
    assert.ok(refs.includes(name), `missing ${name}`);
  }
  assert.ok(!/×\s*2/.test(refs));
});

test('contact: mailto buttons and copy button', () => {
  const links = [...html.matchAll(/<a [^>]*data-mailto[^>]*>/g)].map((m) => m[0]);
  assert.ok(links.length >= 1);
  for (const link of links) assert.match(link, /href="mailto:maracuya\.groupe@gmail\.com"/, link);
  assert.ok(html.includes('data-copy-email'));
  assert.match(html, /data-copy-email>Copier l'adresse<\/button>\s*<span class="visually-hidden" role="status" data-copy-status><\/span>/);
});

test('avis: Mariages.net widget for weddings, Facebook cards for everything else', () => {
  const avis = section('avis');
  assert.ok(avis.includes('id="wp-widget-reviews"'));
  assert.ok(avis.includes('maracuya--e270405/avis'));
  for (const name of ['Domaine de Saint-Thomin', "Moto-club Les Casqu'ouilles", 'Françoise', 'Thierry']) {
    assert.ok(avis.includes(name), `missing ${name}`);
  }
  for (const name of ['Salomé', 'Servelv', 'Alexia', 'Steph', 'Sarah et Tom', 'Florent']) {
    assert.ok(!avis.includes(name), `${name} duplicates Mariages.net or is retired`);
  }
  assert.ok(!/<span>Mariage ·/.test(avis), 'weddings are left to the Mariages.net widget');
  assert.match(avis, /Recommandé à 100 % sur <a href="https:\/\/www\.facebook\.com\/MaracuyaGroupe\/reviews\/" target="_blank" rel="noopener">Facebook<\/a> \(9 avis\)/);
});

test('live: caption without La Corde Raide', () => {
  const live = section('live');
  assert.ok(live.includes('1h13 de live à Pontchâteau, sans coupure'));
  assert.doesNotMatch(live, /corde raide/i);
});

test('avis: no legacy wp-widget.js', () => {
  assert.ok(!html.includes('wp-widget.js'));
});

test('no audio player: the live setlist covers listening', () => {
  assert.ok(!/id="ecouter"|<audio|player-/.test(html));
});

test('avis: widget reviewer names and review titles lightened for the dark background', () => {
  const rule = cssRule('#wp-widget-reviews .weddingWireWidgetReview__user,\n#wp-widget-reviews .weddingWireWidgetReview__title');
  assert.match(rule, /color: var\(--text-light\)/);
});

test('fonts: only the weights the CSS uses are downloaded', () => {
  assert.ok(html.includes('family=Oswald:wght@400;500;700&family=Open+Sans:wght@400;700&display=swap'));
});

test('photos: stage photographer credited', () => {
  assert.ok(section('photos').includes('Photos de scène : Philippe Le Velly'));
});
