import { ai, db, error, json, router } from '@appdeploy/sdk';
import { lessons, type Lesson } from './curriculum';
import { questions, type Question } from './questions';
import { phrases } from './phrases';
import { lexicon } from './lexicon';

const normalize = (value: string) =>
  value.normalize('NFKC').toLowerCase().trim().replace(/\s+/g, ' ');

function similarity(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) {
      next[j] = Math.min(
        next[j - 1] + 1,
        row[j] + 1,
        row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
      );
    }
    row = next;
  }
  return 1 - row[b.length] / Math.max(a.length, b.length, 1);
}

function search(query = '', level = 0, category = ''): Lesson[] {
  const q = normalize(query);
  const tokens = q
    .split(' ')
    .filter(
      t => !['kya', 'hai', 'what', 'is', 'the', 'a', 'है', 'क्या'].includes(t)
    );
  return lessons
    .filter(
      x =>
        (!level || x.class_level === level) &&
        (!category || x.category === category)
    )
    .map(x => {
      if (!q) return { x, score: 100 };
      const names = [x.name, ...x.aliases].map(normalize);
      const hay = [...names, x.category, ...Object.values(x.definitions)]
        .map(normalize)
        .join(' ');
      const score = names.includes(q)
        ? 100
        : names.some(n => n.includes(q))
          ? 85
          : tokens.length && tokens.every(t => hay.includes(t))
            ? 70
            : Math.max(
                ...names.map(n => similarity(tokens.join(' ') || q, n))
              ) * 60;
      return { x, score };
    })
    .filter(r => r.score >= 39)
    .sort(
      (a, b) =>
        b.score - a.score ||
        a.x.class_level - b.x.class_level ||
        a.x.name.localeCompare(b.x.name)
    )
    .map(r => r.x);
}

function relevant(question: string): Lesson[] {
  const direct = search(question).slice(0, 4);
  if (direct.length) return direct;
  const found: Lesson[] = [];
  for (const word of question.match(/[\p{L}\p{M}]+/gu) || []) {
    if (word.length < 4) continue;
    for (const item of search(word).slice(0, 2)) {
      if (!found.some(x => x.id === item.id)) found.push(item);
    }
  }
  return found.slice(0, 4);
}

function makeQuestions(x: Lesson): Question[] {
  const others = lessons
    .filter(y => y.id !== x.id)
    .sort(
      (a, b) =>
        Number(b.category === x.category) - Number(a.category === x.category)
    )
    .slice(0, 3);
  const base = {
    topic: x.name,
    class_level: x.class_level,
    difficulty: x.difficulty,
    type: 'mcq',
  };
  const result: Question[] = [];
  const entries = [
    {
      kind: 'definition',
      options: [x.definitions.en, ...others.map(y => y.definitions.en)],
      prompt: 'Which description explains ' + x.name + '?',
      explanation: x.definitions.en,
    },
    {
      kind: 'rule',
      options: [x.rule, ...others.map(y => y.rule)],
      prompt: 'Which rule is taught in the lesson on ' + x.name + '?',
      explanation: x.rule,
    },
  ];
  for (const entry of entries) {
    if (new Set(entry.options).size === entry.options.length) {
      result.push({
        ...base,
        id: x.id + '-' + entry.kind,
        ...entry,
        answer: entry.options[0],
      });
    }
  }
  result.push({
    ...base,
    id: x.id + '-usage',
    prompt: 'Which example follows the lesson on ' + x.name + '?',
    options: [x.example, x.common_mistake],
    answer: x.example,
    explanation: x.rule,
  });
  return result;
}

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function objectBody(body: unknown): Record<string, unknown> {
  return body && typeof body === 'object'
    ? (body as Record<string, unknown>)
    : {};
}

