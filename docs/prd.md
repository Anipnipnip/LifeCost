# Product Requirements Document (PRD)

## 1. Product summary

**LifeCost** is a Global Cost of Living Intelligence Platform that helps people evaluate the cost of living in countries and cities before working, studying, or relocating abroad.

**Tagline:** Know the cost before you move.

The product combines transparent cost observations, location comparison, budget estimation, salary scenarios, and data-quality context. Its central promise is decision support—not a guarantee that a particular lifestyle or saving outcome will occur.

## 2. Problem

People considering a move abroad often need to assemble information from disconnected sources. Figures may use different currencies, units, dates, household assumptions, or methodologies. Some popular cost-of-living websites provide city averages without enough context about sample size, freshness, or source quality.

This makes it difficult to answer:

- What does living in this city typically cost?
- Which expense categories drive the total?
- How comparable are two cities' figures?
- Could a particular salary cover an assumed lifestyle?
- How much might remain after estimated expenses?
- How reliable and current is the information?

## 3. Product vision

Make cost-of-living information easier to explore, compare, and interpret across the world, while being honest about the limits of available data.

## 4. Target users

### Primary

- Indonesians considering overseas employment.
- People considering long-term relocation.

### Secondary

- International students.
- Digital nomads.
- Long-term travelers.
- Families evaluating relocation.

### User needs

- Understand costs in local currency and optionally IDR.
- Compare locations using like-for-like categories and units.
- Adjust estimates for household and lifestyle assumptions.
- Understand source, date, coverage, and limitations.
- Save useful locations and scenarios when signed in.

## 5. Core jobs to be done

1. Explore a country and discover cities with available data.
2. Understand a city's cost profile and data limitations.
3. Compare two or more cities using comparable data.
4. Estimate a monthly budget based on explicit assumptions.
5. Test a salary scenario and estimate potential remaining balance.
6. Understand where each figure came from and how fresh it is.

## 6. Product principles

- Transparency over false precision.
- Useful global navigation without pretending to have complete global price data.
- Source provenance for published observations.
- Local currency as the canonical display; IDR conversion is supplementary.
- Comparable units and periods before comparing values.
- Missing is not zero.
- Distinguish facts, estimates, and user assumptions.
- Preserve historical observations.
- Privacy-conscious anonymous browsing.

## 7. Scope

### MVP / planned core experience

- Global country explorer and search.
- Country detail and available city list.
- City cost breakdown where verified data exists.
- Source, observation date, unit, currency, and quality indicators.
- City comparison with explicit missing-data handling.
- Basic living-cost calculator based on available observations and user assumptions.
- Salary/savings scenario using user-entered net income or clearly stated gross-income assumptions.
- Currency conversion with source and timestamp when an FX provider is integrated.
- Responsive interface and optional dark theme.

### Later capabilities

- User accounts and saved locations/simulations.
- Historical cost trends once sufficient comparable time-series data exists.
- Relocation comparison between origin and destination.
- Admin workflows for source management and data review.
- Automated recurring ingestion and data-quality monitoring.
- Neighborhood-level data if legally available and sufficiently reliable.

### Explicitly out of scope for initial MVP

- Guaranteed salary or employment recommendations.
- Official tax calculation across every jurisdiction.
- Immigration/legal advice.
- Real-time rent listings or property marketplace.
- User-generated public price submissions without moderation and provenance.
- AI-generated factual prices without source evidence.
- Complete coverage of every city and category on day one.

## 8. Functional requirements

### FR-01 Global explorer

- Display a world map or map-based explorer.
- Allow users to select a country and navigate to country details.
- Provide text search for countries and supported cities.
- Communicate data coverage separately from geographic availability.
- Do not imply that a country has city-level data merely because it appears on the map.

### FR-02 Country details

Show, where available:

- Country name, ISO code, flag, region, capital, currency.
- Available cities.
- Data coverage summary.
- Sources and latest observation dates.
- Clear unavailable states.

### FR-03 City details

Show:

- City identity and country.
- Cost categories with values only when supported by observations.
- Local currency and normalized unit/period.
- Source and observation date.
- Data quality/freshness information.
- Actions to compare and estimate a budget.

