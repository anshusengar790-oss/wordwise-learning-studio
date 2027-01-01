import test from 'node:test';
import assert from 'node:assert/strict';
import { lessons } from '../backend/learning-library.ts';
import { bankSize, bankPair, bankPage, findBankPair } from '../backend/translation-bank.ts';
import { wordList, vocabularyPage } from '../backend/word-collection.ts';
import { tutorMatches, draftLetter } from '../backend/learning-services.ts';

test('lesson IDs are unique and every class has lessons', () => {
  assert.equal(new Set(lessons.map(l => l.id)).size, lessons.length);
  for (let level = 1; level <= 10; level++) assert.ok(lessons.some(l => l.class_level === level));
  for (const l of lessons) assert.ok(l.name && l.definitions.en && l.rule && l.example);
});
test('sentence bank has more than 100,000 distinct pairs in both languages', () => {
  const english = new Set<string>(), hindi = new Set<string>();
  for (let i = 0; i < bankSize; i++) {
    const p = bankPair(i)!;
    english.add(p.en);
    hindi.add(p.hi);
  }
  assert.ok(bankSize > 100000);
  assert.equal(english.size, bankSize);
  assert.equal(hindi.size, bankSize);
  for (const i of [0, 47, 1000, bankSize - 1]) {
    const p = bankPair(i)!;
    assert.equal(findBankPair(p.en, 'en')?.id, i);
    assert.equal(findBankPair(p.hi, 'hi')?.id, i);
  }
});
test('library pagination and word search return matching entries', () => {
  assert.ok(bankPage(1, 'fractions').pairs.every(p => p.topic === 'fractions'));
  assert.equal(bankPage(1, 'no-such-topic').total, 0);
  assert.ok(wordList.includes('evidence'));
  assert.ok(vocabularyPage('evidence').words.some(w => w.word === 'evidence'));
});
test('tutor finds specific topics and can retain a follow-up topic', () => {
  assert.equal(tutorMatches('Explain passive voice')[0]?.id, 'passive-voice');
  assert.equal(tutorMatches('Another example', 'noun')[0]?.id, 'noun');
});
test('guided letters include supplied information', async () => {
  const result = await draftLetter({ kind: 'application', recipient: 'Principal',
    subject: 'a library visit', details: 'Our class would like to visit on Friday.', sender: 'Student' });
  assert.ok(result.draft.includes('Friday'));
  assert.ok(result.draft.includes('Principal'));
});
