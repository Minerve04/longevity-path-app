import { beforeEach, describe, expect, it } from "vitest";
import {
  Craving,
  getDefaultPhrase,
  TIMER_MS,
  getCravingStats,
  getPhrase,
  loadCravings,
  loadSession,
  newSession,
  recordCraving,
  remainingMs,
  resolveStep,
  saveBouclierSettings,
  saveSession,
} from "./cravings";
import { getBadges, getCurrentStreak, loadHistory, saveDayEntry } from "./history";

const craving = (over: Partial<Craving>): Craving => ({
  id: Math.random().toString(),
  startedAt: new Date(2026, 11, 20, 15, 10).toISOString(),
  trigger: "stress",
  mission: "marche",
  outcome: "passed",
  extensions: 0,
  ...over,
});

beforeEach(() => localStorage.clear());

describe("cravings storage", () => {
  it("reads corrupted data as an empty list", () => {
    localStorage.setItem("hero-cravings", "{not json");
    expect(loadCravings()).toEqual([]);
    localStorage.setItem("hero-cravings", JSON.stringify({ a: 1 }));
    expect(loadCravings()).toEqual([]);
  });

  it("keeps valid entries and drops broken ones", () => {
    localStorage.setItem(
      "hero-cravings",
      JSON.stringify([craving({ id: "ok" }), null, { id: "x", outcome: "failed" }, "oops"])
    );
    expect(loadCravings().map((c) => c.id)).toEqual(["ok"]);
  });

  it("an 'ate' outcome leaves the day's progress, streak and badges untouched", () => {
    saveDayEntry({ progress: 80, done: 8, total: 10, validated: false });
    const historyBefore = JSON.stringify(loadHistory());
    const streakBefore = getCurrentStreak();
    const badgesBefore = getBadges(streakBefore);

    recordCraving({
      startedAt: new Date().toISOString(),
      trigger: "ennui",
      mission: "eau",
      outcome: "ate",
      extensions: 1,
    });

    expect(JSON.stringify(loadHistory())).toBe(historyBefore);
    expect(getCurrentStreak()).toBe(streakBefore);
    expect(getBadges(getCurrentStreak())).toEqual(badgesBefore);
    expect(loadCravings()).toHaveLength(1);
  });
});

describe("timer", () => {
  it("derives the remaining time from the persisted end timestamp", () => {
    const start = 1_000_000;
    const endsAt = start + TIMER_MS;
    expect(remainingMs(endsAt, start)).toBe(10 * 60 * 1000);
    // Téléphone verrouillé 4 minutes : aucun tick, le temps reste juste
    expect(remainingMs(endsAt, start + 4 * 60 * 1000)).toBe(6 * 60 * 1000);
    expect(remainingMs(endsAt, endsAt + 5000)).toBe(0);
  });

  it("resumes a running session after a reload and moves on once the time is over", () => {
    const start = Date.now();
    saveSession({ ...newSession(start), step: "timer", trigger: "stress", mission: "marche", endsAt: start + TIMER_MS });

    const resumed = loadSession(start + 60_000);
    expect(resumed?.step).toBe("timer");
    expect(resolveStep(resumed!, start + 60_000)).toBe("timer");
    expect(resolveStep(resumed!, start + TIMER_MS + 1)).toBe("check");
  });

  it("ignores a corrupted session", () => {
    localStorage.setItem("hero-bouclier-session", "[[[");
    expect(loadSession()).toBeNull();
  });
});

describe("settings", () => {
  it("uses the default phrase until the user writes their own", () => {
    expect(getPhrase()).toBe(getDefaultPhrase());
    saveBouclierSettings({ phrase: "  Je suis plus fort que ça.  ", plan: "" });
    expect(getPhrase()).toBe("Je suis plus fort que ça.");
  });
});

describe("stats", () => {
  const now = new Date(2026, 11, 22, 10, 0);

  it("counts only 'passed' cravings, over 30 days and since the start", () => {
    const stats = getCravingStats(
      [
        craving({ outcome: "passed" }),
        craving({ outcome: "ate" }),
        craving({ outcome: "snack" }),
        craving({ outcome: "passed", startedAt: new Date(2026, 8, 1, 9).toISOString() }),
      ],
      now
    );
    expect(stats.passedLast30).toBe(1);
    expect(stats.passedTotal).toBe(2);
  });

  it("hides the insights below 5 recorded cravings", () => {
    const stats = getCravingStats([1, 2, 3, 4].map(() => craving({})), now);
    expect(stats.topSlot).toBeNull();
    expect(stats.topTrigger).toBeNull();
  });

  it("gives the most frequent 2-hour slot and trigger from 5 cravings", () => {
    const stats = getCravingStats(
      [
        craving({ trigger: "stress" }), // 15 h 10
        craving({ trigger: "stress", startedAt: new Date(2026, 11, 19, 14, 0).toISOString() }),
        craving({ trigger: "stress", outcome: "ate", startedAt: new Date(2026, 11, 18, 15, 59).toISOString() }),
        craving({ trigger: "ennui", startedAt: new Date(2026, 11, 18, 21, 0).toISOString() }),
        craving({ trigger: "fatigue", startedAt: new Date(2026, 11, 17, 16, 0).toISOString() }),
      ],
      now
    );
    expect(stats.topSlot).toBe("14 h – 16 h");
    expect(stats.topTrigger).toBe("Stress");
  });
});
