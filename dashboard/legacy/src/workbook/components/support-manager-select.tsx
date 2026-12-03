"use client";

import { useState } from "react";
import { MaintenanceSelectField } from "@/components/maintenance-select";

export type SupportOption = { id: string; name: string };
const none = "none";

/** Styled "Support manager" choice that posts support_manager_id with its form. */
export function SupportManagerSelect({ id, options, current }: { id: string; options: SupportOption[]; current?: SupportOption | null }) {
  const [value, setValue] = useState(current?.id ?? none);
  // Keep the saved person in the list even if they are outside the current choices.
  const choices = current && !options.some(option => option.id === current.id) ? [current, ...options] : options;
  return <div>
    <MaintenanceSelectField name={id} label="Support manager" value={value} onChange={setValue}
      options={[{ value: none, label: "None" }, ...choices.map(option => ({ value: option.id, label: option.name }))]} />
    <input type="hidden" name="support_manager_id" value={value === none ? "" : value} />
  </div>;
}
