import {
  api,
  post,
  esc,
  icon,
  readStore,
  writeStore,
  removeStore,
  toast,
  errorBox,
  lessonCard,
} from './ui.js';
import * as views from './views.js';
import * as tools from './tools.js';

const state = {
  lessons: [],
  level: Math.min(10, Math.max(1, +readStore('level', 5) || 5)),
  theme: readStore('theme', 'light'),
  language: readStore('language', 'en'),
  completed: readStore('completed', []),
  attempts: readStore('attempts', []),
  saveHistory: readStore('saveHistory', false),
  translationDraft: { source: 'hi', text: '' },
  quiz: null,
};
const main = document.querySelector('#main');
let current = { route: 'home', params: new URLSearchParams() },
  searchTimer,
  searchVersion = 0;
document.documentElement.dataset.theme = state.theme;

function parseRoute() {
  let raw = location.hash.replace(/^#\/?/, '') || 'home';
  let [path, query = ''] = raw.split('?'),
    [route, id] = path.split('/');
  return {
    route: route || 'home',
    id: id ? decodeURIComponent(id) : '',
    params: new URLSearchParams(query),
  };
}
function shell() {
  document.querySelector('#sidebar').innerHTML = views.sidebar(
    state,
    current.route
  );
  document.querySelector('#topbar').innerHTML = views.topbar(
    state,
    current.route
  );
  document.querySelector('#footer').innerHTML =
    '<span>© Wordwise Learning Studio</span><div><a href="#/about">About</a><a href="#/contact">Contact</a><a href="#/privacy">Privacy</a></div>';
}
function render(scroll = true) {
  current = parseRoute();
  document.body.classList.remove('drawer-open');
  shell();
  let { route, params, id } = current;
  let html;
  switch (route) {
    case 'home':
      html = views.home(state);
      break;
    case 'library':
      html = views.library(state, params);
      break;
    case 'writing':
      html = views.library(state, params, true);
      break;
    case 'classes':
      html = views.classes(state);
      break;
    case 'lesson':
      html = views.lessonView(state, id);
      break;
    case 'translate':
      html = tools.translator(state);
      break;
    case 'tutor':
      html = tools.tutor(state);
      break;
    case 'dictionary':
      html = tools.dictionary(state);
      break;
    case 'vocabulary':
      html = tools.dictionary(state, true);
      break;
    case 'practice':
    case 'tests':
      html = tools.quizSetup(
        state,
        route === 'tests',
        params.get('topic') || ''
      );
      break;
    case 'progress':
      html = views.progress(state);
      break;
    case 'about':
    case 'contact':
    case 'privacy':
      html = views.information(route);
      break;
    default:
      html = views.information('about');
  }
  main.innerHTML = html;
  document.title = (views.routeNames[route] || 'Home') + ' | Wordwise';
  if (route === 'library' || route === 'writing')
    loadLibrary(params, route === 'writing');
  if (scroll) window.scrollTo({ top: 0, behavior: 'instant' });
}
async function loadLibrary(params, writing) {
  const el = document.querySelector('#lesson-results');
  if (!el) return;
  let p = new URLSearchParams(params);
  if (writing) p.set('category', 'Writing skills');
  try {
    let data = await api('/lessons?' + p.toString());
    if (!el.isConnected) return;
    el.className = '';
    el.innerHTML = data.length
      ? '<div class="section-head"><p>' +
        data.length +
        ' lessons found</p></div><div class="lesson-grid">' +
        data.map(x => lessonCard(x, state.completed)).join('') +
        '</div>'
      : '<div class="notice">No lessons found. Try another word or clear the filters.</div>';
  } catch (e) {
    if (el.isConnected) el.innerHTML = errorBox(e);
  }
}
function navigate(route) {
  if (location.hash === '#/' + route) render();
  else location.hash = '/' + route;
}
function closeSuggestions() {
  let el = document.querySelector('#suggestions');
  if (el) {
    el.hidden = true;
    el.innerHTML = '';
  }
}
async function suggest(input) {
  let q = input.value.trim(),
    version = ++searchVersion,
    el = document.querySelector('#suggestions');
  if (!q) {
    closeSuggestions();
    return;
  }
  try {
    let list = await api('/suggestions?q=' + encodeURIComponent(q));
    if (
      version !== searchVersion ||
      !el?.isConnected ||
      document.activeElement !== input
    )
      return;
    el.innerHTML =
      list
        .map(
          x =>
            `<a href="#/lesson/${encodeURIComponent(x.id)}">${esc(x.name)}<small>${esc(x.category)}</small></a>`
        )
        .join('') +
      `<a href="#/library?q=${encodeURIComponent(q)}">See all results for “${esc(q)}”</a>`;
    el.hidden = false;
  } catch {
    closeSuggestions();
  }
}
async function runForm(form, resultId, fn) {
  const result = document.querySelector(resultId),
    btn = form.querySelector('[type=submit]');
  if (!result) return;
  result.innerHTML = '<p class="subtle">Working…</p>';
  if (btn) btn.disabled = true;
  try {
    await fn(result);
  } catch (e) {
    if (result.isConnected) result.innerHTML = errorBox(e);
  } finally {
    if (btn) btn.disabled = false;
  }
}
const values = form => Object.fromEntries(new FormData(form));
function normal(text) {
  return String(text)
    .toLocaleLowerCase()
    .trim()
    .replace(/[\s\p{P}\p{S}]+/gu, ' ')
    .trim();
}
function saveQuiz() {
  let r = state.quiz;
  if (!r || r.saved) return;
  r.saved = true;
  state.attempts.push({
    correct: r.correct,
    total: r.questions.length,
    date: new Date().toISOString(),
  });
  state.attempts = state.attempts.slice(-100);
  writeStore('attempts', state.attempts);
}
function showQuiz() {
  let el = document.querySelector('#quiz-session');
  if (el && state.quiz) {
    el.innerHTML = tools.quizQuestion(state.quiz);
    el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
}
document.addEventListener('submit', async event => {
  let form = event.target,
    id = form.id;
  if (!id) return;
  if (id === 'global-search') {
    event.preventDefault();
    let q = values(form).q.trim();
    closeSuggestions();
    navigate('library?q=' + encodeURIComponent(q));
    return;
  }
  if (id === 'library-filters') {
    event.preventDefault();
    let v = values(form),
      p = new URLSearchParams();
    for (let [k, val] of Object.entries(v))
      if (val && val !== '0') p.set(k, val);
    navigate(current.route + (p.size ? '?' + p : ''));
    return;
  }
  if (id === 'translate-form') {
    event.preventDefault();
    let v = values(form);
    state.translationDraft = { source: v.source, text: v.text };
    await runForm(form, '#translation-result', async el => {
      let data = await post('/translate', v);
      if (!el.isConnected) return;
      el.innerHTML = tools.translationResult(data);
      if (state.saveHistory) {
        let h = readStore('translations', []);
        h.unshift({ text: v.text, source: v.source, result: data.translation });
        writeStore('translations', h.slice(0, 20));
      }
    });
    return;
  }
  if (id === 'tutor-form') {
    event.preventDefault();
    let v = values(form);
    await runForm(form, '#tutor-result', async el => {
      let data = await post('/tutor', {
        question: v.question,
        language: v.language,
        class_level: +v.level,
      });
      if (el.isConnected) el.innerHTML = tools.tutorResult(data, state);
    });
    return;
  }
  if (id === 'dictionary-form') {
    event.preventDefault();
    let v = values(form);
    await runForm(form, '#dictionary-result', async el => {
      let data = await api('/dictionary/' + encodeURIComponent(v.word.trim()));
      if (el.isConnected) el.innerHTML = tools.dictionaryResult(data);
    });
    return;
  }
  if (id === 'quiz-form') {
    event.preventDefault();
    let v = values(form);
    await runForm(form, '#quiz-error', async el => {
      let data = await post('/quiz', {
        class_level: +v.level,
        topic: v.topic,
        difficulty: v.difficulty,
        count: +v.count,
      });
      if (!el.isConnected) return;
      if (!data.questions.length)
        throw Error(
          'No questions match these filters. Try another class, topic or difficulty.'
        );
      el.innerHTML = '';
      state.quiz = {
        questions: data.questions,
        index: 0,
        correct: 0,
        saved: false,
        answered: false,
      };
      showQuiz();
    });
    return;
  }
  if (id === 'answer-form') {
    event.preventDefault();
    let r = state.quiz;
    if (!r || r.answered) return;
    let q = r.questions[r.index],
      v = values(form),
      correct;
    if (q.type === 'match')
      correct = Object.entries(q.pairs).every(
        ([, right], i) => v['match-' + i] === right
      );
    else correct = normal(v.answer) === normal(q.answer);
    r.answered = true;
    if (correct) r.correct++;
    let answer =
      q.type === 'match'
        ? Object.entries(q.pairs)
            .map(([a, b]) => a + ' → ' + b)
            .join('\n')
        : q.answer;
    form
      .querySelectorAll('input,select,button')
      .forEach(el => (el.disabled = true));
    form.insertAdjacentHTML(
      'beforeend',
      `<div class="feedback"><strong>${correct ? 'Correct' : 'Check the answer'}</strong><p>${esc(answer)}</p><p>${esc(q.explanation)}</p></div>
      ${q.type === 'translation' && !correct ? '<button type="button" class="button secondary" data-action="accept-translation">My translation has the same meaning</button>' : ''}
      <button type="button" class="button" data-action="next-question">Continue ${icon('arrow', 17)}</button>`
    );
    return;
  }
  if (id === 'contact-form') {
    event.preventDefault();
    let v = values(form);
    await runForm(form, '#contact-result', async el => {
      await post('/feedback', { message: v.message });
      if (el.isConnected) {
        el.innerHTML =
          '<div class="feedback">Thank you. Your feedback was saved for the site operator.</div>';
        form.reset();
      }
    });
  }
});
document.addEventListener('click', async event => {
  let btn = event.target.closest('[data-action]');
  if (!btn) {
    if (event.target.closest('a')) closeSuggestions();
    return;
  }
  let action = btn.dataset.action;
  switch (action) {
    case 'menu':
      document.body.classList.toggle('drawer-open');
      break;
    case 'theme':
      state.theme = state.theme === 'dark' ? 'light' : 'dark';
      document.documentElement.dataset.theme = state.theme;
      writeStore('theme', state.theme);
      document.querySelector('#topbar').innerHTML = views.topbar(
        state,
        current.route
      );
      break;
    case 'language':
      state.language = btn.dataset.value;
      writeStore('language', state.language);
      render(false);
      break;
    case 'complete': {
      let id = btn.dataset.id;
      state.completed = state.completed.includes(id)
        ? state.completed.filter(x => x !== id)
        : [...state.completed, id];
      writeStore('completed', state.completed);
      render(false);
      toast('Progress updated');
      break;
    }
    case 'lesson-answer': {
      let el = document.querySelector('#lesson-feedback'),
        ok = btn.dataset.correct === 'true';
      el.innerHTML =
        '<div class="feedback">' +
        (ok
          ? 'Correct. The example follows the rule.'
          : 'Try again. Review the rule above.') +
        '</div>';
      break;
    }
    case 'swap': {
      let form = document.querySelector('#translate-form'),
        v = values(form);
      let translated =
        document.querySelector('#translated-text')?.textContent || v.text;
      state.translationDraft = {
        source: v.source === 'hi' ? 'en' : 'hi',
        text: translated,
      };
      render(false);
      break;
    }
    case 'clear-history':
      removeStore('translations');
      render(false);
      toast('History cleared');
      break;
    case 'restore-history': {
      let h = readStore('translations', [])[+btn.dataset.index];
      if (h) {
        state.translationDraft = { source: h.source, text: h.text };
        render(false);
      }
      break;
    }
    case 'copy': {
      let t = document.querySelector('#translated-text')?.textContent;
      try {
        await navigator.clipboard.writeText(t);
        toast('Translation copied');
      } catch {
        toast('Copy unavailable in this browser context');
      }
      break;
    }
    case 'sample-question':
      document.querySelector('#tutor-question').value = btn.dataset.question;
      document.querySelector('#tutor-question').focus();
      break;
    case 'lookup-word':
      document.querySelector('#dictionary-word').value = btn.dataset.word;
      document.querySelector('#dictionary-form').requestSubmit();
      break;
    case 'speak': {
      if (!('speechSynthesis' in window)) {
        toast('Speech is unavailable in this browser');
        break;
      }
      let speech = new SpeechSynthesisUtterance(btn.dataset.word);
      speech.lang = 'en-IN';
      window.speechSynthesis.speak(speech);
      break;
    }
    case 'audio': {
      try {
        await new Audio(btn.dataset.url).play();
      } catch {
        toast('Pronunciation audio is unavailable');
      }
      break;
    }
    case 'accept-translation': {
      let r = state.quiz;
      if (r?.answered) {
        r.correct++;
        btn.disabled = true;
        toast('Answer counted as correct');
      }
      break;
    }
    case 'next-question': {
      let r = state.quiz;
      if (!r?.answered) break;
      r.index++;
      r.answered = false;
      if (r.index === r.questions.length) saveQuiz();
      showQuiz();
      break;
    }
    case 'restart-quiz':
      state.quiz = null;
      document.querySelector('#quiz-session').innerHTML = '';
      document.querySelector('#quiz-form').scrollIntoView();
      break;
    case 'reset-progress':
      if (confirm('Clear lesson completion and quiz scores on this device?')) {
        state.completed = [];
        state.attempts = [];
        writeStore('completed', []);
        writeStore('attempts', []);
        render(false);
        toast('Progress cleared');
      }
      break;
    case 'clear-local':
      if (confirm('Clear all Wordwise data saved on this device?')) {
        [
          'level',
          'theme',
          'language',
          'completed',
          'attempts',
          'saveHistory',
          'translations',
        ].forEach(removeStore);
        location.hash = '/home';
        location.reload();
      }
      break;
  }
});
document.addEventListener('input', event => {
  if (event.target.id === 'search-input') {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => suggest(event.target), 180);
  }
});
document.addEventListener('change', event => {
  let el = event.target;
  if (el.id === 'preferred-class') {
    state.level = +el.value;
    writeStore('level', state.level);
    if (current.route === 'home') render(false);
    else toast('Preferred class saved');
  }
  if (el.id === 'history-opt') {
    state.saveHistory = el.checked;
    writeStore('saveHistory', el.checked);
    if (!el.checked) removeStore('translations');
    render(false);
  }
  if (el.id === 'source' || el.id === 'target') {
    let form = document.querySelector('#translate-form');
    if (el.id === 'source')
      form.querySelector('#target').value = el.value === 'hi' ? 'en' : 'hi';
    else form.querySelector('#source').value = el.value === 'hi' ? 'en' : 'hi';
    state.translationDraft = {
      source: form.querySelector('#source').value,
      text: form.querySelector('#translation-text').value,
    };
  }
});
document.addEventListener('keydown', event => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    document.querySelector('#search-input')?.focus();
  }
  if (event.key === 'Escape') {
    closeSuggestions();
    document.body.classList.remove('drawer-open');
  }
});
document
  .querySelector('#drawer-shade')
  .addEventListener('click', () =>
    document.body.classList.remove('drawer-open')
  );
window.addEventListener('hashchange', () => {
  if (location.hash === '#main') return;
  render();
});
async function start() {
  try {
    state.lessons = await api('/lessons');
    render();
  } catch (e) {
    main.innerHTML =
      errorBox(e) +
      '<button class="button" id="retry">Retry connection</button>';
    document.querySelector('#retry').onclick = start;
  }
}
start();

// PWA installation
let deferredInstallPrompt = null;

window.addEventListener("beforeinstallprompt", event => {
  event.preventDefault();
  deferredInstallPrompt = event;

  const button = document.getElementById("install-app");
  if (button) button.hidden = false;
});

document.addEventListener("click", async event => {
  const button = event.target.closest("#install-app");
  if (!button) return;

  if (!deferredInstallPrompt) return;

  button.disabled = true;

  try {
    await deferredInstallPrompt.prompt();
    await deferredInstallPrompt.userChoice;
  } catch (error) {
    console.error("Installation failed:", error);
  } finally {
    deferredInstallPrompt = null;
    button.hidden = true;
    button.disabled = false;
  }
});

window.addEventListener("appinstalled", () => {
  deferredInstallPrompt = null;
  const button = document.getElementById("install-app");
  if (button) button.hidden = true;
});
