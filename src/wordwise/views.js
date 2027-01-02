import { socialLinks } from './creator.js';
import {
  icon,
  esc,
  link,
  tile,
  head,
  classOptions,
  categories,
  categoryStyle,
  lessonCard,
} from './ui.js';
export const navGroups = [
  [
    'Workspace',
    [
      ['home', 'home', 'Home'],
      ['library', 'book', 'Grammar library'],
      ['classes', 'graduation', 'Class explorer'],
      ['writing', 'pen', 'Writing skills'],
    ],
  ],
  [
    'Learning tools',
    [
      ['translate', 'translate', 'Translator'],
      ['tutor', 'spark', 'AI tutor'],
      ['dictionary', 'dictionary', 'Dictionary'],
      ['vocabulary', 'type', 'Vocabulary'],
      ['encyclopedia', 'book', 'Encyclopedia'],
      ['practice', 'target', 'Practice zone'],
      ['tests', 'quiz', 'Quizzes & tests'],
    ],
  ],
];
export const routeNames = {
  home: 'Home',
  library: 'Grammar library',
  classes: 'Class explorer',
  writing: 'Writing skills',
  translate: 'Translator',
  tutor: 'AI tutor',
  dictionary: 'Dictionary',
  vocabulary: 'Vocabulary',
  encyclopedia: 'Encyclopedia',
  'translation-bank': 'Sentence library',
  'writing-studio': 'Letter studio',
  practice: 'Practice zone',
  tests: 'Quizzes & tests',
  progress: 'My progress',
  lesson: 'Grammar lesson',
  about: 'About us',
  contact: 'Contact',
  privacy: 'Privacy policy',
};
export function sidebar(s, route) {
  let groups = navGroups
    .map(
      ([
        label,
        items,
      ]) => `<div class="nav-group"><div class="nav-label">${label}</div>
    ${items.map(([r, i, n]) => `<a href="#/${r}" class="nav-link ${route === r ? 'active' : ''}" ${route === r ? 'aria-current="page"' : ''}>${icon(i, 19)}${n}</a>`).join('')}</div>`
    )
    .join('');
  let pct = Math.round(
    (s.completed.length / Math.max(s.lessons.length, 1)) * 100
  );
  return `<a class="brand" href="#/home"><img src="./wordwise/mark.svg" alt=""><div><div class="brand-name">Wordwise</div><div class="brand-caption">LEARNING STUDIO</div></div></a>
    ${groups}<div class="side-bottom">
      <a href="#/progress" class="nav-link ${route === 'progress' ? 'active' : ''}">${icon('chart', 19)}My progress</a>
      <div class="progress-box"><strong>Learning progress</strong><p>${s.completed.length} of ${s.lessons.length} lessons completed</p>
      <div class="progress-track" role="progressbar" aria-label="Lessons completed" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><div class="progress-fill" style="width:${pct}%"></div></div></div>
    </div>`;
}
export function topbar(s, route) {
  return `<button class="icon-button mobile-menu" data-action="menu" aria-label="Open navigation">${icon('menu')}</button>
  <div class="crumb"><span>Workspace</span><span> / </span><b>${esc(routeNames[route] || 'Home')}</b></div>
  <div class="top-actions">
    <div class="search-wrap"><form id="global-search" class="search-field" role="search">${icon('search', 19)}
      <input id="search-input" name="q" aria-label="Search grammar in English, Hindi or Hinglish" placeholder="Search grammar topicsâ€¦" autocomplete="off" maxlength="160">
      <kbd>Ctrl K</kbd></form><div class="suggestions" id="suggestions" hidden></div>
    </div>
    <label class="class-select">${icon('graduation', 19)}<select id="preferred-class" aria-label="Preferred class">${classOptions(s.level)}</select></label>
    <button class="button install-app" id="install-app" type="button" hidden>Install App</button>
    <button class="icon-button" data-action="theme" aria-label="Switch to ${s.theme === 'dark' ? 'light' : 'dark'} mode">${icon(s.theme === 'dark' ? 'sun' : 'moon', 19)}</button>
  </div>`;
}
export function home(s, opening = false) {
  let tools = [
    [
      'translate',
      'translate',
      'mint',
      'Translator',
      'Translate between Hindi and English.',
    ],
    [
      'tutor',
      'spark',
      'peach',
      'AI tutor',
      'Get a simple explanation of grammar.',
    ],
    [
      'practice',
      'target',
      'yellow',
      'Practice zone',
      'Build confidence with quick exercises.',
    ],
  ];
  let libs = [
    'Parts of speech',
    'Tenses',
    'Sentence structure',
    'Writing skills',
  ];
  return `<section class="hero" aria-labelledby="hero-title">
    <div class="hero-copy"><div class="eyebrow">${icon('spark', 16)} YOUR LEARNING STUDIO</div>
      <h1 id="hero-title">English, made clear.</h1>
      <p>Explore a growing English learning library for Classes 1–10. Study grammar, practise writing and discover Hindi–English translations.</p>
      <div class="hero-actions">${link('library', 'Explore grammar', 'button', 'arrow')}${link('classes', 'Browse classes', 'text-link', '')}</div>
      <div class="creator-signature ${opening ? 'is-opening' : ''}">
        <span class="signature-brand">Wordwise</span>
        <span class="signature-by">by</span>
        <a class="signature-handle" href="https://www.instagram.com/x.ansh.u/" target="_blank" rel="noopener noreferrer" aria-label="@x.ansh.u on Instagram (opens in a new tab)">@x.ansh.u</a>
      </div>
    </div><img class="hero-art" src="./wordwise/hero.svg" alt="" aria-hidden="true">
  </section>
  <section class="section"><div class="section-head"><div><h2>Quick tools</h2><p>Pick a tool for your next learning session.</p></div></div>
    <div class="tool-grid">${tools.map(([r, i, t, n, d]) => `<a class="card tool-card" href="#/${r}"><div class="card-top">${tile(i, t)}<span class="card-arrow">${icon('diagonal', 18)}</span></div><h3>${n}</h3><p>${d}</p></a>`).join('')}</div>
  </section>
  <section class="section"><div class="section-head"><div><h2>Explore the library</h2><p>Browse lessons by grammar topic.</p></div>${link('library', 'View all')}</div>
    <div class="library-grid">${libs
      .map(c => {
        let [i, t] = categoryStyle[c];
        let count = s.lessons.filter(x => x.category === c).length;
        return `<a class="card library-card" href="#/library?category=${encodeURIComponent(c)}">${tile(i, t)}<span class="card-arrow">${icon('diagonal', 16)}</span><h3>${esc(c)}</h3><p>${count} lessons</p></a>`;
      })
      .join('')}</div>
  </section>
  <section class="section"><div class="section-head"><div><h2>Study resources</h2><p>Explore the learning tools at your own pace.</p></div></div>
    <div class="tool-grid">
      ${[
        ['translation-bank', 'translate', 'mint', 'Sentence library', 'Browse bilingual teaching examples by topic.'],
        ['vocabulary', 'type', 'peach', 'Vocabulary', 'Explore words, meanings and examples.'],
        ['writing-studio', 'pen', 'yellow', 'Letter studio', 'Plan and draft letters step by step.'],
        ['encyclopedia', 'book', 'blue', 'Encyclopedia', 'Find background information on school topics.'],
      ].map(([r,i,t,n,d]) => `<a class="card tool-card" href="#/${r}"><div class="card-top">${tile(i,t)}<span class="card-arrow">${icon('diagonal',18)}</span></div><h3>${n}</h3><p>${d}</p></a>`).join('')}
    </div></section>
  <section class="section"><div class="section-head"><div><h2>For your class</h2><p>Suggested lessons for Class ${s.level}.</p></div>${link('classes', 'All classes')}</div>
    <div class="lesson-grid">${s.lessons
      .filter(x => x.class_level === s.level)
      .slice(0, 3)
      .map(x => lessonCard(x, s.completed))
      .join('')}</div></section>`;
}
export function library(s, params, writing = false) {
  let q = params.get('q') || '',
    cat = writing ? 'Writing skills' : params.get('category') || '',
    level = +params.get('level') || 0;
  return `${head('Learning library', writing ? 'Writing skills' : 'Grammar library', writing ? 'Learn how to plan and structure different kinds of writing.' : 'Find a lesson in English, Hindi or Hinglish. Filter by class or topic.')}
  ${writing ? `<div class="card panel section"><h2>Letter studio</h2><p>Build a friendly letter, formal request or letter to the editor step by step.</p>${link('writing-studio', 'Open letter studio', 'button secondary')}</div>` : ''}
  <form id="library-filters" class="filters">
    <div class="field"><label for="lesson-query">Search lessons</label><input id="lesson-query" name="q" value="${esc(q)}" placeholder="Try Sangya or present tense"></div>
    ${writing ? '' : `<div class="field"><label for="category">Topic</label><select id="category" name="category"><option value="">All topics</option>${categories.map(c => `<option ${c === cat ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></div>`}
    <div class="field"><label for="level-filter">Class</label><select id="level-filter" name="level">${classOptions(level, true)}</select></div>
    <button class="button" type="submit">Find lessons ${icon('search', 17)}</button>
  </form>
  <div id="lesson-results" class="loading" data-category="${esc(cat)}">Loading lessonsâ€¦</div>`;
}
export function classes(s) {
  return `${head('Class explorer', 'Classes 1â€“10', 'Choose a class to explore its suggested grammar and writing lessons.')}
  <div class="class-grid">${Array.from({ length: 10 }, (_, i) => {
    let n = i + 1;
    let count = s.lessons.filter(x => x.class_level === n).length;
    return `<a href="#/library?level=${n}" class="card class-card"><div class="eyebrow" style="justify-content:center">Class</div><div class="class-number">${n}</div><p>${count} lessons</p></a>`;
  }).join('')}</div>
  <div class="notice section">Class placement is a suggested learning sequence. Schools may teach topics in a different order.</div>`;
}
export function lessonView(s, id) {
  let x = s.lessons.find(l => l.id === id);
  if (!x)
    return `${head('Library', 'Lesson not found', 'This lesson may have moved.')}${link('library', 'Return to library')}`;
  let lang = s.language,
    done = s.completed.includes(id),
    related = x.related
      .map(i => s.lessons.find(l => l.id === i))
      .filter(Boolean);
  let prereq = x.prerequisites
    .map(i => s.lessons.find(l => l.id === i))
    .filter(Boolean);
  return `<div class="content-width">
    ${link('library', 'Back to library', 'text-link', '')}
    <div class="page-head section"><div class="tag-row"><span class="pill">Class ${x.class_level}</span><span class="tag">${esc(x.difficulty)}</span><span class="tag">${esc(x.category)}</span></div>
      <h1 style="margin-top:12px">${esc(x.name)}</h1></div>
    <div class="segment" aria-label="Explanation language">${[
      ['en', 'English'],
      ['hi', 'à¤¹à¤¿à¤‚à¤¦à¥€'],
      ['hinglish', 'Hinglish'],
    ]
      .map(
        ([k, n]) =>
          `<button data-action="language" data-value="${k}" class="${lang === k ? 'selected' : ''}" aria-pressed="${lang === k}">${n}</button>`
      )
      .join('')}</div>
    <section class="card panel section"><h2>Explanation</h2>
      ${!x.definitions[lang] ? '<p class="subtle">This lesson is currently available in English and Hindi.</p>' : ''}
      <p lang="${lang === 'hi' ? 'hi' : 'en'}">${esc(x.definitions[lang] || x.definitions.en)}</p>
      <div class="rule"><strong>Rule and structure</strong><p lang="${lang === 'hi' ? 'hi' : 'en'}">${esc(x.rules?.[lang] || x.rule)}</p></div></section>
    <section class="card panel"><h2>Examples</h2><div class="example"><strong>Correct usage</strong><p>${esc(x.example)}</p></div>
      ${x.common_mistake ? `<div class="example wrong"><strong>Common mistake</strong><p>${esc(x.common_mistake)}</p></div>` : ''}
      <p class="subtle">${esc(x.explanation)}</p></section>
    ${x.common_mistake ? `<section class="card panel"><h2>Check your understanding</h2><p>Which example follows the rule?</p>
      <button class="option" data-action="lesson-answer" data-correct="false">${esc(x.common_mistake)}</button>
      <button class="option" data-action="lesson-answer" data-correct="true">${esc(x.example)}</button><div id="lesson-feedback" aria-live="polite"></div>
    </section>` : `<section class="card panel"><h2>Try it yourself</h2><p>Write your own example using the rule above, then practise this topic.</p></section>`}
    <div class="actions"><button class="button" data-action="complete" data-id="${esc(id)}">${icon('check', 18)} ${done ? 'Completed Â· undo' : 'Mark lesson complete'}</button>
      ${link('practice?topic=' + encodeURIComponent(x.name), 'Practise this topic', 'button secondary', 'target')}</div>
    ${prereq.length ? `<section class="section"><h2>Before this lesson</h2><div class="actions">${prereq.map(l => link('lesson/' + l.id, esc(l.name), 'text-link', '')).join('')}</div></section>` : ''}
    ${related.length ? `<section class="section"><div class="section-head"><h2>Related lessons</h2></div><div class="lesson-grid">${related.map(l => lessonCard(l, s.completed)).join('')}</div></section>` : ''}
  </div>`;
}
export function progress(s) {
  let done = s.lessons.filter(x => s.completed.includes(x.id)),
    attempts = s.attempts;
  let correct = attempts.reduce((a, b) => a + b.correct, 0),
    total = attempts.reduce((a, b) => a + b.total, 0);
  return `${head('Your workspace', 'My progress', 'Your learning progress is saved in this browser.')}
    <div class="stat-grid"><div class="card stat"><b>${done.length}</b>Lessons completed</div><div class="card stat"><b>${attempts.length}</b>Practice sessions</div><div class="card stat"><b>${total ? Math.round((correct / total) * 100) + '%' : 'â€”'}</b>Accuracy</div></div>
    <section class="section"><div class="section-head"><h2>Completed lessons</h2></div>
      ${done.length ? `<div class="lesson-grid">${done.map(x => lessonCard(x, s.completed)).join('')}</div>` : '<div class="notice">Complete a lesson to see it here.</div>'}</section>
    <section class="section"><button class="button secondary" data-action="reset-progress">Clear local progress</button></section>`;
}
export function information(route) {
  if (route === 'about')
    return `${head('Wordwise', 'About us', 'A learning workspace for English grammar and Hindiâ€“English practice.')}
    <div class="card panel content-width creator-card"><h2>Creator</h2><p>Wordwise Learning Studio was created by Anshu Sengar to make English grammar and Hindi–English learning more approachable for school students.</p><p>Find Anshu on Instagram, GitHub and LinkedIn.</p>${socialLinks()}</div><div class="card panel content-width"><h2>Learning approach</h2><p>Wordwise brings together short lessons, examples and practice for students in Classes 1â€“10. Explanations are available in English, Hindi and Hinglish.</p>
    <p>Class assignments are suggested learning levels. Teachers can adapt the sequence to their school curriculum.</p>
    <p>Curriculum reference points include <a class="text-link" href="https://ncert.nic.in/pdf/publication/otherpublications/tilops101.pdf" target="_blank" rel="noreferrer">NCERT learning outcomes</a> and <a class="text-link" href="https://cbseacademic.nic.in/curriculum_2027.html" target="_blank" rel="noreferrer">CBSE curriculum</a>.</p></div>`;
  if (route === 'contact')
    return `${head('Wordwise', 'Contact', 'Send feedback about a lesson or learning tool.')}
    <form id="contact-form" class="card panel content-width stack"><div class="field"><label for="feedback-text">Your feedback</label><textarea id="feedback-text" name="message" rows="5" required minlength="5" maxlength="1200" placeholder="Describe the issue without sharing personal information."></textarea></div>
      <button class="button" type="submit">Send feedback ${icon('mail', 17)}</button><div id="contact-result" aria-live="polite"></div></form>`;
  return `${head('Wordwise', 'Privacy policy', 'How this learning workspace handles information.')}
    <div class="card panel content-width"><h2>Browser storage</h2><p>Class preference, theme, lesson completion and quiz scores are stored on this device. Translation history is off by default and can be enabled or cleared in the translator.</p>
    <h2 style="margin-top:20px">External services</h2><p>Tutor questions, letter details and translation text may be sent to the configured AI provider. Translation text may also be sent to MyMemory. Dictionary words may be sent to the Free Dictionary API. Encyclopedia searches and optional tutor research are sent to Wikipedia. Avoid entering personal information. AI responses may contain mistakes.</p>
    <h2 style="margin-top:20px">Service records</h2><p>Feedback is stored for the site operator to review. The application does not require student accounts.</p>
    <button class="button secondary" data-action="clear-local" style="margin-top:16px">Clear local learning data</button></div>`;
}


