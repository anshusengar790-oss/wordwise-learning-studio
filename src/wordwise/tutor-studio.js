import { classOptions, esc, head, icon, post, readStore, writeStore, removeStore, toast } from './ui.js';

const modes = [
  ['explain','Explain'], ['ask','Ask anything'], ['correct','Grammar correction'],
  ['practice','Practice'], ['test','Test'], ['conversation','Conversation'],
  ['vocabulary','Vocabulary'], ['translation','Translation'],
];
const prompts = {
  explain:['Explain present continuous','What is a preposition?','Passive voice kya hai?'],
  ask:['When should I use a or an?','How can I improve my writing?','Explain reported speech'],
  correct:['She go to school.','I is reading.','He have a book.'],
  conversation:['Let’s talk about school.','Practise ordering a snack.','Hello, how are you?'],
  vocabulary:['curious','evidence','journey'],
  translation:['मैं स्कूल जाता हूँ।','The book is on the table.'],
};
const hints = {
  explain:'Enter a grammar topic or question', ask:'Ask an English-learning question',
  correct:'Enter a sentence to review', conversation:'Write your next English reply',
  vocabulary:'Enter one English word', translation:'Enter English or Hindi text',
};
let studio;
function getStudio(s) {
  if (!studio) {
    const persist = readStore('tutorHistoryOptIn', false);
    studio = { mode:'ask', language:'en', level:s.level, difficulty:'Intermediate', topic:'', count:5,
      draft:'', messages:persist ? readStore('tutorMessages', []).slice(-20) : [],
      persist, personalize:true, research:false, busy:false, exercise:null, error:'', version:0 };
  }
  return studio;
}
export function recommendations(s) {
  const counts = new Map();
  for (const attempt of s.attempts || []) {
    for (const [topic, result] of Object.entries(attempt.topics || {})) {
      const old = counts.get(topic) || { correct:0, total:0 };
      if (Number.isFinite(result.correct) && Number.isFinite(result.total) && result.total > 0) {
        counts.set(topic, { correct:old.correct + result.correct, total:old.total + result.total });
      }
    }
  }
  const weak = [...counts].filter(([,r]) => r.correct < r.total)
    .sort((a,b) => a[1].correct / a[1].total - b[1].correct / b[1].total)
    .slice(0, 3).map(([topic,r]) => ({ topic, label:'Review · ' + r.correct + '/' + r.total + ' correct' }));
  if (weak.length) return weak;
  return (s.lessons || []).filter(l => l.class_level === s.level && !(s.completed || []).includes(l.id))
    .slice(0, 3).map(l => ({ topic:l.name, label:'Suggested next lesson' }));
}
function save(s) {
  if (s.persist) writeStore('tutorMessages', s.messages.slice(-20));
  else removeStore('tutorMessages');
}
function isExercise(mode) { return mode === 'practice' || mode === 'test'; }
function settings(s, t) {
  return `<div class="form-grid">
    <div class="field"><label for="studio-language">Explanation language</label><select id="studio-language" data-setting="language">
      ${[['en','English'],['hi','हिंदी'],['hinglish','Hinglish']].map(([v,n]) => `<option value="${v}" ${t.language === v ? 'selected' : ''}>${n}</option>`).join('')}
    </select></div>
    <div class="field"><label for="studio-level">Class</label><select id="studio-level" data-setting="level">${classOptions(t.level)}</select></div>
    <div class="field"><label for="studio-difficulty">Difficulty</label><select id="studio-difficulty" data-setting="difficulty">
      ${(isExercise(t.mode) ? ['All','Beginner','Intermediate','Advanced'] : ['Beginner','Intermediate','Advanced'])
        .map(v => `<option ${v === t.difficulty ? 'selected' : ''}>${v}</option>`).join('')}</select></div>
    ${isExercise(t.mode) ? `<div class="field"><label for="studio-count">Questions</label><select id="studio-count" data-setting="count">
      ${[5,10,15,20].map(n => `<option ${n === +t.count ? 'selected' : ''}>${n}</option>`).join('')}</select></div>` : ''}
    ${isExercise(t.mode) ? `<div class="field"><label for="studio-topic">Topic</label><select id="studio-topic" data-setting="topic">
      <option value="">Class-wise mix</option>${s.lessons.map(l => `<option value="${esc(l.name)}" ${l.name === t.topic ? 'selected' : ''}>${esc(l.name)}</option>`).join('')}
    </select></div>` : ''}
  </div>`;
}
function message(m, i) {
  return `<article class="studio-turn">
    <div class="studio-user"><strong>You · ${esc(m.modeLabel)}</strong><p class="prewrap">${esc(m.text)}</p></div>
    <div class="studio-answer"><strong>Wordwise tutor</strong>
      ${m.sections.map(s => `<section><h3>${esc(s.title)}</h3><p class="prewrap">${esc(s.text)}</p></section>`).join('')}
      <p class="subtle">${esc(m.source)}</p>
      ${(m.sources || []).map(w => `<p><a class="text-link" href="${esc(w.url)}" target="_blank" rel="noreferrer">${esc(w.title)} · Wikipedia</a></p>`).join('')}
      <div class="actions"><button class="button secondary" data-studio-action="copy" data-index="${i}">Copy response</button>
        <button class="button secondary" data-studio-action="regenerate" data-index="${i}" ${studio.busy ? 'disabled' : ''}>Regenerate</button></div>
    </div></article>`;
}
function exercise(t) {
  const r = t.exercise;
  if (!r) return '';
  if (r.index >= r.questions.length) return `<div class="card panel"><h2>Score · ${r.correct}/${r.questions.length}</h2>
    <p>Progress saved on this device.</p><button class="button secondary" data-studio-action="end-exercise">Start another session</button></div>`;
  const q = r.questions[r.index];
  return `<form id="studio-answer" class="card panel stack">
    <p class="subtle">Question ${r.index + 1} of ${r.questions.length} · ${esc(q.type)} · ${esc(q.topic)}</p>
    <h2 class="prewrap">${esc(q.prompt)}</h2>
    ${q.options?.length ? q.options.map(o => `<label class="option"><input type="radio" name="answer" value="${esc(o)}" required ${r.feedback ? 'disabled' : ''} ${r.feedback?.answer === o ? 'checked' : ''}>${esc(o)}</label>`).join('')
      : `<div class="field"><label for="studio-response">Your answer</label><input id="studio-response" name="answer" required maxlength="300" value="${esc(r.feedback?.answer || '')}" ${r.feedback ? 'disabled' : ''}></div>`}
    ${r.feedback ? `<div class="feedback" role="status"><strong>${r.feedback.correct ? 'Correct' : 'Review the answer'}</strong>
      <p>${esc(q.answer)}</p><p>${esc(q.explanation)}</p></div><button type="button" class="button" data-studio-action="next">Continue</button>`
      : '<button class="button" type="submit">Check answer</button>'}
  </form>`;
}
function content(s, t) {
  const suggestions = recommendations(s);
  return `<div class="studio-modes" aria-label="Learning modes">
    ${modes.map(([id,label]) => `<button class="button ${t.mode === id ? '' : 'secondary'}" data-studio-mode="${id}" aria-pressed="${t.mode === id}">${label}</button>`).join('')}
  </div>
  <form id="studio-form" class="card panel stack">
    ${settings(s,t)}
    ${!isExercise(t.mode) ? `<div class="field"><label for="studio-text">${t.mode === 'conversation' ? 'Your message' : 'Your question or text'}</label>
      <textarea id="studio-text" rows="3" maxlength="1200" required placeholder="${esc(hints[t.mode])}">${esc(t.draft)}</textarea></div>
      <label class="option"><input type="checkbox" data-setting="research" ${t.research ? 'checked' : ''}> Include Wikipedia references</label>` : ''}
    <button class="button" type="submit" ${t.busy ? 'disabled' : ''}>${t.busy ? 'Working…' : isExercise(t.mode) ? 'Start session' : 'Send to tutor'}</button>
    <div role="status" class="subtle">${t.busy ? 'Tutor is preparing a response…' : ''}</div>
    ${t.error ? `<div class="error" role="alert">${esc(t.error)}</div>` : ''}
  </form>
  ${!isExercise(t.mode) ? `<div class="studio-suggestions"><strong>Try a prompt</strong><div class="actions">
    ${(prompts[t.mode] || []).map(p => `<button class="button secondary" data-studio-action="prompt" data-prompt="${esc(p)}">${esc(p)}</button>`).join('')}
    </div></div>` : ''}
  <section class="card panel studio-progress"><h2>Learning suggestions</h2>
    <label class="option"><input type="checkbox" data-setting="personalize" ${t.personalize ? 'checked' : ''}> Use this device’s progress</label>
    ${t.personalize ? (suggestions.length ? suggestions.map(r => `<button class="option" data-studio-action="recommend" data-topic="${esc(r.topic)}"><span><strong>${esc(r.topic)}</strong><br><small>${esc(r.label)}</small></span></button>`).join('') : '<p class="subtle">Complete a lesson or quiz to build suggestions.</p>') : ''}
  </section>
  ${exercise(t)}
  <div class="studio-history">
    <div class="section-head"><h2>Conversation</h2><button class="button secondary" data-studio-action="clear">Clear chat</button></div>
    <label class="option"><input type="checkbox" data-setting="persist" ${t.persist ? 'checked' : ''}> Save chat on this device</label>
    <p class="subtle">Chat stays in this session unless you choose to save it. Avoid entering personal information.</p>
    ${t.messages.length ? t.messages.map(message).join('') : '<p class="subtle">Your messages will appear here.</p>'}
  </div>`;
}
export function studioView() {
  return `${head('Learning tools', 'AI tutor', 'Learn, practise and review English with a patient teaching assistant.')}
    <div id="tutor-studio" class="content-width"></div>
    <p class="notice content-width">AI explanations can contain mistakes. When the AI service is unavailable, Wordwise uses its lesson and word collections.</p>`;
}

