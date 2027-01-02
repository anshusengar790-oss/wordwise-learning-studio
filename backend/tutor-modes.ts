import { lessons } from './learning-library.ts';
import { questions, type Question } from './questions.ts';
import { learnerWords } from './word-collection.ts';
import { generateText, translateText, tutorMatches, wikiSearch } from './learning-services.ts';

export const teachingModes = ['explain','ask','correct','conversation','vocabulary','translation'] as const;
export type TeachingMode = typeof teachingModes[number];
type Language = 'en' | 'hi' | 'hinglish';
type Section = { title: string; text: string };
export type TeachingReply = { sections: Section[]; source: string; lessons: string[]; answer: string;
  sources?: Array<{ title:string; url:string }> };
export type TeachingInput = {
  mode: TeachingMode; text: string; language: Language; level: number;
  difficulty: string; research?: boolean; previous?: string;
  history?: Array<{ question: string; answer: string }>;
  learningTopics?: string[];
};

function reply(sections: Section[], source: string, lessons: string[] = []): TeachingReply {
  return { sections, source, lessons, answer: sections.map(s => s.title + '\n' + s.text).join('\n\n') };
}
function localCorrection(text: string): Section[] | null {
  // Narrow examples with explicit subject/verb agreement.
  const match = text.trim().match(/^(he|she|it)\s+(go|do|have|like|play|read|write|eat|drink|speak|study|watch|teach)\b(.*)$/i);
  if (match) {
    const forms: Record<string,string> = { go:'goes', do:'does', have:'has', like:'likes', play:'plays',
      read:'reads', write:'writes', eat:'eats', drink:'drinks', speak:'speaks', study:'studies', watch:'watches', teach:'teaches' };
    const corrected = match[1] + ' ' + forms[match[2].toLowerCase()] + match[3];
    return [{ title:'Original', text }, { title:'Suggested correction', text:corrected },
      { title:'Why', text:'In the present simple, he, she and it usually take the third-person singular verb form.' },
      { title:'Another example', text:'She reads a story every evening.' }];
  }
  const be = text.trim().match(/^(I)\s+(is|are)\b(.*)$/i);
  if (be) return [{ title:'Original', text }, { title:'Suggested correction', text:'I am' + be[3] },
    { title:'Why', text:'Use am with I in the present tense of be.' }, { title:'Another example', text:'I am ready for class.' }];
  return null;
}
function parseSections(value: string): Section[] | null {
  try {
    const start = value.indexOf('{'), end = value.lastIndexOf('}');
    const parsed = JSON.parse(value.slice(start, end + 1));
    if (!Array.isArray(parsed.sections)) return null;
    const sections = parsed.sections.slice(0, 8).filter((s: any) =>
      typeof s?.title === 'string' && typeof s?.text === 'string' && s.text.trim())
      .map((s: any) => ({ title:s.title.slice(0, 100), text:s.text.slice(0, 2500) }));
    return sections.length ? sections : null;
  } catch { return null; }
}
export async function teach(input: TeachingInput): Promise<TeachingReply> {
  const { mode, text, language, level, difficulty } = input;
  if (mode === 'translation') {
    const source = /[\u0900-\u097f]/u.test(text) ? 'hi' : 'en';
    const result = await translateText(text, source, source === 'hi' ? 'en' : 'hi');
    const sections = [{ title:'Translation', text:result.translation }];
    if (result.alternative) sections.push({ title:'Alternative', text:result.alternative });
    if (result.explanation) sections.push({ title:'Language note', text:result.explanation });
    return reply(sections, result.provider);
  }
  const matches = tutorMatches(text, input.previous);
  const context = matches.map(l => ({ name:l.name, definition:l.definitions, rule:l.rules, example:l.example,
    common_mistake:l.common_mistake }));
  let sources: Awaited<ReturnType<typeof wikiSearch>> = [];
  let researchUnavailable = false;
  if (input.research) {
    try { sources = await wikiSearch(text, language === 'hi' ? 'hi' : 'en'); }
    catch { researchUnavailable = true; }
  }
  const tasks: Record<string,string> = {
    explain:'Explain the grammar concept. Include definition, simple explanation, rules, examples, common mistakes and a practice question.',
    ask:'Answer the English-learning question directly. Include helpful examples and a short practice prompt when appropriate.',
    correct:'Show the original sentence, corrected sentence, each important correction with its reason, and additional examples. If already correct, say so.',
    conversation:'Continue a friendly everyday English role-play. Correct important mistakes politely with reasons, suggest a natural alternative, then ask one conversational question.',
    vocabulary:'Teach the requested word: English and Hindi meaning, pronunciation guidance, examples, synonyms, antonyms and usage in context. Note when an antonym is unavailable.',
  };
  const generated = await generateText(
    'Act as a patient English teacher for school students. Use simple examples before complex explanations, never shame mistakes, ' +
    'explain why answers work, and adapt to the class and difficulty. Avoid invented grammar rules. ' +
    'Write in the requested language, using Roman Hindi for Hinglish. Ask for clarification if the question is unclear. ' +
    'Return JSON only with a sections array of objects containing title and text. ' + tasks[mode],
    { task:mode, text, language, class_level:level, difficulty, lessons:context,
      history:(input.history || []).slice(-4), learning_topics:(input.learningTopics || []).slice(0, 8),
      wikipedia:sources },
    { name:'teaching_reply', schema:{ type:'object', additionalProperties:false,
      properties:{ sections:{ type:'array', items:{ type:'object', additionalProperties:false,
        properties:{ title:{ type:'string' }, text:{ type:'string' } }, required:['title','text'] } } },
      required:['sections'] } }
  );
  const sections = generated ? parseSections(generated) : null;
  if (sections) return { ...reply(sections, 'AI tutor', matches.map(l => l.id)), sources };
  if (mode === 'correct') {
    const correction = localCorrection(text);
    return correction ? reply(correction, 'Grammar example library') : reply([
      { title:'Sentence', text },
      { title:'Review', text:'No local correction rule matched this sentence. A full review needs the AI tutor service.' },
      { title:'Try checking', text:'Look for subject–verb agreement, tense and punctuation.' },
    ], 'Lesson fallback');
  }
  if (mode === 'conversation') {
    const correction = localCorrection(text);
    return reply([...(correction ? correction.slice(1, 3) : []),
      { title:'Conversation practice', text:(input.history?.length ? 'What did you enjoy most about that?' :
        'Let’s practise a conversation at school. What subject do you enjoy, and why?') }],
      'Guided conversation');
  }
  if (mode === 'vocabulary') {
    const word = text.trim().toLowerCase();
    const entry = learnerWords[word];
    if (entry) return reply([
      { title:word + ' · ' + entry[0], text:entry[1] + '\nHindi · ' + entry[2] },
      { title:'Pronunciation', text:entry[4] || 'Use the pronunciation button in the dictionary to hear this word.' },
      { title:'Example', text:entry[5] },
      { title:'Synonyms', text:entry[6].join(', ') || 'No synonyms in this local entry.' },
      { title:'Antonyms', text:entry[7].join(', ') || 'No antonyms in this local entry.' },
    ], 'Word collection');
    return reply([{ title:'Word lookup', text:'This word is not in the local collection. Try the Dictionary for an online entry.' }], 'Word collection');
  }
  if (mode === 'explain' && matches.length) {
    const l = matches[0];
    return reply([
      { title:'Definition', text:l.definitions[language] || l.definitions.en },
      { title:'Rules', text:l.rules[language] || l.rule },
      { title:'Example', text:l.example },
      ...(l.common_mistake ? [{ title:'Common mistake', text:l.common_mistake }] : []),
      { title:'Practice', text:'Write another example using this rule.' },
    ], 'Lesson library', [l.id]);
  }
  if (matches.length) {
    const l = matches[0];
    return { ...reply([{ title:'Explanation', text:(l.definitions[language] || l.definitions.en) +
      '\n\n' + (l.rules[language] || l.rule) + '\n\n' + l.example }], 'Lesson library', [l.id]), sources };
  }
  if (sources.length) return { ...reply([{ title:'Wikipedia reference', text:sources[0].extract }], 'Wikipedia reference'), sources };
  return reply([{ title:'Try a clearer question', text:researchUnavailable
    ? 'Wikipedia is unavailable. Try a specific grammar topic.'
    : 'Name a grammar topic or ask a specific question. Open-ended teaching requires the AI service.' }], 'Lesson fallback');
}