Initial category taxonomy:

- Housing / rent
- Food / groceries
- Restaurants
- Transportation
- Utilities
- Internet / communication
- Healthcare
- Education
- Personal care
- Entertainment
- Other daily expenses

Categories may have subcategories and different measurement units. Do not force incomparable observations into one total.

### FR-04 Comparison

- Compare at least two locations.
- Compare only compatible categories, units, and periods.
- Mark unavailable or non-comparable values explicitly.
- Display currency conversion assumptions and FX timestamp.
- Do not substitute missing values with zero.
- Explain when the comparison is based on different observation dates or sources.

### FR-05 Living-cost calculator

Inputs may include:

- Destination city.
- Number of adults and children.
- Housing type or user-entered rent.
- Lifestyle assumptions.
- Transport mode.
- Optional category-level overrides.

Outputs:

- Estimated monthly expense by category.
- Total estimated monthly expenses.
- Local currency and optional IDR equivalent.
- Assumptions and data coverage.
- Missing categories and excluded costs.

Every estimate must be reproducible from documented inputs and a calculation version. If a required input is missing, request it or show a range; do not invent it.

### FR-06 Salary and savings simulator

Inputs:

- Destination city.
- Salary amount.
- Currency.
- Gross or net designation.
- Pay frequency.
- User assumptions for deductions or taxes, if any.

Outputs:

- Estimated expenses.
- Estimated remaining balance.
- Monthly and annualized scenario.
- Assumptions and limitations.

If the user provides gross salary and reliable tax logic is unavailable, do not invent net income. Ask for net salary or allow the user to enter an explicit deduction assumption. Never label the result as an official tax calculation.

### FR-07 Currency conversion

- Store canonical observations in their source/local currency.
- Convert for display using a dated FX rate and named source.
- Show conversion timestamp.
- Distinguish FX conversion from purchasing-power parity (PPP).
- Do not silently use stale or unavailable rates.

### FR-08 Data quality and provenance

For each location/category or dataset, communicate:

- Availability.
- Completeness.
- Freshness.
- Source identity.
- Observation date.
- Methodology where known.
- Confidence/quality status and its explanation.

Quality labels such as High, Moderate, Limited, and Unrated must be derived from a documented methodology, not subjective UI decoration.

### FR-09 Saved data

When accounts are implemented:

- Save locations.
- Save calculator/salary scenarios.
- Allow users to delete their saved data.
- Do not require an account for basic browsing or basic comparisons.

### FR-10 Administration and ingestion

Admin-only capabilities:

- Register data sources and licenses.
- Import datasets.
- Review staging and rejected records.
- Map external locations/categories.
- Approve publication batches.
- Inspect ingestion logs and quality assessments.

## 9. Non-functional requirements

- Responsive on mobile, tablet, and desktop.
- Accessible keyboard navigation and semantic markup.
- Reasonable performance for map and data-heavy pages.
- Strict input validation.
- Secure handling of authentication and user data when introduced.
- Observable background jobs with actionable error reporting.
- Reproducible calculations.
- Testable domain logic independent of UI and framework.
- No secrets committed to source control.

## 10. Success measures

Initial product-quality measures:

- Users can reach a country and supported city without confusion.
- Users can identify source and observation date for displayed costs.
- Comparison never silently compares incompatible units.
- Calculator results can be reproduced from recorded inputs and calculation version.
- Missing data is clearly communicated.
- Core browsing works without account creation.

Do not optimize for number of populated cities at the expense of source legality or data quality.

## 11. Key risks

- Global data gaps and inconsistent source methodology.
- Commercial licensing restrictions.
- Stale or non-comparable observations.
- False precision in estimates.
- FX data availability and licensing.
- Scope expansion delaying a usable first release.

Mitigation: dataset-first architecture, source registry, transparent quality metadata, incremental milestones, and strict scope gates.

## 12. MVP acceptance summary

A release candidate is not acceptable if it:

- Displays fabricated cost figures.
- Hides source or date context for published observations.
- Treats missing data as zero.
- Silently averages conflicting sources.
- Claims global city coverage without evidence.
- Presents a salary simulation as official tax advice.