export const handler = router({
  'GET /api/lessons': [
    async ({ query }) => {
      const level = Number(query.level || 0);
      return json(
        search((query.q || '').slice(0, 160), level, query.category || '')
      );
    },
  ],
  'GET /api/suggestions': [
    async ({ query }) => {
      return json(
        search((query.q || '').slice(0, 100))
          .slice(0, 7)
          .map(({ id, name, category }) => ({ id, name, category }))
      );
    },
  ],
  'POST /api/tutor': [
    async ({ body }) => {
      const b = objectBody(body);
      const question = typeof b.question === 'string' ? b.question.trim() : '';
      const language = String(b.language || 'en');
      const level = Number(b.class_level || 5);
      if (
        question.length < 2 ||
        question.length > 1200 ||
        !['en', 'hi', 'hinglish'].includes(language) ||
        level < 1 ||
        level > 10
      ) {
        return error('Please check the question and class.', 400);
      }
      const matches = relevant(question);
      const context = matches.map(x => ({
        name: x.name,
        definitions: x.definitions,
        rules: x.rules,
        example: x.example,
      }));
      try {
        const result = await ai.generate({
          system:
            'You are an English grammar tutor for school students in Classes 1–10. Use the supplied curriculum as your primary source. Explain simply in the requested language. State uncertainty when appropriate. Avoid asking for personal information.',
          prompt: JSON.stringify({
            question,
            language,
            class_level: level,
            curriculum: context,
          }),
          maxTokens: 600,
          thinkingMode: 'FAST',
        });
        return json({
          answer: result.text,
          source: 'AI explanation · check linked lessons',
          lessons: matches.map(x => x.id),
        });
      } catch {
        const x = matches[0];
        if (x)
          return json({
            answer: [
              x.definitions[language],
              x.rules[language],
              x.example,
            ].join('\n\n'),
            source: 'Curriculum reference · AI temporarily unavailable',
            lessons: matches.map(l => l.id),
          });
        return error(
          'The tutor is temporarily unavailable. Please try again.',
          503
        );
      }
    },
  ],
  'POST /api/translate': [
    async ({ body }) => {
      const b = objectBody(body);
      const text = typeof b.text === 'string' ? b.text.trim() : '';
      const source = String(b.source || '');
      const target = String(b.target || '');
      if (
        !text ||
        text.length > 3000 ||
        !['en', 'hi'].includes(source) ||
        !['en', 'hi'].includes(target) ||
        source === target
      ) {
        return error('Enter text and choose two different languages.', 400);
      }
      const norm = (s: string) => normalize(s).replace(/[.!?।]+$/u, '');
      const phrase = phrases.find(
        p => norm(p[source as 'en' | 'hi']) === norm(text)
      );
      if (phrase)
        return json({
          translation: phrase[target as 'en' | 'hi'],
          alternative: source === 'hi' ? phrase.alternative : '',
          provider: 'Curated phrase',
          word_notes: [],
          explanation:
            'Compare the subject, verb and time expression in both languages.',
        });
      try {
        const result = await ai.generate({
          system:
            'Translate English and Hindi naturally. Return a translation, one alternative phrasing when appropriate, a short grammar explanation in English, and up to 12 useful word meanings. Preserve meaning and tone.',
          prompt: JSON.stringify({ text, source, target }),
          schema: {
            type: 'object',
            properties: {
              translation: { type: 'string' },
              alternative: { type: 'string' },
              explanation: { type: 'string' },
              word_notes: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    word: { type: 'string' },
                    meaning: { type: 'string' },
                  },
                  required: ['word', 'meaning'],
                  additionalProperties: false,
                },
              },
            },
            required: [
              'translation',
              'alternative',
              'explanation',
              'word_notes',
            ],
            additionalProperties: false,
          },
          maxTokens: 1000,
          thinkingMode: 'FAST',
        });
        const translated = JSON.parse(result.text);
        if (!translated.translation || !Array.isArray(translated.word_notes))
          throw Error('Invalid translation');
        return json({ ...translated, provider: 'AI translation' });
      } catch {
        return error(
          'Translation is temporarily unavailable. Please try again.',
          503
        );
      }
    },
  ],
  'GET /api/dictionary/:word': [
    async ({ params }) => {
      const word = params.word.toLowerCase();
      if (!/^[a-z][a-z'-]{0,39}$/.test(word))
        return error('Enter one English word.', 400);
      const local = lexicon[word];
      if (local)
        return json({
          word,
          entries: [
            {
              part: local[0],
              definition: local[1],
              phonetic: local[4],
              example: local[5],
              synonyms: local[6],
              antonyms: local[7],
              audio: '',
            },
          ],
          hindi: local[2],
          hinglish: local[3],
          forms: local[8],
          provider: 'Local dictionary',
        });
      try {
        const response = await fetch(
          'https://api.dictionaryapi.dev/api/v2/entries/en/' +
            encodeURIComponent(word),
          { signal: AbortSignal.timeout(7000) }
        );
        if (response.status === 404)
          return error('No entry found. Try another word.', 404);
        if (!response.ok) throw Error('Dictionary unavailable');
        type DictionaryEntry = {
          phonetic?: string;
          phonetics?: { audio?: string }[];
          meanings?: {
            partOfSpeech: string;
            synonyms?: string[];
            antonyms?: string[];
            definitions: {
              definition: string;
              example?: string;
              synonyms?: string[];
              antonyms?: string[];
            }[];
          }[];
        };
        const data = (await response.json()) as DictionaryEntry[];
        const entries = data.slice(0, 3).flatMap(item =>
          (item.meanings || []).slice(0, 4).flatMap(m =>
            m.definitions.slice(0, 2).map(d => ({
              part: m.partOfSpeech,
              definition: d.definition,
              example: d.example || '',
              synonyms: (d.synonyms?.length
                ? d.synonyms
                : m.synonyms || []
              ).slice(0, 6),
              antonyms: (d.antonyms?.length
                ? d.antonyms
                : m.antonyms || []
              ).slice(0, 6),
              phonetic: item.phonetic || '',
              audio:
                item.phonetics?.find(p => p.audio?.startsWith('https://'))
                  ?.audio || '',
            }))
          )
        );
        if (!entries.length) return error('No entry found.', 404);
        return json({
          word,
          entries,
          hindi: '',
          hinglish: '',
          forms: [],
          provider: 'Free Dictionary API',
        });
      } catch {
        return error('Dictionary service is temporarily unavailable.', 503);
      }
    },
  ],
  'POST /api/quiz': [
    async ({ body }) => {
      const b = objectBody(body);
      const level = Number(b.class_level),
        count = Number(b.count),
        topic = String(b.topic || '');
      const difficulty = String(b.difficulty || 'All');
      if (
        !Number.isInteger(level) ||
        level < 1 ||
        level > 10 ||
        !Number.isInteger(count) ||
        count < 1 ||
        count > 20
      ) {
        return error('Invalid quiz settings.', 400);
      }
      const chosen = lessons.filter(x =>
        topic
          ? x.name.toLowerCase() === topic.toLowerCase()
          : x.class_level === level
      );
      const bank = [...questions, ...chosen.flatMap(makeQuestions)].filter(
        x =>
          (topic
            ? x.topic.toLowerCase() === topic.toLowerCase()
            : x.class_level === level) &&
          (difficulty === 'All' || x.difficulty === difficulty)
      );
      return json({
        questions: shuffle(bank)
          .slice(0, count)
          .map(q => (q.options ? { ...q, options: shuffle(q.options) } : q)),
        available: bank.length,
      });
    },
  ],
  'POST /api/feedback': [
    async ({ body }) => {
      const b = objectBody(body);
      const message = typeof b.message === 'string' ? b.message.trim() : '';
      if (message.length < 5 || message.length > 1200)
        return error('Enter feedback between 5 and 1200 characters.', 400);
      try {
        const [id] = await db.add('feedback', [
          { message, date: new Date().toISOString() },
        ]);
        if (!id)
          return error('Feedback could not be saved. Please try again.', 503);
        return json({ saved: true });
      } catch {
        return error('Feedback could not be saved. Please try again.', 503);
      }
    },
  ],
});
