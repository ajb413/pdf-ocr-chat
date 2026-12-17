# PDF OCR and chat with Datalab Indra

Upload a PDF, see its text, and ask questions about it in plain language.

It's a small proof of concept: one Express server and plain HTML, CSS, and JavaScript.

## How it works

1. You choose a PDF in the browser.
2. The server reads it with [Indra OCR](https://github.com/datalab-to/indra), which runs locally on the CPU. Scanned PDFs work too. The uploaded file is deleted right after.
3. You ask questions. The server sends the text and the conversation to a Qwen model on [Venice AI](https://venice.ai) and shows the answer.

The text is kept only in the browser tab. The PDF never leaves your server, but **its text is sent to Venice AI** with each question.

## Run it

You need Linux or macOS, Node.js 20.11+, Python 3.10+ (on Debian or Ubuntu, also `python3-venv`), and a [Venice AI](https://venice.ai) API key.

```
cp .env.example .env    # then add your key and choose a username and password
npm run setup
npm start
```

Open http://localhost:3000 and log in. The first scan also downloads the OCR model (about 110 MB).

## Files

- `server.js`: serves the pages, `POST /scan` (PDF to text), and `POST /chat` (question to answer). The chat model is set at the top.
- `public/`: the upload, text, and chat pages

## Limits

- PDFs can be up to 20 MB.
- The whole text is sent with each question, so very long documents cost more per question.

## Model license

The Indra OCR model has [its own license](https://huggingface.co/datalab-to/indra-ocr/blob/main/LICENSE): free for research, personal use, and startups under $5M in funding or revenue. Check it before commercial use.
