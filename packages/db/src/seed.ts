/**
 * Seed data provenance:
 *
 * - Currencies: ISO 4217 currency codes. Public reference data; no attribution required.
 * - Countries: ISO 3166-1 alpha-2/alpha-3 codes, region/subregion from UN M.49 standard.
 *   Public reference data; no attribution required.
 * - Cities: Representative major cities per seeded country. Timezones from IANA Time Zone Database.
 * - Cost categories: LifeCost internal taxonomy (aligned with PRD §8 FR-03 initial category taxonomy).
 *   These are structural categories, not price observations — no cost figures are fabricated.
 *
 * No price observations are seeded. Missing data is never represented as zero.
 */

import { closeDb, getDb } from "./index.js";
import * as schema from "./schema.js";

async function seed() {
  console.log("🌱 Starting database seed...");
  const db = getDb();

  // 1. Currencies
  console.log("Seeding currencies...");
  const currencyData = [
    { code: "IDR", name: "Indonesian Rupiah", minorUnit: 0 },
    { code: "USD", name: "United States Dollar", minorUnit: 2 },
    { code: "EUR", name: "Euro", minorUnit: 2 },
    { code: "JPY", name: "Japanese Yen", minorUnit: 0 },
  ];
  for (const c of currencyData) {
    await db.insert(schema.currencies).values(c).onConflictDoNothing();
  }

  // 2. Countries
  console.log("Seeding countries...");
  const countryData = [
    {
      iso2: "ID",
      iso3: "IDN",
      name: "Indonesia",
      region: "Asia",
      subregion: "South-Eastern Asia",
      capital: "Jakarta",
      defaultCurrencyCode: "IDR",
    },
    {
      iso2: "DE",
      iso3: "DEU",
      name: "Germany",
      region: "Europe",
      subregion: "Western Europe",
      capital: "Berlin",
      defaultCurrencyCode: "EUR",
    },
    {
      iso2: "JP",
      iso3: "JPN",
      name: "Japan",
      region: "Asia",
      subregion: "Eastern Asia",
      capital: "Tokyo",
      defaultCurrencyCode: "JPY",
    },
    {
      iso2: "US",
      iso3: "USA",
      name: "United States",
      region: "Americas",
      subregion: "Northern America",
      capital: "Washington, D.C.",
      defaultCurrencyCode: "USD",
    },
  ];

  const countryRows: Record<string, string> = {};
  for (const c of countryData) {
    const [row] = await db
      .insert(schema.countries)
      .values(c)
      .onConflictDoUpdate({
        target: schema.countries.iso2,
        set: { name: c.name },
      })
      .returning({ id: schema.countries.id, iso2: schema.countries.iso2 });
    if (row) {
      countryRows[row.iso2] = row.id;
    }
  }

  // 3. Cities
  console.log("Seeding cities...");
  const cityData = [
    {
      countryIso: "ID",
      name: "Jakarta",
      asciiName: "Jakarta",
      timezone: "Asia/Jakarta",
    },
    {
      countryIso: "ID",
      name: "Bali",
      asciiName: "Bali",
      timezone: "Asia/Makassar",
    },
    {
      countryIso: "DE",
      name: "Berlin",
      asciiName: "Berlin",
      timezone: "Europe/Berlin",
    },
    {
      countryIso: "JP",
      name: "Tokyo",
      asciiName: "Tokyo",
      timezone: "Asia/Tokyo",
    },
    {
      countryIso: "US",
      name: "New York",
      asciiName: "New York",
      timezone: "America/New_York",
    },
  ];

  for (const city of cityData) {
    const countryId = countryRows[city.countryIso];
    if (countryId) {
      await db
        .insert(schema.cities)
        .values({
          countryId,
          name: city.name,
          asciiName: city.asciiName,
          timezone: city.timezone,
          status: "active",
        })
        .onConflictDoNothing();
    }
  }

  // 4. Cost Categories
  console.log("Seeding cost categories...");
  const categories = [
    {
      code: "HOUSING",
      name: "Housing & Accommodation",
      description: "Rent, utilities, maintenance",
    },
    {
      code: "FOOD",
      name: "Food & Groceries",
      description: "Supermarket groceries, dining out",
    },
    {
      code: "TRANSPORT",
      name: "Transportation",
      description: "Public transit, fuel, vehicle ownership",
    },
    {
      code: "HEALTHCARE",
      name: "Healthcare & Wellness",
      description: "Insurance, pharmacy, fitness",
    },
    {
      code: "UTILITIES",
      name: "Utilities & Internet",
      description: "Electricity, water, broadband",
    },
    {
      code: "EDUCATION",
      name: "Education & Development",
      description: "Tuition, books, courses",
    },
    {
      code: "ENTERTAINMENT",
      name: "Leisure & Entertainment",
      description: "Culture, dining, hobbies",
    },
  ];

  for (const cat of categories) {
    await db.insert(schema.costCategories).values(cat).onConflictDoNothing();
  }

  console.log("✅ Database seed completed successfully!");
  await closeDb();
}

seed().catch(async (err) => {
  console.error("❌ Seed failed:", err);
  await closeDb();
  process.exit(1);
});
