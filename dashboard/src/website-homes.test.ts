import { describe, expect, it } from "vitest";
import { blankWebsiteHome, slugify, validateWebsiteHome, vacancyText, websiteMediaUrl } from "../legacy/src/lib/website-homes";
import { canOpenSection, workspaceSectionIds } from "../legacy/src/lib/workspace-sections";

const valid = { ...blankWebsiteHome("sapphire"), location: "Vauxhall, Lambeth", audience: "Men aged 18+", overview: "A three-bedroom shared setting in Vauxhall.", published: true };

describe("website homes", () => {
  it("accepts a neighbourhood and borough", () => {
    expect(validateWebsiteHome(valid)).toEqual({});
  });

  it("allows street and area but never a house number or postcode on the website", () => {
    expect(validateWebsiteHome({ ...valid, location: "Milne Park, New Addington" })).toEqual({});
    for (const location of ["24 Totterdown Street", "Tooting SW17 8TA", "Flat 2, Friday Road"]) {
      expect(validateWebsiteHome({ ...valid, location }).location).toMatch(/house number and postcode/);
    }
  });

  it("needs both map coordinates and a whole number of vacancies", () => {
    expect(validateWebsiteHome({ ...valid, map_lat: 51.4, map_lon: null }).map).toBeTruthy();
    expect(validateWebsiteHome({ ...valid, vacancies: 1.5 }).vacancies).toBeTruthy();
    expect(validateWebsiteHome({ ...valid, vacancies: 2, map_lat: 51.48, map_lon: -0.12 })).toEqual({});
  });

  it("builds web addresses and vacancy labels", () => {
    expect(slugify("Hematite House")).toBe("hematite-house");
    expect(vacancyText(null)).toBe("Not shown");
    expect(vacancyText(0)).toBe("No current vacancies");
    expect(vacancyText(1)).toBe("1 vacancy");
    expect(vacancyText(3)).toBe("3 vacancies");
  });

  it("serves photos shipped with the website from the website itself", () => {
    expect(websiteMediaUrl("/images/homes/sapphire-living.webp")).toMatch(/\/images\/homes\/sapphire-living\.webp$/);
    expect(websiteMediaUrl("abc/photo 1.jpg")).toMatch(/\/storage\/v1\/object\/public\/website-media\/abc\/photo%201\.jpg$/);
  });

  it("registers the two new tabs behind their own permission", () => {
    expect(workspaceSectionIds).toEqual(expect.arrayContaining(["settings.website", "hr.vacancies"]));
    expect(canOpenSection({ role: "manager", hr: true, sections: ["hr.vacancies"] }, "hr.vacancies")).toBe(true);
    expect(canOpenSection({ role: "manager", hr: true, sections: ["hr.recruitment"] }, "hr.vacancies")).toBe(false);
    expect(canOpenSection({ role: "manager", sections: ["settings.website"] }, "settings.website")).toBe(true);
  });

  it("keeps every house in one Homes area", () => {
    expect(workspaceSectionIds).toEqual(expect.arrayContaining(["homes.register"]));
    expect(workspaceSectionIds).not.toContain("qa.homes");
    expect(canOpenSection({ role: "manager", sections: ["homes.register"] }, "homes.register")).toBe(true);
    expect(canOpenSection({ role: "manager", sections: ["qa.overview"] }, "homes.register")).toBe(false);
  });
});
