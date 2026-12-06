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
