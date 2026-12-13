import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { ROOT, node } from './helpers.mjs';
import { parseCSV } from '../skills/motion-studio/scripts/csv.mjs';
import { slug, decodeHtml, readVariables, writeVariables } from '../skills/motion-studio/scripts/lib.mjs';
import { renderSound } from '../skills/motion-studio/scripts/sound.js';

const BOM = String.fromCharCode(0xfeff), NBSP = String.fromCharCode(0xa0);

test('parseCSV: BOM, semicolons, quotes and line breaks', () => {
  const rows = parseCSV(BOM + 'name;Giá\r\n"a; b";"99""k"\r\n;\r\n"x\ny";1');
  assert.deepEqual(rows, [{ name: 'a; b', 'Giá': '99"k' }, { name: 'x\ny', 'Giá': '1' }]);
});

test('slug: Vietnamese to ASCII', () => {
  assert.equal(slug('Phong cách Đỏ cam!'), 'phong-cach-do-cam');
  assert.equal(slug('***'), 'style');
});

test('variables survive a read and write in either quoting', () => {
  for (const html of [`<html data-composition-variables='[{"id":"price","default":"99k"}]'>`, '<html data-composition-variables="[{&quot;id&quot;:&quot;price&quot;,&quot;default&quot;:&quot;99k&quot;}]">']) {
    const { decls, at } = readVariables(html);
    assert.equal(decls[0].default, '99k');
    decls[0].default = 'A & "B"';
    const back = readVariables(writeVariables(html, decls, at));
    assert.equal(back.decls[0].default, 'A & "B"');
  }
  assert.equal(decodeHtml('&amp;&#x41;&#66;&nbsp;'), '&AB' + NBSP);
});

test('renderSound is the same every time', () => {
  const opts = () => ({ duration: 1.5, music: { mood: 'vibes', sections: [['a', 0]] }, effects: false });
  const a = renderSound(opts()).mix[0], b = renderSound(opts()).mix[0];
  assert.ok(a.length > 0);
  assert.deepEqual(a, b);
});

test('versions agree', () => {
  const r = node([join(ROOT, 'tools', 'check-version.mjs')]);
  assert.equal(r.status, 0, r.out);
});
