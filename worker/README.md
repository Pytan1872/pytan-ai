# Pytan AI Gateway
A provider-neutral Cloudflare Worker starter for the Pytan AI workspace. It is intentionally not deployed or connected to the public app yet.

## Endpoints
- GET /api/health — generic health status; does not expose configuration.
- POST /api/v1/generate — authenticated text generation for OpenAI, Anthropic or Google Gemini.

Request JSON shape: provider, messages (role/content objects), and optional max_output_tokens. The model is selected by a server-side environment variable, not by browser input. Responses use provider, model, text and usage fields.

## Required server secrets
- PYTAN_ACCESS_TOKEN — long random secret for gateway authentication.
- OPENAI_API_KEY, ANTHROPIC_API_KEY, GOOGLE_API_KEY — add only explicitly approved providers.
- OPENAI_MODEL, ANTHROPIC_MODEL, GOOGLE_MODEL — select only after checking current pricing and availability.

API keys and the access token must use encrypted platform secrets. Never commit them to Git.

## Local checks
Run npm run test:gateway from the repository root. Tests do not contact AI providers and require no API keys.

## Safety boundaries
- Exact-origin CORS allowlist; no wildcard origins.
- Private bearer-token gate for generation.
- Fixed provider endpoints; clients cannot supply arbitrary URLs.
- Request body capped at 64 KB; combined prompt text capped at 50,000 characters.
- Output cap of 2,048 tokens per call; default 1,024.
- Sanitised provider errors; no prompt or response logging.
- No provider configured by default and no automatic spending.
- A per-request token ceiling is not a monthly budget. Production requires durable per-user rate limits and spend controls.

## Deployment is deliberately gated
Do not deploy publicly until per-user authentication and credential rotation, durable rate/spend controls, approved providers/models/data terms, and end-to-end frontend tests exist. A single shared browser token is not suitable for a public client.

This is a tested backend foundation only. It does not make API calls until valid server-side secrets and model configuration are provided.
