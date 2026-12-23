import { describe, expect, it } from "vitest";
import { DEFAULT_MOIS_FORM_TYPE, normalizeMoisFormType } from "./index";

describe("MOIS form type", () => {
  it("is an Attachment unless a form names another type MOIS accepts", () => {
    expect(DEFAULT_MOIS_FORM_TYPE).toBe("ATTACHMENT");
    for (const value of [undefined, null, "", "TEST", "WEBCLIENT", "form", "nonsense"]) expect(normalizeMoisFormType(value)).toBe("ATTACHMENT");
    expect(normalizeMoisFormType(" calculator ")).toBe("CALCULATOR");
    expect(normalizeMoisFormType("TESTFORM")).toBe("TESTFORM");
  });
});
