# Summer-ai-zer

Run `npm ci` and `npm run dev`, then open the Vite URL printed in the terminal.

Article summaries use the existing `RAPID_API_ARTICLE_KEY` in `.env.local`. Set the same variable in Vercel for deployment.

The document upload selector is commented out in `Demo.jsx`. Its local sentence-extraction code remains available for later work and does not require another API.

Run checks with `node --test tests/*.test.js`, `npm run lint`, and `npm run build`.
