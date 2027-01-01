import {
  icon,
  esc,
  head,
  link,
  classOptions,
  readStore,
  errorBox,
} from './ui.js';

export function translator(s) {
  let d = s.translationDraft,
    history = s.saveHistory ? readStore('translations', []) : [];
  return `${head('Learning tools', 'Translator', 'Translate between Hindi and English, then explore the sentence structure.')}
  <div class="actions">${link('translation-bank', 'Browse sentence library', 'button secondary')}</div>
  <form id="translate-form" class="card panel content-width stack">
    <div class="form-grid">
      <div class="field"><label for="source">From</label><select id="source" name="source">
        <option value="hi" ${d.source === 'hi' ? 'selected' : ''}>Hindi</option><option value="en" ${d.source === 'en' ? 'selected' : ''}>English</option></select></div>
      <div class="field"><label for="target">To</label><select id="target" name="target">
        <option value="en" ${d.source === 'hi' ? 'selected' : ''}>English</option><option value="hi" ${d.source === 'en' ? 'selected' : ''}>Hindi</option></select></div>
    </div>
    <div class="field"><label for="translation-text">Text to translate</label><textarea id="translation-text" name="text" rows="5" maxlength="3000" required placeholder="मैं स्कूल जाता हूँ।">${esc(d.text)}</textarea></div>
    <div class="actions"><button class="button" type="submit">Translate ${icon('arrow', 17)}</button>
      <button class="button secondary" type="button" data-action="swap">${icon('swap', 17)} Swap languages</button></div>
    <div id="translation-result" class="result" aria-live="polite"></div>
    <div class="notice">Common phrases are available instantly. Other sentences use AI translation and may need review.</div>
  </form>
  <section class="content-width section"><h2>Translation history</h2>
    <label class="option"><input type="checkbox" id="history-opt" ${s.saveHistory ? 'checked' : ''}> Save history on this device</label>
    ${
      s.saveHistory
        ? `<div class="actions"><button class="button secondary" data-action="clear-history">Clear history</button></div>
      ${history.length ? history.map((h, i) => `<button class="option" data-action="restore-history" data-index="${i}"><span>${esc(h.text)}<br><small>${esc(h.result)}</small></span></button>`).join('') : '<p class="subtle">No saved translations yet.</p>'}`
        : '<p class="subtle">History is off. Your translations are not saved in this browser.</p>'
    }
  </section>`;
}
export function translationResult(data) {
  return `<div class="example"><strong>Translation</strong><p id="translated-text">${esc(data.translation)}</p></div>
    ${data.alternative ? `<div class="rule"><strong>Alternative phrasing</strong><p>${esc(data.alternative)}</p></div>` : ''}
    <div class="actions" style="margin-top:12px"><button type="button" class="button secondary" data-action="copy">${icon('copy', 17)} Copy translation</button></div>
    <div class="rule"><strong>Grammar note</strong><p>${esc(data.explanation)}</p></div>
    ${data.word_notes.length ? `<p style="margin-top:12px"><strong>Word meanings</strong></p><p>${data.word_notes.map(n => esc(n.word) + ' · ' + esc(n.meaning)).join(' &nbsp; / &nbsp; ')}</p>` : ''}
    <p class="subtle">Source · ${esc(data.provider)}</p>`;
}
export function tutor(s) {
  return `${head('Learning tools', 'AI tutor', 'Ask a grammar question and get a simple explanation with linked lessons.')}
    <form id="tutor-form" class="card panel content-width stack">
      <div class="form-grid"><div class="field"><label for="tutor-lang">Explanation language</label><select id="tutor-lang" name="language">
        <option value="en">English</option><option value="hi">हिंदी</option><option value="hinglish">Hinglish</option></select></div>
        <div class="field"><label for="tutor-class">Class</label><select id="tutor-class" name="level">${classOptions(s.level)}</select></div></div>
      <div class="field"><label for="tutor-question">Your question</label><textarea id="tutor-question" name="question" required minlength="2" maxlength="1200" rows="4" placeholder="What is a preposition?"></textarea></div>
      <label class="option"><input type="checkbox" name="research"> Include Wikipedia references</label>
      <div class="actions"><button class="button" type="submit">${icon('spark', 18)} Ask tutor</button>
        <button class="button secondary" type="button" data-action="clear-tutor">Clear conversation</button></div>
      <div class="notice">AI answers can contain mistakes. When no AI service is configured, the tutor searches the lesson library for a relevant explanation.</div>
      <div id="tutor-result" class="result" aria-live="polite"></div>
    </form>
    <section class="section content-width"><h2>Try a question</h2><div class="actions">
      ${['What is a noun?', 'Preposition kya hai?', 'वर्तमान काल', 'Explain passive voice'].map(q => `<button class="button secondary" data-action="sample-question" data-question="${esc(q)}">${esc(q)}</button>`).join('')}</div></section>`;
}
function formatTutor(value) {
  return esc(value)
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^\s*---+\s*$/gm, '')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/^\s*&gt;\s?/gm, '');
}

