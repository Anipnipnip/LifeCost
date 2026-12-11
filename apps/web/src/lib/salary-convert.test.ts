import { describe, expect, it } from "vitest";
import { convertSalary } from "./salary-convert";

const rates = { IDR: 18405, MYR: 4.1685, USD: 1 };

describe("convertSalary", () => {
  it("keeps the stored amount for the same currency", () => {
    expect(convertSalary("15000000", "IDR", "IDR", rates)).toBe("15000000");
    expect(convertSalary("4500.50", "IDR", "IDR", undefined)).toBe("4500.50");
  });

  it("converts through USD for a different currency", () => {
    expect(convertSalary("18405000", "IDR", "USD", rates)).toBe("1000");
    expect(convertSalary("18405000", "IDR", "MYR", rates)).toBe("4168.5");
  });

  it("returns null instead of guessing when a rate is missing", () => {
    expect(convertSalary("1000", "IDR", "JPY", rates)).toBeNull();
    expect(convertSalary("1000", "IDR", "MYR", undefined)).toBeNull();
    expect(convertSalary("abc", "IDR", "MYR", rates)).toBeNull();
  });
});
