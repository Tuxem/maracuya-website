import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { parseTimecode } from '../scripts/lib.js';
import * as content from '../scripts/content.js';

const { CONTACT, VIDEOS, SETLIST, PHOTOS } = content;

test('SETLIST a 15 entrées, première et dernière correctes', () => {
  assert.equal(SETLIST.length, 15);
  assert.deepEqual(SETLIST[0], { time: '01:38', title: 'Le Brio', artist: 'Big Soul' });
  assert.deepEqual(SETLIST[14], { time: '01:04:34', title: 'Antisocial', artist: 'Trust' });
});

test('SETLIST : minutages corrigés par le groupe', () => {
  const at = (title) => SETLIST.find((s) => s.title === title)?.time;
  assert.equal(at('La Grange'), '04:39');
  assert.equal(at("Ça c'est vraiment toi"), '20:22');
  assert.equal(at('Song 2'), '34:53');
  assert.equal(at('Black Betty'), '37:39');
  assert.equal(at('Toxicity'), '48:30');
});

test('SETLIST : morceaux retirés absents', () => {
  assert.ok(!SETLIST.some((s) => /I Love Rock|Immigrant Song/.test(s.title)));
});

test('SETLIST : minutages strictement croissants et < 4385 s', () => {
  const secs = SETLIST.map((s) => parseTimecode(s.time));
  for (let i = 1; i < secs.length; i++) assert.ok(secs[i] > secs[i - 1]);
  assert.ok(secs.every((s) => s < 4385));
});

test('SETLIST : aucun repère non musical', () => {
  assert.ok(SETLIST.every((s) => !/intro|générique|accélère/i.test(s.title)));
});

test('SETLIST : le Medley n\'a pas d\'artiste', () => {
  assert.equal(SETLIST.find((s) => s.title === 'Medley').artist, '');
});

test("pas d'extraits audio", () => {
  assert.equal(content.CLIPS, undefined);
});

test('VIDEOS : les deux vidéos YouTube, jamais La Corde Raide', () => {
  assert.deepEqual(Object.values(VIDEOS).map((v) => v.id), ['16tOXlTmISQ', 'vUbJl8cQj6U']);
  assert.ok(!/corde raide/i.test(JSON.stringify(VIDEOS)));
});

test('CONTACT et PHOTOS', () => {
  assert.equal(CONTACT.email, 'maracuya.groupe@gmail.com');
  assert.equal(CONTACT.bodyLines.length, 10);
  assert.ok(Array.isArray(PHOTOS));
});

test('PHOTOS : 12 photos, fichiers présents, texte alternatif', () => {
  assert.equal(PHOTOS.length, 12);
  for (const { src, thumb, alt } of PHOTOS) {
    assert.match(src, /^assets\/photos\/[0-9]{2}-[a-z0-9-]+\.webp$/);
    assert.equal(thumb, src.replace('assets/photos/', 'assets/photos/thumbs/'));
    assert.ok(existsSync(new URL(`../${src}`, import.meta.url)), src);
    assert.ok(existsSync(new URL(`../${thumb}`, import.meta.url)), thumb);
    assert.ok(alt.length > 10, `alt trop court pour ${src}`);
  }
});

test('PHOTOS : rôles du groupe dans les descriptions', () => {
  const alt = (n) => PHOTOS.find((p) => p.src.includes(n)).alt;
  assert.match(alt('01-cedric'), /chant/i);
  assert.match(alt('01-cedric'), /guitar/i);
  assert.match(alt('03-axel'), /batt/i);
  assert.match(alt('08-emeric'), /bassiste/i);
  assert.match(alt('10-sacha'), /guitare/i);
  assert.match(alt('09-yohan'), /batt/i);
  assert.match(alt('12-cedric-emeric-yohan'), /Cédric, Emeric et Yohan/);
  assert.deepEqual(PHOTOS.map((p) => p.size || ''), ['big', '', '', 'tall', '', 'big', '', '', 'tall', 'big', '', 'wide']);
});

test('QUOTE : formules, formations et option DJ aux tarifs de l’ancien site', () => {
  const { QUOTE } = content;
  assert.deepEqual(QUOTE.formules.map((f) => [f.id, f.price]), [['musiciens', 1000], ['son', 1700], ['son-lumieres', 2300]]);
  assert.deepEqual(QUOTE.formations.map((f) => [f.id, f.supplement]), [['double', 250], ['simple', 0]]);
  const dj = QUOTE.options.find((o) => o.id === 'dj');
  assert.deepEqual([dj.type, dj.unitPrice, dj.min, dj.max, dj.defaultQty], ['quantity', 200, 1, 4, 2]);
});
