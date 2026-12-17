# Recall

A small Russian-language, mobile-friendly quiz app for numbered study notes. No server, API key, account, build step, or custom domain is needed. PDF.js is loaded from a version-pinned public CDN when opening a PDF. The document is read in the browser; generated cards and progress are stored in localStorage. Avoid uploading sensitive materials on shared devices; clear the site's local storage to delete saved progress.

## GitHub Pages

1. Create a public repository named `recall-quiz`.
2. Upload `index.html` to the root of the `main` branch (and optionally this README and `.nojekyll`).
3. Open Settings → Pages → Build and deployment → Source: Deploy from a branch → main → / (root) → Save.
4. Open the URL shown in Pages settings.

## Input

- Text PDFs: numbered entries, with answer text preferably in bold. Uppercase headings become topic filters. A card is made per detected entry; nested lists remain attached to their parent.
- Plain text: `1. Question — Answer` or `1. Question: Answer`.
- JSON: array of `{ "q": "Question", "a": "Answer", "topic": "Topic", "type": "choice" }` or an exported deck.

The app builds fill-in-the-blank questions, uses other answers from the same deck as possible distractors, and falls back to self-graded recall when four options cannot be formed. Review/edit generated cards for ambiguities and errors. Image-only entries use the original page as a self-check; no OCR is performed. Reopen the original PDF if you resume and need to see those pages. The full-page image is not included in exported JSON. Original PDFs are not uploaded to the repository.

## Verification

The parser was tested with extracted text/font spans from a 14-page, four-section Russian history handout, both with and without zero-width numbering markers: 279 numbered items, including five image-only entries. JavaScript syntax and the demo's quiz-to-results flow were tested in Chromium. Live CDN loading and browser PDF extraction could not be verified in the development environment.
