import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';

const port = 3187;
const server = spawn(process.execPath, ['--import', 'tsx', 'backend/local-server.ts'], {
  env: { ...process.env, PORT: String(port), OPENAI_API_KEY: '' },
  stdio: ['ignore', 'pipe', 'pipe'],
});
let errors = '';
server.stderr.on('data', chunk => { errors += chunk; });
try {
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(Error('Server did not start: ' + errors)), 15000);
    server.stdout.on('data', chunk => {
      if (String(chunk).includes('Wordwise running')) { clearTimeout(timer); resolve(); }
    });
    server.on('exit', code => { clearTimeout(timer); reject(Error('Server exited: ' + code + ' ' + errors)); });
  });
  const base = 'http://127.0.0.1:' + port;
  async function request(path, body) {
    const r = await fetch(base + path, body ? { method: 'POST',
      headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {});
    assert.equal(r.status, 200, path);
    return r.json();
  }
  assert.ok((await request('/api/lessons')).length >= 100);
  assert.ok((await request('/api/translation-library')).total > 100000);
  assert.ok((await request('/api/vocabulary?q=evidence')).words.length);
  assert.ok((await request('/api/tutor', { question: 'What is a noun?', language: 'en', class_level: 3 })).answer);
  assert.ok((await request('/api/translate', { text: 'Does Aarav remember the lesson on nouns?', source: 'en', target: 'hi' })).translation);
  assert.ok((await request('/api/letter', { kind: 'friendly', recipient: 'Riya', sender: 'Maya',
    subject: 'the reading club', details: 'We meet on Friday.' })).draft);
  const correction = await request('/api/tutor/teach', { mode:'correct', text:'She go to school.',
    language:'en', level:4, difficulty:'Beginner' });
  assert.ok(correction.sections.some(s => s.text.includes('She goes to school.')));
  for (const [mode, text] of [['explain','Noun'], ['ask','What is a noun?'],
    ['conversation','Hello'], ['vocabulary','evidence'], ['translation','I go to school.']]) {
    const data = await request('/api/tutor/teach', { mode, text, language:'en', level:4, difficulty:'Beginner' });
    assert.ok(data.sections.length, mode);
  }
  const exercises = await request('/api/tutor/exercises', { level:4, difficulty:'All', count:10 });
  assert.ok(exercises.questions.length);
  assert.ok(exercises.questions.every(q => q.answer && q.explanation));
  const types = new Set(exercises.questions.map(q => q.type));
  for (const type of ['mcq','fill','correction']) assert.ok(types.has(type), type);
  console.log('Wordwise API smoke tests passed.');
} finally {
  server.kill();
}
