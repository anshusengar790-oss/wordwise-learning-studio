import { esc, head, icon, link } from './ui.js';

export function sentenceLibrary() {
  return `${head('Learning tools', 'Sentence library', 'Browse English–Hindi teaching examples by topic. These are generated from reviewed grammar patterns.')}
    <div class="actions">${link('translate', 'Translate your own text', 'button secondary')}</div>
    <form id="bank-form" class="card panel stack content-width">
      <div class="field"><label for="bank-query">Find a topic</label><input id="bank-query" name="q" placeholder="Try nouns, fractions or plants" maxlength="100"></div>
      <button class="button" type="submit">Find sentences ${icon('search', 17)}</button>
    </form>
    <div id="bank-results" class="content-width section" aria-live="polite"></div>`;
}
export function bankResults(data, query) {
  return `<div class="section-head"><div><h2>${data.total.toLocaleString()} sentence pairs</h2>
    <p>Page ${data.page} of ${data.pages || 1}</p></div></div>
    ${data.pairs.length ? data.pairs.map(p => `<article class="card panel"><span class="tag">${esc(p.topic)}</span>
      <p><strong>English</strong> · ${esc(p.en)}</p><p lang="hi"><strong>हिंदी</strong> · ${esc(p.hi)}</p>
      <button class="button secondary" data-action="bank-use" data-text="${esc(p.en)}">Open in translator</button></article>`).join('') : '<div class="notice">No matching topics. Try a broader word.</div>'}
    <div class="actions">
      <button class="button secondary" data-action="bank-page" data-page="${data.page - 1}" data-query="${esc(query)}" ${data.page <= 1 ? 'disabled' : ''}>Previous</button>
      <button class="button secondary" data-action="bank-page" data-page="${data.page + 1}" data-query="${esc(query)}" ${data.page >= data.pages ? 'disabled' : ''}>Next</button>
    </div>`;
}
export function encyclopedia() {
  return `${head('Learning tools', 'Encyclopedia', 'Explore Wikipedia summaries for school topics and general knowledge.')}
    <form id="encyclopedia-form" class="card panel stack content-width">
      <div class="form-grid"><div class="field"><label for="wiki-query">Topic</label><input id="wiki-query" name="q" required minlength="2" maxlength="160" placeholder="Try the solar system"></div>
      <div class="field"><label for="wiki-language">Wikipedia language</label><select id="wiki-language" name="language"><option value="en">English</option><option value="hi">हिंदी</option></select></div></div>
      <button class="button" type="submit">Search Wikipedia ${icon('search', 17)}</button>
      <p class="subtle">Search terms are sent to Wikipedia. Articles may change and are not a live news feed.</p>
    </form><div id="wiki-results" class="content-width section" aria-live="polite"></div>`;
}
export function wikiResults(sources) {
  return sources.length ? sources.map(s => `<article class="card panel"><h2>${esc(s.title)}</h2><p>${esc(s.extract)}</p>
    <a class="text-link" href="${esc(s.url)}" target="_blank" rel="noreferrer">Read on Wikipedia ${icon('diagonal', 16)}</a></article>`).join('') :
    '<div class="notice">No articles found. Try a more specific topic.</div>';
}
export function letterStudio() {
  return `${head('Writing skills', 'Letter studio', 'Plan a letter with a clear purpose, useful details and an appropriate closing.')}
    <div class="actions">${link('writing', 'Writing lessons', 'button secondary')}</div>
    <form id="letter-form" class="card panel stack content-width">
      <div class="field"><label for="letter-kind">Letter type</label><select id="letter-kind" name="kind">
        <option value="friendly">Friendly letter</option><option value="formal">Formal letter</option>
        <option value="application">School application</option><option value="complaint">Complaint letter</option>
        <option value="editor">Letter to the editor</option></select></div>
      <div class="form-grid"><div class="field"><label for="letter-recipient">Recipient or role</label><input id="letter-recipient" name="recipient" required maxlength="160" placeholder="Principal"></div>
      <div class="field"><label for="letter-sender">Signature name</label><input id="letter-sender" name="sender" required maxlength="160" placeholder="Student"></div></div>
      <div class="field"><label for="letter-subject">Subject or purpose</label><input id="letter-subject" name="subject" required maxlength="160" placeholder="permission to start a reading club"></div>
      <div class="field"><label for="letter-details">Important details</label><textarea id="letter-details" name="details" required maxlength="1500" rows="4" placeholder="Add the reason and what you would like the reader to do."></textarea></div>
      <button class="button" type="submit">Draft letter ${icon('pen', 17)}</button>
      <div id="letter-result" aria-live="polite"></div>
      <p class="subtle">Use fictional details for practice. Review the draft and add the date or address if needed.</p>
    </form>`;
}
