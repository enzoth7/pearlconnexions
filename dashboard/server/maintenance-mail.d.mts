export function maintenanceRecipient(escalated: boolean): string;
export function maintenanceEmail(input: { record: Record<string, unknown>; homeName: string; escalation: { escalated_by_name: string } | null; link: string }): { subject: string; html: string };
