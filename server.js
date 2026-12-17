// pdf-chat: serves the pages, reads PDFs with Indra OCR and answers questions with Venice AI
import express from 'express';
import { execFile } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { rm, writeFile } from 'node:fs/promises';
import { promisify } from 'node:util';

const { APP_USERNAME, APP_PASSWORD, VENICE_API_KEY, PORT = 3000 } = process.env;
const INDRA = import.meta.dirname + '/.venv/bin/indra-ocr';
const VENICE_URL = 'https://api.venice.ai/api/v1/chat/completions';
const MODEL = 'qwen-4-35b-a3b';

if (!APP_USERNAME || !APP_PASSWORD) throw new Error('Set APP_USERNAME and APP_PASSWORD in .env');

const run = promisify(execFile);
const app = express();

// Every page and endpoint needs the login (HTTP basic auth)
const login = 'Basic ' + Buffer.from(`${APP_USERNAME}:${APP_PASSWORD}`).toString('base64');
app.use((req, res, next) => {
  if (req.headers.authorization === login) return next();
  res.set('WWW-Authenticate', 'Basic realm="pdf-chat"').status(401).send('Login required');
});

app.use(express.static(import.meta.dirname + '/public'));

// PDF in, text out
app.post('/scan', express.raw({ type: 'application/pdf', limit: '20mb' }), async (req, res) => {
  const file = `/tmp/${randomUUID()}.pdf`;
  try {
    await writeFile(file, req.body);
    const { stdout } = await run(INDRA, [file, '--format', 'text']);
    res.type('text').send(stdout);
  } finally {
    await rm(file, { force: true });
  }
});

// Document text and conversation in, answer out
app.post('/chat', express.json({ limit: '5mb' }), async (req, res) => {
  const { text, messages } = req.body;
  const instructions = `Answer questions about the document below.
Use only the document. If the answer is not in it, say so.
Keep answers short, in simple words and plain text without Markdown.

Document:
${text}`;

  const response = await fetch(VENICE_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${VENICE_API_KEY}`,
    },
    body: JSON.stringify({
      model: MODEL,
      messages: [{ role: 'system', content: instructions }, ...messages],
      venice_parameters: { disable_thinking: true, include_venice_system_prompt: false },
    }),
  });
  if (!response.ok) throw new Error(`Venice error ${response.status}: ${await response.text()}`);

  const { choices } = await response.json();
  res.type('text').send(choices[0].message.content);
});

app.listen(PORT, '127.0.0.1', () => console.log(`pdf-chat is running at http://localhost:${PORT}`));
