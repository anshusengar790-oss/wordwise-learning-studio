import test from 'node:test';
import assert from 'node:assert/strict';
import { tutorExercises } from '../backend/tutor-modes.ts';
import { recommendations, studioView } from '../src/wordwise/tutor-studio.js';

test('exercise settings select a topic and difficulty', () => {
  const result = tutorExercises('Present Continuous', 'Beginner', 10, 4);
  assert.ok(result.questions.length);
  assert.ok(result.questions.every(q => q.topic === 'Present Continuous' && q.difficulty === 'Beginner'));
});
test('recommendations use recorded topic results and suggested lessons', () => {
  const weak = recommendations({ attempts:[{ topics:{ Noun:{ correct:1, total:3 }, Verb:{ correct:3, total:3 } } }],
    lessons:[], completed:[], level:1 });
  assert.equal(weak[0].topic, 'Noun');
  const next = recommendations({ attempts:[{ correct:2, total:5 }], level:1, completed:['noun'],
    lessons:[{ id:'noun', name:'Noun', class_level:1 }, { id:'verb', name:'Verb', class_level:1 }] });
  assert.equal(next[0].topic, 'Verb');
  assert.ok(studioView().includes('tutor-studio'));
});
