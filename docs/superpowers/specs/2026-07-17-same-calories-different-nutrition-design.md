# Same Calories, Different Nutrition — Screen 14 Redesign

Date: 2026-07-17
Scope: Redesign of the existing Screen 14 ("Same Calories, Same Nutrition?") in the
Nutrition Grade 8 mission. One self-contained screen. No other screens change.

## Goal

Teach that two meals with identical calories can have very different nutrient
profiles. Calories measure energy, not the complete nutritional quality of a meal.

## Meals (both exactly 650 kcal, hidden until after the guess)

- **Meal A — nutrient-rich:** Paneer Wrap (reuses `assets/paneer.jpeg`), Curd (drop
  icon), Vegetable Salad (leaf icon).
- **Meal B — calorie-dense:** Burger (watch icon), Fries (watch icon), Sweetened
  Drink (drop icon).

Burger/fries/wrap/curd/salad/soda have no image assets; they use the existing
line-icon fallbacks that `mealCardHtml` already supports.

## Nutrient rows (quantified + colour-coded)

Each row: nutrient name, Meal A value+unit+status, Meal B value+unit+status.
Status ∈ `good | borderline | low | high`, mapped to green / yellow / red.
The status word is always shown alongside the colour (colour is a supporting cue).

| Nutrient      | Meal A      | Meal B      |
|---------------|-------------|-------------|
| Protein       | 28 g good   | 14 g low    |
| Fibre         | 9 g good    | 3 g low     |
| Added Sugar   | 5 g good    | 24 g high   |
| Saturated Fat | 7 g borderline | 13 g high |
| Calcium       | 320 mg good | 110 mg low  |

Colour legend shown on the side: Green = Good, Yellow = Borderline, Red = Low or High.
Muted, accessible shades — not neon.

## Flow / states (`state.compare`)

1. **Guess** — two plates side by side, calories shown as `??? kcal`. Question:
   "Guess which meal has more calories?" with 3 buttons: Meal A / Meal B /
   Both have the same calories.
2. **Reveal** — after any pick, both counters animate `???` → **650 kcal**.
   Feedback: "Both meals contain 650 kcal." + "They provide the same energy, but do
   they nourish the body in the same way?" No fail state for a wrong guess.
   A **"Compare the nutrients →" button** advances to the next state (learner-paced,
   not a timed auto-advance).
3. **Nutrients** — the 5 rows reveal one at a time in order (Protein, Fibre, Added
   Sugar, Saturated Fat, Calcium), each showing both numeric values with a coloured
   status dot + text label. Legend on the side. Summary line once all shown:
   "Same calories. Very different nutrient profiles."
4. **Flip card** — central card. Front: **650 kcal = 650 kcal** + "Flip to reveal".
   Back (3D flip on click): "Calories tell us how much energy a food provides. They
   do not tell us how much protein, fibre, vitamins, minerals, sugar or fat the food
   contains." Supporting line about looking beyond calories. The statement lives
   ONLY on the back — never beside the card.
5. **Transition** — after the flip, reveal the transition line + CTA
   "Explore What Each Nutrient Does →" wired to the existing `goTo(15)`.

## Files touched

- `data.js` — rework the `MEAL_COMPARISON` block (meals, exact calories, quantified
  colour-coded nutrient rows, copy strings).
- `app.js` — rewrite `screen14()` and its handlers for the multi-state flow
  (`guess → reveal → nutrients → flip → transition`); extend `state.compare`.
- `styles.css` — scoped `.scn-*` additions: guess buttons, numeric nutrient rows
  with status dots, legend, counter animation, 3D flip card. Reuse existing tokens.

## Non-goals / guards

- No changes to topbar, progress dots, timer, nav, or any screen other than 14.
- `goTo(2)` back-nav and `goTo(15)` forward-nav preserved.
- No real medical values implied — numbers are illustrative teaching values.
