// Remote MCP server of the Pearl dashboard (Streamable HTTP, stateless).
// ChatGPT signs the person in through Supabase Auth's OAuth 2.1 server and the
// dashboard's /oauth/consent page; this endpoint only accepts those Supabase
// access tokens and then acts as that person, so database permissions apply.
import { createClient } from "@supabase/supabase-js";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { registerPearlTools, SERVER_INSTRUCTIONS } from "./mcp-tools.mjs";

// Who may connect an assistant. Only the director for now (decided 06/12/2026).
const ALLOWED_ROLES = new Set(["director"]);
const MCP_PATH = "/mcp";

let clients;
function supabaseClients() {
  if (clients) return clients;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publicKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!url || !publicKey || !secret) throw new Error("Supabase credentials are missing from the server environment.");
  const options = { auth: { autoRefreshToken: false, persistSession: false } };
  clients = {
    url,
    secret,
    admin: createClient(url, secret, options),
    auth: createClient(url, publicKey, options),
    asUser: (token) => createClient(url, publicKey, { ...options, global: { headers: { Authorization: `Bearer ${token}` } } }),
  };
  return clients;
}

export function publicOrigin(request) {
  const configured = process.env.PEARL_MCP_PUBLIC_URL?.replace(/\/$/, "");
  if (configured) return configured;
  const host = String(request.headers["x-forwarded-host"] || request.headers.host || "localhost").split(",")[0].trim();
  const local = /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host);
  const proto = String(request.headers["x-forwarded-proto"] || (local ? "http" : "https")).split(",")[0].trim();
  return `${proto}://${host}`;
}

export function protectedResourceMetadata(origin, supabaseUrl) {
  return {
    resource: `${origin}${MCP_PATH}`,
    authorization_servers: [`${supabaseUrl.replace(/\/$/, "")}/auth/v1`],
    bearer_methods_supported: ["header"],
    scopes_supported: ["openid", "email", "profile"],
    resource_name: "Pearl Connexions dashboard",
    resource_documentation: origin,
  };
}

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Authorization, Content-Type, Accept, Mcp-Protocol-Version, Mcp-Session-Id, Last-Event-ID",
  "Access-Control-Expose-Headers": "WWW-Authenticate, Mcp-Session-Id",
};

function sendJson(response, status, body, headers = {}) {
  response.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...CORS, ...headers });
  response.end(JSON.stringify(body));
}

const rpcError = (message, code = -32000) => ({ jsonrpc: "2.0", error: { code, message }, id: null });

async function readBody(request) {
  if (request.body !== undefined) return typeof request.body === "string" ? JSON.parse(request.body || "null") : request.body;
  let raw = "";
  for await (const chunk of request) {
    raw += chunk;
    if (Buffer.byteLength(raw) > 1_000_000) throw new Error("Request too large.");
  }
  return raw ? JSON.parse(raw) : undefined;
}

/** Checks the bearer token with Supabase Auth and returns who is calling. */
async function authenticate(request) {
  const token = String(request.headers.authorization || "").match(/^Bearer\s+(.+)$/i)?.[1]?.trim();
  if (!token) return { status: 401, error: "invalid_request", message: "Sign in to the Pearl dashboard to use this connection." };
  const { auth, admin, asUser } = supabaseClients();
  const verified = await auth.auth.getUser(token);
  if (verified.error || !verified.data.user) return { status: 401, error: "invalid_token", message: "Your sign-in has expired. Connect again." };
  const user = verified.data.user;
  const { data: profile, error } = await admin.from("profiles").select("display_name,role,manager_id").eq("id", user.id).maybeSingle();
  if (error) throw new Error(error.message);
  if (!profile || !ALLOWED_ROLES.has(profile.role)) return { status: 403, error: "insufficient_scope", message: "Only the director can connect an assistant to the Pearl dashboard." };
  return { user: { id: user.id, email: user.email, name: profile.display_name || user.email || "Director", role: profile.role, managerId: profile.manager_id }, db: asUser(token) };
}

let schemaCache;
function schemaColumns() {
  const { url, secret } = supabaseClients();
  schemaCache ??= fetch(`${url}/rest/v1/`, { headers: { apikey: secret, Authorization: `Bearer ${secret}`, Accept: "application/openapi+json" } })
    .then(response => response.ok ? response.json() : Promise.reject(new Error(`Schema ${response.status}`)))
    .then(spec => Object.fromEntries(Object.entries(spec.definitions ?? {}).map(([table, definition]) => [table, Object.keys(definition.properties ?? {})])))
    .catch(error => { schemaCache = undefined; throw error; });
  return schemaCache;
}

export async function handleProtectedResourceMetadata(request, response) {
  if (request.method === "OPTIONS") { response.writeHead(204, CORS); return response.end(); }
  if (request.method !== "GET") return sendJson(response, 405, { error: "Method not allowed." }, { Allow: "GET, OPTIONS" });
  try {
    return sendJson(response, 200, protectedResourceMetadata(publicOrigin(request), supabaseClients().url), { "Cache-Control": "public, max-age=300" });
  } catch (error) {
    return sendJson(response, 500, { error: error instanceof Error ? error.message : "Unavailable." });
  }
}

export async function handleMcpRequest(request, response) {
  if (request.method === "OPTIONS") { response.writeHead(204, CORS); return response.end(); }
  const origin = publicOrigin(request);
  const challenge = (error, description) => `Bearer error="${error}", error_description="${description}", resource_metadata="${origin}/.well-known/oauth-protected-resource${MCP_PATH}"`;
  try {
    const caller = await authenticate(request);
    if (caller.status) return sendJson(response, caller.status, rpcError(caller.message), { "WWW-Authenticate": challenge(caller.error, caller.message) });
    // Stateless server: every request is a single JSON-RPC exchange over POST.
    if (request.method !== "POST") return sendJson(response, 405, rpcError("Method not allowed."), { Allow: "POST, OPTIONS" });
    let body;
    try { body = await readBody(request); } catch (error) { return sendJson(response, 400, rpcError(error instanceof Error ? error.message : "Invalid request.", -32700)); }

    const server = new McpServer({ name: "pearl-connexions-dashboard", title: "Pearl Connexions dashboard", version: "1.0.0" }, { instructions: SERVER_INSTRUCTIONS });
    registerPearlTools(server, { db: caller.db, admin: supabaseClients().admin, user: caller.user, origin, schemaColumns });
    const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
    response.on("close", () => { void transport.close(); void server.close(); });
    Object.entries(CORS).forEach(([name, value]) => response.setHeader(name, value));
    await server.connect(transport);
    await transport.handleRequest(request, response, body);
  } catch (error) {
    if (!response.headersSent) sendJson(response, 500, rpcError(error instanceof Error ? error.message : "The dashboard could not answer.", -32603));
  }
}
