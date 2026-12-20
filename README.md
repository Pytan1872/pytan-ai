# Pytan AI — Creative Command Centre

A free-first, responsive creative operations workspace for Pytan Studios. It coordinates ChatGPT, Claude and Gemini through a straightforward human-in-the-loop workflow.

## Current capabilities
- Responsive desktop and mobile workspace.
- Create, edit, organise and delete design projects.
- Discipline-aware creative briefs and project stages.
- Generate role-specific prompts for ChatGPT, Claude and Gemini.
- Prepare independent, strategy-first, critique-first, visual-research and relay workflows.
- Capture each assistant's response and build a synthesis prompt.
- Save sessions locally and export/import JSON backups.

## Simple collaboration workflow
1. Write the task once in Pytan AI.
2. Generate the prompts for ChatGPT, Claude and Gemini.
3. Open each assistant, submit its prompt and collect the answers.
4. Paste the answers into Pytan AI and generate a synthesis prompt.
5. Send the synthesis to the assistant you want to make the final decision.

This is currently a guided relay, not automatic model-to-model messaging. It does not sign into consumer AI subscriptions or read their conversations.

## Cloudflare gateway status
A live Cloudflare Worker named `pytan-ai-gateway` has been deployed to:

- Health endpoint: https://pytan-ai-gateway.pytanstudios.workers.dev/api/health
- Generation endpoint: https://pytan-ai-gateway.pytanstudios.workers.dev/api/v1/generate

The gateway has server-side adapters for OpenAI, Anthropic and Google Gemini. It is deliberately locked until provider credentials and a private access credential are configured. At present, no provider API keys are stored on the Worker, and the public app does not call the gateway yet. The health endpoint only confirms that the gateway is running; it does not mean any model provider is connected.

**Important:** ChatGPT Plus/Free, Claude subscriptions and Gemini consumer subscriptions do not automatically provide API access to a third-party app. Direct automatic generation requires API access from each provider, which may incur separate usage charges. Do not place API keys in browser JavaScript, GitHub source files or chat messages.

The GitHub workflow at `.github/workflows/cloudflare-worker.yml` is an optional CI deployment route. The currently deployed Worker was uploaded directly through the authenticated Cloudflare connection.

## Data and privacy
Projects and sessions are stored in the current browser's local storage; they do not sync across devices. Export regular backups. Do not send confidential client material to external AI services unless permitted by the client.

## Tests
Run gateway unit tests with `npm run test:gateway`. Run browser tests with `npm test` (Node.js 22+ and installed dependencies required).

## Hosting
The workspace remains hosted on GitHub Pages: https://pytan1872.github.io/pytan-ai/
