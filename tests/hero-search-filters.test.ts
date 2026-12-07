import { describe, expect, it } from "bun:test";
import { INITIAL_FILTERS } from "@/components/properties/constants";
import {
  buildPropertiesSearchHref,
  parsePropertyFilterParams,
} from "@/components/properties/use-property-filters";

describe("Hero search redirect & properties URL filter parsing", () => {
  it("builds clean /properties URLs with only non-default filters", () => {
    expect(buildPropertiesSearchHref({})).toBe("/properties");
    expect(
      buildPropertiesSearchHref({
        purpose: "all",
        search: "   ",
        location: "all",
        propertyType: "all",
      })
    ).toBe("/properties");

    expect(
      buildPropertiesSearchHref({
        purpose: "buy",
        search: "Beverly Hills",
        location: "california",
        propertyType: "estate",
      })
    ).toBe(
      "/properties?purpose=buy&search=Beverly+Hills&type=estate&location=california"
    );

    expect(
      buildPropertiesSearchHref({
        purpose: "rent",
        search: "Aspen",
      })
    ).toBe("/properties?purpose=rent&search=Aspen");
  });

  it("parses query parameters back into PropertyFilters cleanly", () => {
    const buyParams = new URLSearchParams(
      "purpose=buy&search=Villa+Lumina&type=estate&location=california&bhk=4"
    );
    const parsedBuy = parsePropertyFilterParams(buyParams);
    expect(parsedBuy.purpose).toBe("buy");
    expect(parsedBuy.search).toBe("Villa Lumina");
    expect(parsedBuy.propertyType).toBe("estate");
    expect(parsedBuy.location).toBe("california");
    expect(parsedBuy.bhk).toBe("4");
    expect(parsedBuy.maxBudget).toBe(50000000);

    const rentParams = new URLSearchParams("purpose=rent&q=Tribeca");
    const parsedRent = parsePropertyFilterParams(rentParams);
    expect(parsedRent.purpose).toBe("rent");
    expect(parsedRent.search).toBe("Tribeca");
    expect(parsedRent.maxBudget).toBe(50000);

    const invalidParams = new URLSearchParams(
      "purpose=invalid&type=castle&bhk=99"
    );
    expect(parsePropertyFilterParams(invalidParams)).toEqual(INITIAL_FILTERS);
  });
});
