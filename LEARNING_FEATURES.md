# Wordwise learning features

## Learning content

The library contains 115 original or existing lesson units across suggested Classes 1–10. Class placement is a suggested sequence. School boards and textbooks vary, and the units do not constitute an official or exhaustive syllabus.

The sentence library generates 139,968 distinct English–Hindi teaching pairs from topic, name, verb and tense patterns. The pairs are searchable by topic and can be translated directly in the translator. They are practice examples, and are not 139,968 independent hand-written translations. Free text uses the configured AI service or MyMemory, subject to its availability and limits.

The word collection contains 139 curated entries. The dictionary also looks up other English words using the Free Dictionary API when online. The encyclopedia searches Wikipedia and links to the original articles.

## AI tutor and writing

The tutor uses the lesson library and optional Wikipedia references. It keeps up to four recent exchanges in browser memory for follow-up questions. Letter studio provides guided templates for friendly letters, formal letters, applications, complaints and letters to the editor.

For open-ended AI responses, configure these environment variables in the Render service's environment settings:

- `OPENAI_API_KEY` with an OpenAI API key.
- Optionally `OPENAI_MODEL` with a model available to the project. The default is `gpt-4.1-mini`.

Without a key, or when the provider is unavailable, the tutor uses matching lessons and the letter studio uses templates. Wikipedia lookup remains available when the service responds. API usage may incur separate charges. Never put a key in source files or browser code.

## Run and verify

Use `npm ci`, `npm run build`, `npm test`, and `npm start`. The server listens on the host-provided `PORT` or defaults to 3001. Render should build with `npm ci && npm run build` and start with `npm start`.
