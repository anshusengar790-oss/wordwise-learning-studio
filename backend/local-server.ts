import express from "express";
import { resolve } from "node:path";
import { appendFile } from "node:fs/promises";

import { lessons } from "./learning-library.ts";
import { questions } from "./questions.ts";
import { learnerWords as lexicon, vocabularyPage } from "./word-collection.ts";
import { answerTutor, translateText, draftLetter, wikiSearch } from "./learning-services.ts";
import { bankPage } from "./translation-bank.ts";
import { teach, teachingModes, tutorExercises, type TeachingMode } from "./tutor-modes.ts";

const app = express();
const PORT = Number(process.env.PORT) || 3001;

app.use(express.json({ limit: "20kb" }));

// NORMALIZE TEXT
const normalize = (s: string) =>
  s.normalize("NFKC").toLowerCase().trim().replace(/\s+/g, " ");

// SIMILARITY
function similarity(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);

  for (let i = 1; i <= a.length; i++) {
    const next = [i];

    for (let j = 1; j <= b.length; j++) {
      next[j] = Math.min(
        next[j - 1] + 1,
        row[j] + 1,
        row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    }

    row = next;
  }

  return 1 - row[b.length] / Math.max(a.length, b.length, 1);
}

// LESSON SEARCH
function search(query = "", level = 0, category = "") {
  const q = normalize(query);

  const tokens = q
    .split(" ")
    .filter((t) => !["kya", "hai", "what", "is", "the", "a"].includes(t));

  return lessons
    .filter(
      (x) =>
        (!level || x.class_level === level) &&
        (!category || x.category === category),
    )
    .map((x) => {
      if (!q) return { x, score: 100 };

      const names = [x.name, ...x.aliases].map(normalize);

      const hay = [...names, x.category, ...Object.values(x.definitions)]
        .map(normalize)
        .join(" ");

      const score = names.includes(q)
        ? 100
        : names.some((n) => n.includes(q))
          ? 85
          : tokens.length && tokens.every((t) => hay.includes(t))
            ? 70
            : Math.max(
                ...names.map((n) => similarity(tokens.join(" ") || q, n)),
              ) * 60;

      return { x, score };
    })
    .filter((r) => r.score >= 39)
    .sort((a, b) => b.score - a.score)
    .map((r) => r.x);
}

// SHUFFLE
function shuffle<T>(items: T[]): T[] {
  const copy = [...items];

  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }

  return copy;
}

// GENERATE QUESTIONS
function makeQuestions(x: (typeof lessons)[number]) {
  const others = lessons
    .filter((y) => y.id !== x.id)
    .sort(
      (a, b) =>
        Number(b.category === x.category) - Number(a.category === x.category),
    )
    .slice(0, 3);

  const base = {
    topic: x.name,
    class_level: x.class_level,
    difficulty: x.difficulty,
    type: "mcq",
  };

  const entries = [
    {
      kind: "definition",
      options: [x.definitions.en, ...others.map((y) => y.definitions.en)],
      prompt: "Which description explains " + x.name + "?",
      explanation: x.definitions.en,
    },
    {
      kind: "rule",
      options: [x.rule, ...others.map((y) => y.rule)],
      prompt: "Which rule is taught in the lesson on " + x.name + "?",
      explanation: x.rule,
    },
  ];

  const result: any[] = [];

  for (const entry of entries) {
    if (new Set(entry.options).size === entry.options.length) {
      result.push({
        ...base,
        id: x.id + "-" + entry.kind,
        ...entry,
        answer: entry.options[0],
      });
    }
  }

  if (x.common_mistake) result.push({
    ...base,
    id: x.id + "-usage",
    prompt: "Which example follows the lesson on " + x.name + "?",
    options: [x.example, x.common_mistake],
    answer: x.example,
    explanation: x.rule,
  });

  return result;
}

// HEALTH CHECK
app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    server: "Wordwise Local API",
  });
});

// LESSONS
app.get("/api/lessons", (req, res) => {
  const level = Number(req.query.level || 0);
  const category = String(req.query.category || "");

  res.json(search(String(req.query.q || "").slice(0, 160), level, category));
});

// SUGGESTIONS
app.get("/api/suggestions", (req, res) => {
  res.json(
    search(String(req.query.q || "").slice(0, 100))
      .slice(0, 7)
      .map(({ id, name, category }) => ({
        id,
        name,
        category,
      })),
  );
});

