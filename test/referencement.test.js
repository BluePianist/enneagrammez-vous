import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const lire = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');

// Le texte de index.html est écrit à la main : il doit suivre le questionnaire.
test('index.html annonce le bon nombre d\'affirmations', () => {
  const { questions } = JSON.parse(lire('src/data/questionnaire.json'));
  const nombres = [...lire('index.html').matchAll(/(\d+) affirmations/g)].map(m => Number(m[1]));
  assert.ok(nombres.length > 0);
  assert.ok(nombres.every(n => n === questions.length));
});