const extra: Question[] = [
  { id:'te1', type:'fill', topic:'Present Simple', class_level:4, difficulty:'Beginner', prompt:'She ___ (read) every day.', answer:'reads', explanation:'Add -s to the verb with she in the present simple.' },
  { id:'te2', type:'correction', topic:'Subject-Verb Agreement', class_level:6, difficulty:'Intermediate', prompt:'Correct: He go to school.', answer:'He goes to school.', explanation:'He takes goes in the present simple.' },
  { id:'te3', type:'fill', topic:'Articles', class_level:2, difficulty:'Beginner', prompt:'It is ___ umbrella.', answer:'an', explanation:'Use an before a vowel sound.' },
  { id:'te4', type:'correction', topic:'Pronoun', class_level:2, difficulty:'Beginner', prompt:'Correct: Her is my friend.', answer:'She is my friend.', explanation:'She is the subject pronoun.' },
  { id:'te5', type:'fill', topic:'Present Continuous', class_level:4, difficulty:'Beginner', prompt:'They ___ (be) playing outside.', answer:'are', explanation:'Use are with they.' },
  { id:'te6', type:'correction', topic:'Present Continuous', class_level:4, difficulty:'Beginner', prompt:'Correct: I is reading.', answer:'I am reading.', explanation:'Use am with I.' },
  { id:'te7', type:'fill', topic:'Past Simple', class_level:5, difficulty:'Beginner', prompt:'Yesterday we ___ (go) to the park.', answer:'went', explanation:'Went is the past form of go.' },
  { id:'te8', type:'correction', topic:'Punctuation', class_level:2, difficulty:'Beginner', prompt:'Correct: my name is Riya.', answer:'My name is Riya.', explanation:'Begin a sentence with a capital letter.' },
  { id:'te9', type:'fill', topic:'Preposition', class_level:3, difficulty:'Beginner', prompt:'We meet ___ Monday.', answer:'on', explanation:'Use on with days of the week.' },
  { id:'te10', type:'correction', topic:'Degrees of Comparison', class_level:5, difficulty:'Intermediate', prompt:'Correct: This tree is more taller than that one.', answer:'This tree is taller than that one.', explanation:'Use taller without more.' },
  { id:'te11', type:'fill', topic:'Passive Voice', class_level:8, difficulty:'Advanced', prompt:'The letters ___ (write) yesterday.', answer:'were written', explanation:'The past passive uses were plus the past participle.' },
  { id:'te12', type:'correction', topic:'Indirect Speech', class_level:8, difficulty:'Advanced', prompt:'Rewrite: She said, “I am tired.”', answer:'She said that she was tired.', explanation:'In a typical past reporting context, am can shift to was.' },
];
export function tutorExercises(topic: string, difficulty: string, count: number, level: number) {
  const normalize = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
  const selected = topic ? lessons.find(l => normalize(l.name) === normalize(topic)) : undefined;
  const aliases = selected ? [selected.name, ...selected.aliases] : topic ? [topic] : [];
  const matches = (q: Question) => !topic || aliases.some(a => normalize(a) === normalize(q.topic));
  const bank = [...questions, ...extra].filter(q => matches(q) &&
    (difficulty === 'All' || q.difficulty === difficulty) && (topic || Math.abs(q.class_level - level) <= 1));
  const generated = (selected ? [selected] : lessons.filter(l => l.class_level === level))
    .filter(l => difficulty === 'All' || l.difficulty === difficulty)
    .flatMap(l => {
      const alternatives = lessons.filter(x => x.id !== l.id && x.rule !== l.rule).slice(0, 3).map(x => x.rule);
      const result: Question[] = [{
        id:'rule-' + l.id, type:'mcq', topic:l.name, class_level:l.class_level, difficulty:l.difficulty,
        prompt:'Which rule applies to ' + l.name + '?', answer:l.rule, explanation:l.rule,
        options:[l.rule, ...alternatives].sort(() => Math.random() - 0.5),
      }];
      if (l.common_mistake) result.push({
        id:'correct-' + l.id, type:'correction', topic:l.name, class_level:l.class_level,
        difficulty:l.difficulty, prompt:'Correct this example:\n' + l.common_mistake,
        answer:l.example, explanation:l.rule,
      });
      return result;
    });
  const all = [...bank, ...generated];
  for (let i = all.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1)); [all[i], all[j]] = [all[j], all[i]];
  }
  const selectedQuestions: Question[] = [];
  for (const type of ['mcq','fill','correction']) {
    const q = all.find(x => x.type === type);
    if (q && selectedQuestions.length < count) selectedQuestions.push(q);
  }
  return { questions:[...selectedQuestions, ...all.filter(q => !selectedQuestions.includes(q))].slice(0, count),
    available:all.length };
}