// DICTIONARY
app.get("/api/dictionary/:word", async (req, res) => {
  const word = String(req.params.word).toLowerCase();

  if (!/^[a-z][a-z'-]{0,39}$/.test(word)) {
    return res.status(400).json({
      detail: "Enter one English word.",
    });
  }

  const local = lexicon[word];

  if (local) {
    return res.json({
      word,
      entries: [
        {
          part: local[0],
          definition: local[1],
          phonetic: local[4],
          example: local[5],
          synonyms: local[6],
          antonyms: local[7],
          audio: "",
        },
      ],
      hindi: local[2],
      hinglish: local[3],
      forms: local[8],
      provider: "Local dictionary",
    });
  }

  try {
    const response = await fetch(
      "https://api.dictionaryapi.dev/api/v2/entries/en/" +
        encodeURIComponent(word),
      {
        signal: AbortSignal.timeout(7000),
      },
    );

    if (!response.ok) {
      return res.status(response.status === 404 ? 404 : 503).json({
        detail: "No entry found. Try another word.",
      });
    }

    const data: any[] = await response.json();

    const entries = data.slice(0, 3).flatMap((item) =>
      (item.meanings || []).slice(0, 4).flatMap((m: any) =>
        m.definitions.slice(0, 2).map((d: any) => ({
          part: m.partOfSpeech,
          definition: d.definition,
          example: d.example || "",
          synonyms: (d.synonyms?.length ? d.synonyms : m.synonyms || []).slice(
            0,
            6,
          ),
          antonyms: (d.antonyms?.length ? d.antonyms : m.antonyms || []).slice(
            0,
            6,
          ),
          phonetic: item.phonetic || "",
          audio:
            item.phonetics?.find((p: any) => p.audio?.startsWith("https://"))
              ?.audio || "",
        })),
      ),
    );

    res.json({
      word,
      entries,
      hindi: "",
      hinglish: "",
      forms: [],
      provider: "Free Dictionary API",
    });
  } catch {
    res.status(503).json({
      detail: "Dictionary service is temporarily unavailable.",
    });
  }
});

// QUIZ
app.post("/api/quiz", (req, res) => {
  const level = Number(req.body.class_level);
  const count = Number(req.body.count);
  const topic = String(req.body.topic || "");
  const difficulty = String(req.body.difficulty || "All");

  if (
    !Number.isInteger(level) ||
    level < 1 ||
    level > 10 ||
    !Number.isInteger(count) ||
    count < 1 ||
    count > 20
  ) {
    return res.status(400).json({
      detail: "Invalid quiz settings.",
    });
  }

  const chosen = lessons.filter((x) =>
    topic
      ? x.name.toLowerCase() === topic.toLowerCase()
      : x.class_level === level,
  );

  const bank = [...questions, ...chosen.flatMap(makeQuestions)].filter(
    (x) =>
      (topic
        ? x.topic.toLowerCase() === topic.toLowerCase()
        : x.class_level === level) &&
      (difficulty === "All" || x.difficulty === difficulty),
  );

  res.json({
    questions: shuffle(bank)
      .slice(0, count)
      .map((q) => (q.options ? { ...q, options: shuffle(q.options) } : q)),
    available: bank.length,
  });
});

// TUTOR AND TRANSLATION
app.post("/api/tutor/teach", async (req, res) => {
  const b = req.body || {};
  const mode = String(b.mode || "ask");
  const text = typeof b.text === "string" ? b.text.trim() : "";
  const language = String(b.language || "en");
  const level = Number(b.level || 5);
  const difficulty = String(b.difficulty || "Intermediate");
  if (!teachingModes.includes(mode as TeachingMode) || !text || text.length > 1200 ||
      !["en","hi","hinglish"].includes(language) || !Number.isInteger(level) || level < 1 || level > 10 ||
      !["Beginner","Intermediate","Advanced"].includes(difficulty)) {
    return res.status(400).json({ detail: "Choose a mode, level and a short question." });
  }
  const history = Array.isArray(b.history) ? b.history.slice(-4)
    .filter((x: any) => typeof x?.question === "string" && typeof x?.answer === "string")
    .map((x: any) => ({ question:x.question.slice(0, 1200), answer:x.answer.slice(0, 2000) })) : [];
  const learningTopics = Array.isArray(b.learningTopics) ? b.learningTopics
    .filter((x: unknown) => typeof x === "string").slice(0, 8).map((x: string) => x.slice(0, 100)) : [];
  try {
    res.json(await teach({ mode:mode as TeachingMode, text, language:language as "en" | "hi" | "hinglish",
      level, difficulty, history, learningTopics, research:b.research === true,
      previous:typeof b.previous === "string" ? b.previous.slice(0, 100) : "" }));
  } catch { res.status(503).json({ detail:"Teaching service is temporarily unavailable. Please try again." }); }
});
app.post("/api/tutor/exercises", (req, res) => {
  const b = req.body || {};
  const level = Number(b.level || 5), count = Number(b.count || 5);
  const difficulty = String(b.difficulty || "All"), topic = String(b.topic || "").slice(0, 100);
  if (!Number.isInteger(level) || level < 1 || level > 10 || !Number.isInteger(count) || count < 1 || count > 20 ||
      !["All","Beginner","Intermediate","Advanced"].includes(difficulty)) {
    return res.status(400).json({ detail:"Choose valid exercise settings." });
  }
  res.json(tutorExercises(topic, difficulty, count, level));
});
app.post("/api/tutor", async (req, res) => {
  const b = req.body || {};
  const question = typeof b.question === "string" ? b.question.trim() : "";
  const language = String(b.language || "en");
  const level = Number(b.class_level || 5);
  if (question.length < 2 || question.length > 1200 || !["en", "hi", "hinglish"].includes(language)
      || !Number.isInteger(level) || level < 1 || level > 10) {
    return res.status(400).json({ detail: "Please check the question and class." });
  }
  const history = Array.isArray(b.history) ? b.history.slice(-4)
    .filter((x: any) => typeof x?.question === "string" && typeof x?.answer === "string")
    .map((x: any) => ({ question: x.question.slice(0, 1200), answer: x.answer.slice(0, 2000) })) : [];
  const result = await answerTutor({ question, language: language as "en" | "hi" | "hinglish",
    level, previous: typeof b.previous === "string" ? b.previous.slice(0, 100) : "",
    research: b.research === true, history });
  res.json(result);
});

app.post("/api/translate", async (req, res) => {
  const b = req.body || {};
  const text = typeof b.text === "string" ? b.text.trim() : "";
  const source = String(b.source || ""), target = String(b.target || "");
  if (!text || text.length > 3000 || !["en","hi"].includes(source) || !["en","hi"].includes(target) || source === target) {
    return res.status(400).json({ detail: "Enter text and choose two different languages." });
  }
  try { res.json(await translateText(text, source as "en" | "hi", target as "en" | "hi")); }
  catch (e) { res.status(503).json({ detail: e instanceof Error ? e.message : "Translation unavailable." }); }
});

app.get("/api/translation-library", (req, res) => {
  res.json(bankPage(Number(req.query.page || 1), String(req.query.q || "").slice(0, 100)));
});
app.get("/api/vocabulary", (req, res) => {
  res.json(vocabularyPage(String(req.query.q || "").slice(0, 40), Number(req.query.page || 1)));
});
app.get("/api/encyclopedia", async (req, res) => {
  const q = String(req.query.q || "").trim().slice(0, 160);
  const language = req.query.language === "hi" ? "hi" : "en";
  if (q.length < 2) return res.status(400).json({ detail: "Enter a topic to search." });
  try { res.json({ sources: await wikiSearch(q, language) }); }
  catch { res.status(503).json({ detail: "Wikipedia is temporarily unavailable. Please try again." }); }
});
app.post("/api/letter", async (req, res) => {
  const b = req.body || {};
  const fields = ["kind","recipient","subject","details","sender"] as const;
  if (fields.some(k => typeof b[k] !== "string" || !b[k].trim() || b[k].length > (k === "details" ? 1500 : 160))
      || !["friendly","formal","application","complaint","editor"].includes(b.kind)) {
    return res.status(400).json({ detail: "Complete each letter field with a short description." });
  }
  res.json(await draftLetter({ kind: b.kind.trim(), recipient: b.recipient.trim(), subject: b.subject.trim(),
    details: b.details.trim(), sender: b.sender.trim() }));
});
// FEEDBACK
app.post("/api/feedback", async (req, res) => {
  const message =
    typeof req.body.message === "string" ? req.body.message.trim() : "";

  if (message.length < 5 || message.length > 1200) {
    return res.status(400).json({
      detail: "Enter feedback between 5 and 1200 characters.",
    });
  }

  try {
    await appendFile(
      "feedback.jsonl",
      JSON.stringify({
        message,
        date: new Date().toISOString(),
      }) + "\n",
    );

    res.json({ saved: true });
  } catch {
    res.status(503).json({
      detail: "Feedback could not be saved. Please try again.",
    });
  }
});

// SERVE FRONTEND
app.use(express.static(resolve("dist")));

// FRONTEND ROUTES
app.get("/{*splat}", (_req, res) => {
  res.sendFile(resolve("dist/index.html"));
});

// START SERVER
app.listen(PORT, () => {
  console.log(`Wordwise running at http://localhost:${PORT}`);
});