export function tutorResult(data, s) {
  return `<div class="example"><strong>Explanation</strong><p class="prewrap">${formatTutor(data.answer)}</p></div><p class="subtle">${esc(data.source)}</p>
    ${data.researchUnavailable ? '<p class="notice">Wikipedia is temporarily unavailable.</p>' : ''}
    ${(data.sources || []).length ? `<div class="rule"><strong>Wikipedia references</strong>
      ${data.sources.map(w => `<p><a class="text-link" href="${esc(w.url)}" target="_blank" rel="noreferrer">${esc(w.title)}</a></p>`).join('')}</div>` : ''}
    <div class="actions">${data.lessons
      .map(id => {
        let x = s.lessons.find(l => l.id === id);
        return x ? link('lesson/' + id, esc(x.name)) : '';
      })
      .join('')}</div>`;
}
export function dictionary(s, vocab = false) {
  let words = [
    'curious',
    'careful',
    'improve',
    'journey',
    'kind',
    'learn',
    'bright',
    'beautiful',
    'brave',
    'read',
    'write',
    'happy',
  ];
  return `${head('Learning tools', vocab ? 'Vocabulary' : 'Dictionary', vocab ? 'Explore useful words, meanings and examples.' : 'Look up pronunciation, meanings, examples and word forms.')}
    <form id="dictionary-form" class="card panel content-width stack">
      <div class="field"><label for="dictionary-word">English word</label><input id="dictionary-word" name="word" required maxlength="40" placeholder="Try curious"></div>
      <div class="actions"><button class="button" type="submit">${icon('search', 17)} Look up word</button></div>
      <div id="dictionary-result" class="result" aria-live="polite"></div>
    </form>
    ${vocab ? `<section class="section content-width"><h2>Word collection</h2>
      <form id="vocab-form" class="filters"><div class="field"><label for="vocab-query">Search words</label><input id="vocab-query" name="q" maxlength="40" placeholder="Try a word or Hindi meaning"></div>
      <button class="button" type="submit">Search collection</button></form>
      <div id="vocab-results" aria-live="polite"></div></section>` : ''}
    <section class="section"><div class="section-head"><div><h2>${vocab ? 'Try a word' : 'Try a word'}</h2><p>Explore a word from the learning collection.</p></div></div>
      <div class="actions">${words.map(w => `<button class="button secondary" data-action="lookup-word" data-word="${w}">${w}</button>`).join('')}</div></section>`;
}
export function dictionaryResult(data) {
  return `<div class="example"><h2>${esc(data.word)}</h2>
    <p>${esc(data.entries[0].phonetic)}</p>
    ${data.entries[0].audio ? `<button type="button" class="button secondary" data-action="audio" data-url="${esc(data.entries[0].audio)}">${icon('volume', 17)} Hear pronunciation</button>` : `<button type="button" class="button secondary" data-action="speak" data-word="${esc(data.word)}">${icon('volume', 17)} Hear pronunciation</button>`}
    ${data.hindi ? `<p><strong>Hindi</strong> · ${esc(data.hindi)}</p>` : ''}
    ${data.hinglish ? `<p><strong>Hinglish</strong> · ${esc(data.hinglish)}</p>` : ''}
    ${data.forms.length ? `<p><strong>Word forms</strong> · ${data.forms.map(esc).join(', ')}</p>` : ''}</div>
    ${data.entries
      .map(
        e => `<div class="rule"><strong>${esc(e.part)}</strong><p>${esc(e.definition)}</p>
      ${e.example ? `<p>“${esc(e.example)}”</p>` : ''}
      ${e.synonyms.length ? `<p>Synonyms · ${e.synonyms.map(esc).join(', ')}</p>` : ''}
      ${e.antonyms.length ? `<p>Antonyms · ${e.antonyms.map(esc).join(', ')}</p>` : ''}</div>`
      )
      .join('')}
    <p class="subtle">Source · ${esc(data.provider)}. Hindi and Hinglish meanings are available for starter words.</p>`;
}
export function quizSetup(s, test = false, topic = '') {
  return `${head('Learning tools', test ? 'Quizzes & tests' : 'Practice zone', test ? 'Build a class-wise or topic-wise test with instant feedback.' : 'Practise grammar with short exercises and explanations.')}
    <form id="quiz-form" class="card panel content-width stack">
      <div class="form-grid">
        <div class="field"><label for="quiz-level">Class</label><select id="quiz-level" name="level">${classOptions(s.level)}</select></div>
        <div class="field"><label for="quiz-difficulty">Difficulty</label><select id="quiz-difficulty" name="difficulty">
          <option>All</option><option>Beginner</option><option>Intermediate</option><option>Advanced</option></select></div>
      </div>
      <div class="field"><label for="quiz-topic">Topic</label><select id="quiz-topic" name="topic"><option value="">Class-wise questions</option>
        ${s.lessons.map(l => `<option value="${esc(l.name)}" ${topic === l.name ? 'selected' : ''}>${esc(l.name)}</option>`).join('')}</select></div>
      <div class="field"><label for="quiz-count">Number of questions</label><select id="quiz-count" name="count"><option>5</option><option>10</option><option>15</option><option>20</option></select></div>
      <button class="button" type="submit">Start ${test ? 'test' : 'practice'} ${icon('arrow', 17)}</button>
      <div id="quiz-error" aria-live="polite"></div>
    </form><div id="quiz-session" class="content-width" aria-live="polite"></div>`;
}
export function quizQuestion(run) {
  if (run.index >= run.questions.length) {
    return `<div class="card panel"><div class="eyebrow">Session complete</div><h2>Score · ${run.correct} / ${run.questions.length}</h2>
      <p>Your score has been saved in this browser.</p><div class="actions"><button class="button" data-action="restart-quiz">Set up another session</button>${link('progress', 'View progress', 'button secondary', 'chart')}</div></div>`;
  }
  let q = run.questions[run.index],
    options = run.options || q.options || [];
  let response = '';
  if (q.type === 'match') {
    let pairs = Object.entries(q.pairs);
    response = pairs
      .map(
        (
          [left],
          i
        ) => `<div class="field"><label for="match-${i}">${esc(left)}</label><select id="match-${i}" name="match-${i}" required><option value="">Choose a match</option>
      ${[...pairs]
        .reverse()
        .map(([, right]) => `<option>${esc(right)}</option>`)
        .join('')}</select></div>`
      )
      .join('');
  } else if (options.length) {
    response = options
      .map(
        (o, i) =>
          `<label class="option"><input type="radio" name="answer" value="${esc(o)}" required> ${esc(o)}</label>`
      )
      .join('');
  } else
    response =
      '<div class="field"><label for="quiz-answer">Your answer</label><input id="quiz-answer" name="answer" required maxlength="300"></div>';
  return `<form id="answer-form" class="card panel stack">
    <div class="tag-row"><span class="pill">Question ${run.index + 1} of ${run.questions.length}</span><span class="tag">${esc(q.type)}</span><span class="tag">${esc(q.topic)}</span></div>
    <h2>${esc(q.prompt)}</h2><div>${response}</div>
    <button class="button" type="submit">Check answer ${icon('check', 17)}</button>
  </form>`;
}
