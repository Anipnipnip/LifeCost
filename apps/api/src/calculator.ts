import { getCurrency } from "./data/currencies.js";
import { getCity } from "./data/reference.js";
import {
  createSampleRepository,
  type LifeCostRepository,
  SAMPLE_PROVENANCE,
} from "./repository.js";

/**
 * Salary simulation engine — rules version 1.0.0.
 *
 * Design rules (see docs/prd.md §6):
 * - All money math uses integer minor units; nothing is stored as a float.
 * - Missing category data is never treated as zero. Missing categories are
 *   excluded from the total and reported explicitly.
 * - Every assumption is returned to the client so the number is explainable.
 * - The result is a budgeting aid, not a promise about any person's spending.
 *
 * Changing any constant here requires bumping CALCULATOR_VERSION so stored
 * simulations remain explainable against the rules that produced them.
 */
export const CALCULATOR_VERSION = "rules-1.0.0" as const;

export interface CalculatorInput {
  citySlug: string;
  /** Gross or net monthly income in the city's local currency, major units. */
  monthlyNetIncome: number;
  householdSize: number;
  /** Optional per-category monthly budget overrides, major units. */
  categoryOverrides?: Record<string, number>;
}

export interface CalculatorCategoryResult {
  categoryCode: string;
  categoryName: string;
  basis: "sample-observation" | "user-override" | "missing";
  multiplier: number;
  unitAmountMinor: number | null;
  adjustedMonthlyMinor: number | null;
  adjustedMonthlyMajor: string | null;
  note: string | null;
}

export interface CalculatorResult {
  version: typeof CALCULATOR_VERSION;
  city: {
    slug: string;
    name: string;
    countryName: string;
    currencyCode: string;
  };
  currencyCode: string;
  inputs: { monthlyNetIncome: number; householdSize: number };
  assumptions: { code: string; text: string }[];
  categories: CalculatorCategoryResult[];
  totals: {
    monthlyEssentialsMinor: number;
    monthlyEssentialsMajor: string;
    annualEssentialsMinor: number;
    annualEssentialsMajor: string;
    monthlyRemainingMinor: number | null;
    monthlyRemainingMajor: string | null;
    savingsRatePercent: number | null;
    completeness: {
      categoriesProvided: number;
      categoriesMissing: number;
      coveragePercent: number;
    };
  };
  warnings: { code: string; message: string }[];
  provenance: typeof SAMPLE_PROVENANCE;
  meta: { generatedAt: string; disclaimer: string };
}

const ASSUMPTIONS: { code: string; text: string }[] = [
  {
    code: "housing-1br",
    text: "Housing assumes one city-centre one-bedroom apartment regardless of household size.",
  },
  {
    code: "food-per-person",
    text: "Food and groceries scale linearly with household size.",
  },
  {
    code: "transport-per-person",
    text: "Transport assumes one monthly public transport pass per person.",
  },
  {
    code: "utilities-shared",
    text: "Utilities scale by 30% per additional person after the first.",
  },
  {
    code: "education-children",
    text: "Education assumes one preschool place per person beyond the second (treated as children).",
  },
  {
    code: "net-income",
    text: "Income is treated as monthly net (take-home) in the city's local currency.",
  },
  {
    code: "no-tax-model",
    text: "No income tax, social contributions, or one-off costs are modelled.",
  },
];

const MULTIPLIERS: Record<string, (householdSize: number) => number> = {
  HOUSING: () => 1,
  FOOD: (n) => n,
  TRANSPORT: (n) => n,
  HEALTHCARE: (n) => n,
  UTILITIES: (n) => 1 + 0.3 * Math.max(0, n - 1),
  EDUCATION: (n) => Math.max(0, n - 2),
  ENTERTAINMENT: (n) => n,
};

export type CalculatorOutcome =
  | { ok: true; result: CalculatorResult }
  | { ok: false; code: string; message: string };

