import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";

type Row = Record<string, unknown>;
export type PearlToolContext = {
  db: unknown;
  admin: unknown;
  user: { id: string; email?: string; name: string; role: string; managerId: string | null };
  origin: string;
  schemaColumns: () => Promise<Record<string, string[]>>;
};
export const LONDON: string;
export const TABLES: Record<string, [string, string]>;
export const WITHHELD_KEYS: Set<string>;
export const SERVER_INSTRUCTIONS: string;
export class ToolError extends Error {}
export function todayInLondon(now?: Date): string;
export function addDays(isoDate: string, days: number): string;
export function withholdSensitive<T>(value: T): T;
export function checkSelect(select?: string): string;
export function checkColumn(column: string): string;
export function fitRows<T>(rows: T[], limit?: number): { rows: T[]; truncated: boolean };
export function effectiveStatus(action: object, now?: Date): string;
export function isActionClosed(action: object): boolean;
export function nextActionReference(workstreamName: string, workstreamReferences: string[], allReferences: string[]): string;
export function maintenanceProblems(record: { status: string; occurred_on: string; data?: Row; actions?: Row[] }): string[];
export function registerPearlTools(server: McpServer, ctx: PearlToolContext): void;
