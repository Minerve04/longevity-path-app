# AGENTS.md

- All user-facing text goes through i18next (`t(...)` in components, `i18n.t(...)` in `src/lib`), with the key present in every file under `src/locales/`; never hard-code visible text. Why: the app ships in several languages and `src/locales/locales.test.ts` enforces identical keys.
- Format dates, times and numbers with the helpers in `src/lib/locale.ts`, never with a fixed locale. Why: they must follow the active language.
- Stored data keeps language-neutral ids or the reference-language text; translate at display time. Why: saved days, reminders and cures must survive a language change.
