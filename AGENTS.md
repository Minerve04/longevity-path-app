# AGENTS.md

- All user-facing text goes through i18next (`t(...)` in components, `i18n.t(...)` in `src/lib`), with the key present in every file under `src/locales/`; never hard-code visible text. Why: the app ships in several languages and `src/locales/locales.test.ts` enforces identical keys.
- Format dates, times and numbers with the helpers in `src/lib/locale.ts`, never with a fixed locale. Why: they must follow the active language.
- Stored data keeps language-neutral ids or the reference-language text; translate at display time. Why: saved days, reminders and cures must survive a language change.
- Only `src/lib/purchases.ts` imports or calls the RevenueCat SDK; UI reads it through `PremiumProvider` / `usePremium()`. The SDK loads dynamically, only on a native platform with that platform's public key. Why: the web build must never load or call RevenueCat, and no health or usage data may reach it.
- Never register the service worker or show the install prompt when `Capacitor.isNativePlatform()`; `capacitor.config.ts` has no `server.url`. Why: the store app ships its own bundled code.
- A Capacitor plugin is imported dynamically, only when `Capacitor.isNativePlatform()`, from one wrapper module in `src/lib` (`nativeReminders.ts` for `@capacitor/local-notifications`); components never import a plugin. Why: the web build must never load native code, and tests mock one seam.
- In the native app, reminders are OS-scheduled local notifications; `ReminderRunner` and `showNotification` never post a system notification there. Schedule inexact only: never add `SCHEDULE_EXACT_ALARM` / `USE_EXACT_ALARM`. Why: one visible reminder, no restricted Play permission.
- `android/` is committed without build output, keystores or secrets; `versionName` equals `APP_VERSION` in `src/lib/version.ts`. Why: a test enforces it and the store version must match the one shown in Settings.
