import { createServer } from "node:http";
import { handlePrivateRequest } from "./private.mjs";
import { handleMcpRequest, handleProtectedResourceMetadata } from "./mcp.mjs";

createServer((request, response) => {
  const path = new URL(request.url || "/", "http://localhost").pathname;
  if (path === "/mcp" || path === "/api/mcp") return handleMcpRequest(request, response);
  if (path.startsWith("/.well-known/oauth-protected-resource") || path === "/api/oauth-protected-resource") return handleProtectedResourceMetadata(request, response);
  return handlePrivateRequest(request, response);
}).listen(3003, "127.0.0.1", () => {
  console.log("Protected local account service ready on 127.0.0.1:3003");
});
