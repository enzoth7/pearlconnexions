import type { IncomingMessage, ServerResponse } from "node:http";

export function publicOrigin(request: { headers: Record<string, string | string[] | undefined> }): string;
export function protectedResourceMetadata(origin: string, supabaseUrl: string): { resource: string; authorization_servers: string[]; bearer_methods_supported: string[]; scopes_supported: string[]; resource_name: string; resource_documentation: string };
export function handleMcpRequest(request: IncomingMessage, response: ServerResponse): Promise<void>;
export function handleProtectedResourceMetadata(request: IncomingMessage, response: ServerResponse): Promise<void>;
