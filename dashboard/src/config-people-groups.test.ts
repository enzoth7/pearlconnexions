import { describe, expect, it } from "vitest";
import { peopleGroups } from "@/components/config-people-frame";
import type { ConfigPerson } from "@/lib/config-directory";

const person = (name: string, roleTitle: string | null, qaMemberId?: string) => ({
  key: name, name, email: "", role: "Manager",
  manager: roleTitle === undefined ? null : { role_title: roleTitle },
  user: qaMemberId ? { qaMemberId } : null,
}) as unknown as ConfigPerson;

describe("Users & permissions list groups", () => {
  it("puts house and deputy managers first and keeps everyone else under the management team", () => {
    const groups = peopleGroups([
      person("Joel", "Director"),
      person("Caiden", "House Manager"),
      person("Lucy", "Deputy Manager"),
      person("Renee", "Business Development"),
      person("Test", null),
    ]);
    expect(groups.map(group => group.title)).toEqual(["Deputy & house managers", "Management team"]);
    expect(groups[0].people.map(p => p.name)).toEqual(["Caiden", "Lucy"]);
    expect(groups[1].people.map(p => p.name)).toEqual(["Joel", "Renee", "Test"]);
  });

  it("hides a group with nobody in it", () => {
    expect(peopleGroups([person("Joel", "Director")]).map(group => group.title)).toEqual(["Management team"]);
  });
});
