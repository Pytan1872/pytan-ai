"use strict";
const JSON_HEADERS = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" };
const MAX_BODY_BYTES = 64 * 1024;
const MAX_OUTPUT_TOKENS = 2048;
const PROVIDERS = new Set(["openai", "anthropic", "google"]);
function json(data, status = 200, headers = {}) { return new Response(JSON.stringify(data), { status, headers: { ...JSON_HEADERS, ...headers } }); }
function corsHeaders(origin, env) { const allowed = (env.ALLOWED_ORIGIN || "").trim(); if (!allowed || origin !== allowed) return {}; return { "access-control-allow-origin": allowed, "access-control-allow-methods": "GET, POST, OPTIONS", "access-control-allow-headers": "authorization, content-type", "vary": "Origin" }; }
function equalBytes(a, b) { if (a.length !== b.length) return false; let difference = 0; for (let i = 0; i < a.length; i += 1) difference |= a[i] ^ b[i]; return difference === 0; }
async function authorised(request, env) { const expected = env.PYTAN_ACCESS_TOKEN || ""; const supplied = request.headers.get("authorization") || ""; if (!expected || !supplied.startsWith("Bearer ")) return false; const encoder = new TextEncoder(); const [a, b] = await Promise.all([crypto.subtle.digest("SHA-256", encoder.encode(expected)), crypto.subtle.digest("SHA-256", encoder.encode(supplied.slice(7)))]); return equalBytes(new Uint8Array(a), new Uint8Array(b)); }
function validatePayload(payload) {
 if (!payload || typeof payload !== "object" || Array.isArray(payload)) return "Request must be a JSON object.";
 if (!PROVIDERS.has(payload.provider)) return "Choose a supported provider: openai, anthropic or google.";
 if (!Array.isArray(payload.messages) || payload.messages.length < 1 || payload.messages.length > 20) return "Supply between 1 and 20 messages.";
 for (const message of payload.messages) { if (!message || !["system", "user", "assistant"].includes(message.role) || typeof message.content !== "string" || !message.content.trim()) return "Each message needs a valid role and non-empty text content."; if (message.content.length > 20000) return "A message is too long."; }
 if (payload.messages.reduce((sum, item) => sum + item.content.length, 0) > 50000) return "Combined message content is too long."; 
 if (payload.max_output_tokens !== undefined && (!Number.isInteger(payload.max_output_tokens) || payload.max_output_tokens < 1 || payload.max_output_tokens > MAX_OUTPUT_TOKENS)) return "max_output_tokens must be an integer from 1 to 2048.";
 return null;
}
function configFor(provider, env) { if (provider === "openai") return { key: env.OPENAI_API_KEY, model: env.OPENAI_MODEL, url: "https://api.openai.com/v1/chat/completions" }; if (provider === "anthropic") return { key: env.ANTHROPIC_API_KEY, model: env.ANTHROPIC_MODEL, url: "https://api.anthropic.com/v1/messages" }; return { key: env.GOOGLE_API_KEY, model: env.GOOGLE_MODEL, url: "https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(env.GOOGLE_MODEL || "") + ":generateContent" }; }
function providerRequest(provider, config, payload) {
 const max = payload.max_output_tokens || 1024;
 if (provider === "openai") return { url: config.url, headers: { authorization: "Bearer " + config.key }, body: { model: config.model, messages: payload.messages, max_completion_tokens: max } };
 if (provider === "anthropic") { const system = payload.messages.filter(item => item.role === "system").map(item => item.content).join("\n\n"); return { url: config.url, headers: { "x-api-key": config.key, "anthropic-version": "2023-06-01" }, body: { model: config.model, max_tokens: max, ...(system ? { system } : {}), messages: payload.messages.filter(item => item.role !== "system") } }; }
 const contents = payload.messages.filter(item => item.role !== "system").map(item => ({ role: item.role === "assistant" ? "model" : "user", parts: [{ text: item.content }] })); const system = payload.messages.filter(item => item.role === "system").map(item => item.content).join("\n\n");
 return { url: config.url + "?key=" + encodeURIComponent(config.key), headers: {}, body: { contents, generationConfig: { maxOutputTokens: max }, ...(system ? { systemInstruction: { parts: [{ text: system }] } } : {}) } };
}
function normalise(provider, data, model) {
 if (provider === "openai") return { provider, model, text: data.choices?.[0]?.message?.content || "", usage: data.usage ? { input_tokens: data.usage.prompt_tokens, output_tokens: data.usage.completion_tokens } : null };
 if (provider === "anthropic") return { provider, model, text: (data.content || []).filter(part => part.type === "text").map(part => part.text).join("\n"), usage: data.usage ? { input_tokens: data.usage.input_tokens, output_tokens: data.usage.output_tokens } : null };
 const candidate = data.candidates?.[0]; return { provider, model, text: (candidate?.content?.parts || []).filter(part => part.text).map(part => part.text).join("\n"), usage: data.usageMetadata ? { input_tokens: data.usageMetadata.promptTokenCount, output_tokens: data.usageMetadata.candidatesTokenCount } : null };
}
export default { async fetch(request, env) {
 const origin = request.headers.get("origin") || ""; const cors = corsHeaders(origin, env);
 if (request.method === "OPTIONS") return cors["access-control-allow-origin"] ? new Response(null, { status: 204, headers: cors }) : new Response(null, { status: 403 });
 const url = new URL(request.url);
 if (url.pathname === "/api/health" && request.method === "GET") return json({ service: "Pytan AI Gateway", status: "ready", mode: "provider credentials required" }, 200, cors);
 if (url.pathname !== "/api/v1/generate" || request.method !== "POST") return json({ error: "Not found." }, 404, cors);
 if (!cors["access-control-allow-origin"]) return json({ error: "Origin not allowed." }, 403);
 if (!(await authorised(request, env))) return json({ error: "Unauthorised." }, 401, cors);
 if (Number(request.headers.get("content-length") || 0) > MAX_BODY_BYTES) return json({ error: "Request exceeds the 64 KB limit." }, 413, cors);
 let payload; try { const raw = await request.text(); if (new TextEncoder().encode(raw).byteLength > MAX_BODY_BYTES) return json({ error: "Request exceeds the 64 KB limit." }, 413, cors); payload = JSON.parse(raw); } catch { return json({ error: "Request body must be valid JSON." }, 400, cors); }
 const validationError = validatePayload(payload); if (validationError) return json({ error: validationError }, 400, cors);
 const config = configFor(payload.provider, env); if (!config.key || !config.model) return json({ error: "This provider is not configured on the server." }, 503, cors);
 const outgoing = providerRequest(payload.provider, config, payload);
 try { const upstream = await fetch(outgoing.url, { method: "POST", headers: { "content-type": "application/json", ...outgoing.headers }, body: JSON.stringify(outgoing.body), signal: AbortSignal.timeout(45000) }); if (!upstream.ok) return json({ error: "The AI provider rejected the request.", provider_status: upstream.status }, 502, cors); const result = normalise(payload.provider, await upstream.json(), config.model); if (!result.text) return json({ error: "The provider returned no text response." }, 502, cors); return json(result, 200, cors); } catch { return json({ error: "The provider request failed or timed out." }, 502, cors); }
} };
