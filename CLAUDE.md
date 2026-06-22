# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project overview

FitTrack is a mobile-first, single-page **strength-training and nutrition tracker** built with Vite + React 18. The entire UI is in Spanish and the app is designed to look/behave like an installable PWA on a phone (the layout is capped at `maxWidth: 480` and centered). It is a personal app: the exercise library, workout templates, meals, weekly plan, and shopping list are all hardcoded for one user's routine.

## Commands

```bash
npm install      # install deps (first run)
npm run dev      # start Vite dev server with HMR
npm run build    # production build to dist/
npm run preview  # serve the production build locally
```

There is **no test runner, linter, or formatter configured** — `package.json` only defines `dev`/`build`/`preview`. Don't reference or invent test/lint commands. Verify changes by running `npm run dev` and exercising the UI manually.

## Architecture

Almost the entire application lives in **`src/App.jsx`** (~2,100 lines). `src/main.jsx` is just the React root, and `index.html` holds PWA meta tags. There is no router and no component-file split — keep this in mind before proposing a reorganization.

### Single-file structure (top to bottom of `App.jsx`)

1. **Storage adapter (`_store`)** — async `get`/`set` that uses `window.storage` when running inside the Claude artifact environment and falls back to `localStorage` (Vercel/local). All persistence goes through this; never call `localStorage` directly.
2. **Static data tables** — `EXERCISE_LIBRARY`, `WORKOUT_TEMPLATES` (three full-body sessions: "Foco empuje/piernas/tirón"), `WARMUP_STEPS`/`COOLDOWN_STEPS`, `MEALS`, `WEEKLY_PLAN`, `SUPPLEMENTS`, `SHOPPING_LIST`, plus color maps (`MUSCLE_COLORS`, `SLOT_COLORS`). To add an exercise or meal, edit these tables.
3. **Pure helpers** — date utils, `computeTargets` (nutrition math), `computePRs`, `computeWeeklyVolume`, `getWeekStreak`, `getExerciseTrend`, etc. These are stateless and the right place for logic changes.
4. **Screen/UI components** — `Dashboard`, `WorkoutScreen`, `HistoryScreen`, `ProgressScreen`, `NutritionScreen`, `Hub`, modals (`ConfigModal`, `DataModal`), and small shared widgets (`StatBox`, `SectionHeader`, `MusclePill`, `Sparkline`, `NavIcon`).
5. **`App()`** — the root component holding all application state.

### State & navigation

All state lives in `App()` and is passed down via props (no context, no store). Navigation is three pieces of state, not a URL:
- `section`: `"hub" | "training" | "nutrition"`
- `trainingTab`: `"dashboard" | "workout" | "history" | "progress"`
- `nutritionTab`: `"hoy" | "plan" | "history" | "progress"`

The Hub is the landing screen; a contextual bottom nav appears once inside training or nutrition.

### Persistence model

State is serialized as one JSON blob under a single key **`DATA_KEY = "fittrack:data:v2"`** (`{ history, foodLog, weightLog, config, suppLog, shopPrices }`). On mount, `App` first runs a write/read **probe** to confirm storage works (drives the colored dot in the header and `storageOk`), then loads `DATA_KEY`, falling back to the **legacy split keys** (`STORAGE_KEY`, `FOOD_KEY`, `WEIGHT_KEY`) for migration. A single `useEffect` re-saves the whole blob on any state change. When adding a new persisted field, add it to both the load logic and the save `useEffect` (and to `getExportJson`/`importData`).

### Domain logic worth knowing

- **PRs**: `isBetter` defines a PR as heavier top weight, or — at equal/zero weight — more reps (so bodyweight exercises like Dominadas/Plancha progress by reps). `isBodyweight` reads the `bw` flag from `EXERCISE_LIBRARY`.
- **Nutrition targets**: `computeTargets` uses Mifflin-St Jeor BMR → TDEE (× activity) → a surplus/deficit capped to ±600/−750 kcal/day, then derives protein/fat/carb macros and a goal direction (`bulk`/`cut`/`recomp`). It's recomputed from `config` (goal weight, weeks, age, height, activity) and the latest logged weight on every render.
- **Meal macros are derived, never stored**: each meal's kcal/protein come from summing its `ing` ingredient list (`mealKcal`/`mealProtein`), and `scaledMeal`/`scaleAmount` scale a dinner by a factor so day totals reconcile automatically.
- `SAMPLE_HISTORY` seeds the app with example sessions (relative to today via `daysAgo`) until real data is saved.

## Conventions

- **All styling is inline `style={{}}` objects** — there is no CSS file, Tailwind, or styling library. Global CSS (keyframes, scrollbar, font import) lives in the `FontLink` component's `<style>` tag. Match the existing inline-style approach; reuse the color maps and the `'Barlow Condensed'` (headings) / `'Barlow'` (body) font pairing.
- **UI strings are Spanish**; code identifiers and comments are mixed Spanish/English. Keep user-facing copy in Spanish.
- SVG icons are written inline; there's no icon library.
- The app must keep working both inside the Claude artifact sandbox (`window.storage`) and as a plain static site (`localStorage`) — preserve the `_store` abstraction and the `storageOk` probe.