export function calculate(
  input: CalculatorInput,
  repository: LifeCostRepository = createSampleRepository(),
): CalculatorOutcome {
  const cityRecord = getCity(input.citySlug);
  if (!cityRecord) {
    return {
      ok: false,
      code: "CITY_NOT_FOUND",
      message: `Unknown city "${input.citySlug}".`,
    };
  }
  const detail = repository.getCityDetail(cityRecord.slug);
  if (!detail) {
    return {
      ok: false,
      code: "CITY_NOT_FOUND",
      message: `No data for city "${input.citySlug}".`,
    };
  }
  const currency = getCurrency(cityRecord.currencyCode);
  if (!currency) {
    return {
      ok: false,
      code: "CURRENCY_UNSUPPORTED",
      message: `No currency data for ${cityRecord.currencyCode}.`,
    };
  }
  const scale = 10 ** currency.minorUnit;

  if (!Number.isFinite(input.monthlyNetIncome) || input.monthlyNetIncome < 0) {
    return {
      ok: false,
      code: "INVALID_INCOME",
      message: "Monthly income must be a non-negative number.",
    };
  }
  const householdSize = Math.trunc(input.householdSize);
  if (
    !Number.isFinite(householdSize) ||
    householdSize < 1 ||
    householdSize > 12
  ) {
    return {
      ok: false,
      code: "INVALID_HOUSEHOLD",
      message: "Household size must be between 1 and 12.",
    };
  }

  const incomeMinor = Math.round(input.monthlyNetIncome * scale);
  const overrides = input.categoryOverrides ?? {};
  const warnings: CalculatorResult["warnings"] = [];

  const categories: CalculatorCategoryResult[] = detail.categories.map(
    (row) => {
      const householdScale = MULTIPLIERS[row.category.code];
      const multiplier = householdScale ? householdScale(householdSize) : 1;

      const overrideMajor = overrides[row.category.code];
      if (
        overrideMajor !== undefined &&
        Number.isFinite(overrideMajor) &&
        overrideMajor >= 0
      ) {
        const unitMinor = Math.round(overrideMajor * scale);
        const adjusted = Math.round(unitMinor * multiplier);
        return {
          categoryCode: row.category.code,
          categoryName: row.category.name,
          basis: "user-override",
          multiplier,
          unitAmountMinor: unitMinor,
          adjustedMonthlyMinor: adjusted,
          adjustedMonthlyMajor: (adjusted / scale).toFixed(currency.minorUnit),
          note: "Your override replaced the reference figure.",
        };
      }

      if (row.amountMinor === null) {
        return {
          categoryCode: row.category.code,
          categoryName: row.category.name,
          basis: "missing",
          multiplier,
          unitAmountMinor: null,
          adjustedMonthlyMinor: null,
          adjustedMonthlyMajor: null,
          note: "No observation available. Excluded from the total — not counted as zero.",
        };
      }

      const adjusted = Math.round(row.amountMinor * multiplier);
      return {
        categoryCode: row.category.code,
        categoryName: row.category.name,
        basis: "sample-observation",
        multiplier,
        unitAmountMinor: row.amountMinor,
        adjustedMonthlyMinor: adjusted,
        adjustedMonthlyMajor: (adjusted / scale).toFixed(currency.minorUnit),
        note: null,
      };
    },
  );

  const provided = categories.filter((c) => c.adjustedMonthlyMinor !== null);
  const missing = categories.filter((c) => c.adjustedMonthlyMinor === null);
  const totalMinor = provided.reduce(
    (sum, c) => sum + (c.adjustedMonthlyMinor ?? 0),
    0,
  );
  const remainingMinor = incomeMinor - totalMinor;
  const savingsRate =
    incomeMinor > 0 ? (remainingMinor / incomeMinor) * 100 : null;

  if (missing.length > 0) {
    warnings.push({
      code: "PARTIAL_COVERAGE",
      message: `${missing.length} category(ies) have no data and are excluded from the total. The real essential cost is therefore at least the figure shown.`,
    });
  }
  if (incomeMinor > 0 && totalMinor > incomeMinor) {
    warnings.push({
      code: "DEFICIT",
      message:
        "Essential costs exceed the stated income for this household size.",
    });
  }
  if (currency.minorUnit === 0) {
    warnings.push({
      code: "ROUNDING",
      message: `${currency.code} has no minor unit; figures are rounded to whole ${currency.name}.`,
    });
  }

  const coveragePercent =
    categories.length === 0 ? 0 : (provided.length / categories.length) * 100;

  return {
    ok: true,
    result: {
      version: CALCULATOR_VERSION,
      city: {
        slug: cityRecord.slug,
        name: cityRecord.name,
        countryName: detail.country.name,
        currencyCode: cityRecord.currencyCode,
      },
      currencyCode: cityRecord.currencyCode,
      inputs: { monthlyNetIncome: input.monthlyNetIncome, householdSize },
      assumptions: ASSUMPTIONS,
      categories,
      totals: {
        monthlyEssentialsMinor: totalMinor,
        monthlyEssentialsMajor: (totalMinor / scale).toFixed(
          currency.minorUnit,
        ),
        annualEssentialsMinor: totalMinor * 12,
        annualEssentialsMajor: ((totalMinor * 12) / scale).toFixed(
          currency.minorUnit,
        ),
        monthlyRemainingMinor: remainingMinor,
        monthlyRemainingMajor: (remainingMinor / scale).toFixed(
          currency.minorUnit,
        ),
        savingsRatePercent: savingsRate,
        completeness: {
          categoriesProvided: provided.length,
          categoriesMissing: missing.length,
          coveragePercent,
        },
      },
      warnings,
      provenance: SAMPLE_PROVENANCE,
      meta: {
        generatedAt: new Date().toISOString(),
        disclaimer:
          "Budgeting aid built from editorial cost estimates, not observed prices. Not financial advice and not a guarantee of real-world costs.",
      },
    },
  };
}
