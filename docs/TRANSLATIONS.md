# Translation system

Chataoke ships two UI languages: **English (`en`)** as the reference and
**Turkish (`tr`)**. There are no other locale files. English is the fallback.

## Files

| Path                               | Role                                             |
| ---------------------------------- | ------------------------------------------------ |
| `src/core/i18n/locales/en.json`    | Reference strings and key structure              |
| `src/core/i18n/locales/tr.json`    | Turkish strings; must mirror `en.json`           |
| `src/core/i18n/types.ts`           | `TranslationKeys` interface for the English tree |
| `src/core/i18n/index.ts`           | i18next setup; loads `en` and `tr`               |
| `src/core/i18n/translations.ts`    | Imports the locale JSON                          |
| `src/core/i18n/validator.ts`       | Development-time structure check                 |
| `src/core/i18n/hooks.ts`           | Translation hooks                                |
| `scripts/validate-translations.ts` | CLI structure validation                         |
| `test/i18n-usage.test.cjs`         | Checks that referenced keys exist                |

## Adding or changing a string

1. Add the key to `en.json` first.
2. If the change adds a new branch to the tree, update `types.ts` so
   `TranslationKeys` matches.
3. Add the same key to `tr.json` with natural Turkish, not a literal
   translation.
4. Run validation:

```sh
npm run validate-translations
```

5. Check the UI at 100% and, for longer Turkish strings, at 125% scaling.

## Using strings

```tsx
import { useTranslation } from "react-i18next";

const { t } = useTranslation();
return <h1>{t("settings.title")}</h1>;
```

Interpolation uses `{{name}}`:

```json
{ "welcome": "Welcome, {{name}}" }
```

```tsx
t("welcome", { name: "Emirhan" });
```

Never hardcode user-facing text in a component. Dynamic chat replies use the
reply-language helper where applicable; UI chrome always uses i18n keys.

## Key rules

- camelCase keys, grouped by feature: `onboarding.title`, `home.connections`.
- Descriptive names, not `text1` or `button2`.
- Keep `en.json` and `tr.json` key sets identical.
- Sentence case for UI labels, present tense for actions.
- Do not rename or delete a key without checking every usage.
- Keep the English tree as the single source of key structure.

## Validation

`npm run validate-translations` checks:

- valid JSON in both files;
- identical nested key structures;
- missing keys in Turkish;
- extra keys in Turkish.

`npm run test:i18n` checks that keys referenced in code exist. Both run before a
release.

## Common failures

- **Missing key:** add it to `tr.json` (and `types.ts` if the tree changed).
- **Extra key:** remove it from `tr.json` or add it to `en.json`.
- **JSON parse error:** check commas, quotes and trailing brackets.
- **Key displays literally:** the key is missing or misspelled; verify it in
  `en.json` first.
- **Turkish text overflows:** shorten the string or adjust layout; do not drop
  the translation.
