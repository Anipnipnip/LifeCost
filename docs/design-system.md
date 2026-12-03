# Design System and UX Direction

## 1. Brand

**LifeCost**  
**Tagline:** Know the cost before you move.

Brand philosophy: clarity to understand what a new life might cost, and confidence to take the next step.

Values:

- Clarity
- Direction
- Possibility

The selected logo direction from the design exploration is **Concept C — The Ascent**. Final logo files are supplied separately by the owner and must not be recreated or replaced by an agent without approval.

## 2. Visual character

- Modern, professional, minimal, editorial and data-oriented.
- Calm, trustworthy and approachable.
- Strong information hierarchy.
- Purposeful whitespace.
- Clear typographic rhythm.
- Data visualizations must communicate real data and uncertainty.

Suggested palette:

- Deep green `#142D2A`
- Secondary green `#2F7466`
- Warm neutral `#F5F4EF`
- Dark text `#202624`

Treat these as initial design tokens, not a reason to force every component into green. Ensure accessible contrast and support dark mode.

## 3. Anti-patterns

Avoid:

- Generic AI SaaS landing-page templates.
- Excessive gradients or glassmorphism.
- Unnecessary floating cards and pill badges.
- Decorative charts with invented values.
- Random icon styles.
- Excessive shadows and rounded containers.
- Huge hero sections that push the useful product below the fold.
- Animation that slows down data exploration.
- Repeated generic copy such as “Unlock insights” without concrete meaning.

## 4. Information architecture

Primary navigation:

- Explore
- Compare
- Calculator
- About data / methodology

Account actions may be added later. Browsing should not be gated behind sign-in.

## 5. Key screens

### Explorer / homepage

- Clear value proposition.
- Prominent country/city search.
- Interactive world map as the primary exploration surface.
- Coverage legend and clear indication of data availability.
- Popular destinations only when backed by defensible selection criteria.
- Entry point to comparison and calculator.

### Country detail

- Country identity, capital, currency and region where known.
- Data coverage summary.
- Available cities.
- Source and freshness context.
- Clear empty states when no city observations exist.

### City detail

- City identity and country.
- Cost categories with units and periods.
- Source attribution and observation date.
- Quality/freshness indicators with explanations.
- Compare and calculator actions.
- Distinguish observed values from estimates.

### Comparison

- Side-by-side or aligned table.
- Compatible categories only.
- Missing/incompatible states visible.
- FX assumptions and timestamp.
- Avoid implying precision unsupported by source data.

### Calculator

- Inputs grouped logically.
- Explain each assumption.
- Allow explicit overrides.
- Show monthly totals, category breakdown, excluded/missing categories and data quality.
- Make it easy to edit assumptions.

## 6. Components

Build a consistent set of:

- App shell and navigation.
- Search and autocomplete.
- Map and coverage legend.
- Country/city summary.
- Cost observation row.
- Source/provenance panel.
- Quality indicator with explanatory tooltip.
- Comparison table.
- Calculator input groups.
- Empty, loading, error and unavailable states.
- Responsive navigation.

Do not create a component library larger than the actual product needs.

## 7. Content language

Use clear, plain language. Avoid overclaiming. Prefer:

- “Observed price”
- “Last observed”
- “Data availability”
- “Estimated monthly cost”
- “Based on these assumptions”

Avoid:

- “Guaranteed cost”
- “Exact monthly expenses”
- “You will save”
  unless the statement is explicitly conditional and mathematically justified.

## 8. Accessibility and responsive behavior

- Semantic HTML.
- Keyboard-operable controls.
- Visible focus states.
- Sufficient contrast.
- Accessible labels and error messages.
- Do not rely on color alone to communicate data quality.
- Map interactions need a keyboard/search alternative.
- Test mobile layouts early.
- Respect reduced-motion preferences.
