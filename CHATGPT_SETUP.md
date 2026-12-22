# ChatGPT setup

The chat widget sends messages to the Express server at `/api/chat`. The
OpenAI key stays on the server and must never use a `VITE_` environment
variable.

## Local development

1. Install dependencies with `npm install`.
2. Set `OPENAI_API_KEY` in the server environment.
3. Run `npm run server` and `npm run dev` in separate terminals.
4. Open `http://localhost:3000`.

Vite proxies `/api` requests to the Express server on port `3001`.

## Production

Configure `OPENAI_API_KEY` as a server-side environment variable or GitHub
Actions/hosting secret, then run `npm start`. The Node server builds and serves
the frontend and handles `/api/chat`.

The chat endpoint is publicly reachable by default. Add authentication and
usage limits before exposing it on a public deployment to prevent unexpected
API charges. Never commit an actual API key.
