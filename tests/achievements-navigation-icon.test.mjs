import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
test('selo histórico de Conquistas permanece arquivado, mas não aparece no cabeçalho', () => {
  const html = read('dist/index.html');
  assert.doesNotMatch(html, /achievements-open|header-achievements|conquistas-selo-botanico\.svg/);
  const svg = read('dist/platform-assets/conquistas-selo-botanico.svg');
  assert.equal((svg.match(/<path /g) || []).length, 3);
  for (const [, color] of svg.matchAll(/(?:fill|stroke)="([^"]+)"/g)) {
    assert.ok(['none', '#000'].includes(color));
  }
  const css = read('dist/achievements-panel.css');
  assert.match(css, /aria-expanded/);
  assert.match(css, /width:24px; height:24px/);
});