export function mountStudio(s) {
  const root = document.querySelector('#tutor-studio');
  if (!root) return;
  const t = getStudio(s);
  const draw = () => { if (root.isConnected) root.innerHTML = content(s,t); };
  const focusInput = () => root.querySelector('#studio-text')?.focus();
  async function ask(text, index = -1) {
    if (t.busy) return;
    const previousMessages = index < 0 ? t.messages : t.messages.slice(0,index);
    const old = index < 0 ? null : t.messages[index];
    const config = old?.config || { mode:t.mode, language:t.language, level:t.level,
      difficulty:t.difficulty, research:t.research };
    const version = ++t.version;
    t.busy = true; t.error = ''; draw();
    try {
      const data = await post('/tutor/teach', { ...config, text,
        previous:previousMessages.at(-1)?.lessons?.[0] || '',
        history:previousMessages.slice(-4).map(m => ({ question:m.text, answer:m.answer })),
        learningTopics:t.personalize ? recommendations(s).map(r => r.topic) : [] });
      if (version !== t.version) return;
      const entry = { ...data, text, config, modeLabel:modes.find(([id]) => id === config.mode)?.[1] || 'Tutor' };
      if (index < 0) t.messages.push(entry);
      else t.messages[index] = entry;
      t.messages = t.messages.slice(-20);
      if (index < 0) t.draft = '';
      save(t);
    } catch (e) {
      if (version === t.version) t.error = e.message || 'Please try again.';
    } finally {
      if (version === t.version) {
        t.busy = false; draw();
        if (!t.error) root.querySelector('.studio-turn:last-child')?.scrollIntoView({ block:'nearest' });
      }
    }
  }
  root.addEventListener('input', e => {
    if (e.target.id === 'studio-text') t.draft = e.target.value;
  });
  root.addEventListener('change', e => {
    const key = e.target.dataset.setting;
    if (!key) return;
    t[key] = e.target.type === 'checkbox' ? e.target.checked :
      ['level','count'].includes(key) ? +e.target.value : e.target.value;
    if (key === 'persist') {
      writeStore('tutorHistoryOptIn', t.persist);
      save(t);
    }
    if (key === 'personalize') draw();
  });
  root.addEventListener('submit', async e => {
    e.preventDefault();
    const form = e.target;
    if (form.id === 'studio-answer') {
      const r = t.exercise;
      if (!r || r.feedback) return;
      const q = r.questions[r.index], answer = new FormData(form).get('answer') || '';
      const normalize = value => String(value).toLowerCase().trim().replace(/[.!?]+$/g,'').replace(/\s+/g,' ');
      const correct = normalize(answer) === normalize(q.answer);
      if (correct) r.correct++;
      const item = r.topics[q.topic] || { correct:0, total:0 };
      item.total++; if (correct) item.correct++;
      r.topics[q.topic] = item;
      r.feedback = { correct, answer };
      draw();
      return;
    }
    if (form.id !== 'studio-form' || t.busy) return;
    if (isExercise(t.mode)) {
      t.busy = true; t.error = ''; draw();
      try {
        const data = await post('/tutor/exercises', { level:t.level, difficulty:t.difficulty, topic:t.topic, count:t.count });
        if (!data.questions.length) t.error = 'No exercises match these settings. Try Class-wise mix or All difficulties.';
        else t.exercise = { questions:data.questions, index:0, correct:0, topics:{}, feedback:null };
      } catch (err) { t.error = err.message || 'Could not start the session.'; }
      finally { t.busy = false; draw(); root.querySelector('#studio-answer')?.scrollIntoView({ block:'nearest' }); }
    } else if (t.draft.trim()) await ask(t.draft.trim());
  });
  root.addEventListener('click', async e => {
    const mode = e.target.closest('[data-studio-mode]');
    if (mode && !t.busy) {
      t.mode = mode.dataset.studioMode; t.error = ''; t.exercise = null; t.draft = '';
      if (isExercise(t.mode)) t.difficulty = 'All';
      if (!isExercise(t.mode) && t.difficulty === 'All') t.difficulty = 'Intermediate';
      draw(); return;
    }
    const btn = e.target.closest('[data-studio-action]');
    if (!btn) return;
    const action = btn.dataset.studioAction, index = +btn.dataset.index;
    if (action === 'prompt') { t.draft = btn.dataset.prompt; draw(); focusInput(); }
    if (action === 'recommend' && !t.busy) {
      t.mode = 'explain'; t.draft = btn.dataset.topic; t.error = ''; draw(); focusInput();
    }
    if (action === 'clear') {
      t.version++; t.busy = false; t.messages = []; t.error = ''; t.draft = ''; t.exercise = null;
      save(t); draw();
    }
    if (action === 'copy') {
      try { await navigator.clipboard.writeText(t.messages[index].answer); toast('Response copied'); }
      catch { toast('Copy is unavailable in this browser'); }
    }
    if (action === 'regenerate' && !t.busy && t.messages[index]) await ask(t.messages[index].text,index);
    if (action === 'next' && t.exercise?.feedback) {
      const r = t.exercise; r.index++; r.feedback = null;
      if (r.index === r.questions.length) {
        s.attempts.push({ correct:r.correct, total:r.questions.length, topics:r.topics, date:new Date().toISOString() });
        s.attempts = s.attempts.slice(-100); writeStore('attempts', s.attempts);
      }
      draw();
    }
    if (action === 'end-exercise') { t.exercise = null; draw(); }
  });
  draw();
}
