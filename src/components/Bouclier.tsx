import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { Shield, X, Footprints, Wind, GlassWater, Phone, LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { haptic } from "@/lib/haptics";
import { celebrate } from "@/lib/celebrate";
import {
  BouclierSession,
  BouclierStep,
  CravingMission,
  CravingOutcome,
  CravingTrigger,
  MISSIONS,
  TIMER_MS,
  TRIGGERS,
  clearSession,
  getPhrase,
  getPlan,
  loadSession,
  newSession,
  recordCraving,
  remainingMs,
  resolveStep,
  saveSession,
} from "@/lib/cravings";

const STOP_MS = 5000;

const MISSION_ICONS: Record<CravingMission, LucideIcon> = {
  marche: Footprints,
  respiration: Wind,
  eau: GlassWater,
  appel: Phone,
};

const STEP_NUMBER: Record<BouclierStep, number> = {
  stop: 1,
  trigger: 2,
  hunger: 2,
  mission: 3,
  timer: 3,
  check: 4,
};

const STEP_TITLE: Record<BouclierStep, string> = {
  stop: "Stop",
  trigger: "Qu'est-ce qui se passe ?",
  hunger: "Si tu as vraiment faim, mange",
  mission: "Tiens 10 minutes",
  timer: "Tiens 10 minutes",
  check: "Alors ?",
};

const DONE_COPY: Record<CravingOutcome, { title: string; text: string }> = {
  passed: { title: "C'est passé", text: "Bravo, tu as laissé passer la vague. C'est noté dans ton Bouclier." },
  snack: { title: "Bonne idée", text: "Écouter ta faim, c'est prendre soin de toi. Bon appétit !" },
  ate: { title: "Pas de souci", text: "Savoure-le, et on continue." },
};

const SNACK_IDEAS = [
  "Un fruit",
  "Un yaourt nature",
  "Une poignée d'oléagineux",
  "Une tartine de pain complet",
];

const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  typeof window.matchMedia === "function" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const formatTime = (ms: number) => {
  const totalSeconds = Math.ceil(ms / 1000);
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
};

const RING_RADIUS = 88;
const RING_LENGTH = 2 * Math.PI * RING_RADIUS;

const choiceClass =
  "w-full min-h-[56px] rounded-2xl border-2 border-border/60 bg-card px-4 py-3 text-left shadow-soft " +
  "transition-transform active:scale-[0.98] motion-reduce:transition-none motion-reduce:active:scale-100 " +
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2";

const primaryBtn = "w-full h-14 rounded-2xl text-base font-extrabold";
const quietBtn = "w-full h-12 rounded-2xl text-base font-bold border-2";

export const Bouclier = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [session, setSession] = useState<BouclierSession | null>(null);
  const [done, setDone] = useState<CravingOutcome | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [phrase, setPhrase] = useState("");
  const [plan, setPlan] = useState("");
  const titleRef = useRef<HTMLHeadingElement>(null);

  const open = session !== null || done !== null;
  const step: BouclierStep | null = session ? resolveStep(session, now) : null;
  const wantsOpen = searchParams.get("bouclier") === "1";

  const update = useCallback((next: BouclierSession) => {
    saveSession(next);
    setNow(Date.now());
    setSession(next);
  }, []);

  const start = useCallback(() => {
    setPhrase(getPhrase());
    setPlan(getPlan());
    setDone(null);
    // Un parcours déjà en cours est repris plutôt que remplacé
    update(loadSession() ?? newSession());
  }, [update]);

  // Reprise d'un parcours en cours, ou ouverture directe via /?bouclier=1
  useEffect(() => {
    if (wantsOpen) {
      start();
      setSearchParams(
        (prev) => {
          const params = new URLSearchParams(prev);
          params.delete("bouclier");
          return params;
        },
        { replace: true }
      );
      return;
    }
    const saved = loadSession();
    if (saved) {
      setPhrase(getPhrase());
      setPlan(getPlan());
      setNow(Date.now());
      setSession(saved);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wantsOpen]);

  const close = () => {
    clearSession();
    setSession(null);
    setDone(null);
  };

  const finish = (outcome: CravingOutcome) => {
    if (!session) return;
    recordCraving({
      startedAt: session.startedAt,
      trigger: session.trigger ?? "autre",
      mission: session.mission,
      outcome,
      extensions: session.extensions,
    });
    clearSession();
    setSession(null);
    setDone(outcome);
    if (outcome === "passed") {
      haptic("success");
      if (!prefersReducedMotion()) celebrate("small");
    } else {
      haptic("light");
    }
  };

  const startTimer = (patch: Partial<BouclierSession> = {}) => {
    if (!session) return;
    haptic("light");
    update({ ...session, ...patch, step: "timer", endsAt: Date.now() + TIMER_MS });
  };

  const chooseTrigger = (trigger: CravingTrigger) => {
    if (!session) return;
    haptic("light");
    update({ ...session, trigger, step: trigger === "faim" ? "hunger" : "mission" });
  };

  // Étape « Stop » : vibration puis passage automatique après 5 secondes
  const sessionStep = session?.step;
  useEffect(() => {
    if (sessionStep !== "stop") return;
    haptic("medium");
    const t = setTimeout(() => {
      setSession((current) => {
        if (!current || current.step !== "stop") return current;
        const next = { ...current, step: "trigger" as const };
        saveSession(next);
        return next;
      });
    }, STOP_MS);
    return () => clearTimeout(t);
  }, [sessionStep]);

  // Minuteur : on relit l'horloge, on ne décrémente rien
  useEffect(() => {
    if (sessionStep !== "timer") return;
    const tick = () => setNow(Date.now());
    tick();
    const interval = setInterval(tick, 500);
    document.addEventListener("visibilitychange", tick);
    window.addEventListener("focus", tick);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", tick);
      window.removeEventListener("focus", tick);
    };
  }, [sessionStep]);

  // Fin du minuteur : on enregistre le passage à « Alors ? »
  useEffect(() => {
    if (session && session.step === "timer" && step === "check") {
      haptic("success");
      const next = { ...session, step: "check" as const };
      saveSession(next);
      setSession(next);
    }
  }, [session, step]);

  // Le focus suit chaque changement d'écran
  const screenKey = done ? `done-${done}` : step;
  useEffect(() => {
    if (screenKey) titleRef.current?.focus();
  }, [screenKey]);

  const remaining = session ? remainingMs(session.endsAt, now) : 0;
  const mission = MISSIONS.find((m) => m.id === session?.mission);
  const title = done ? DONE_COPY[done].title : step ? STEP_TITLE[step] : "Bouclier";

  return (
    <>
      <button
        type="button"
        onClick={() => {
          haptic("light");
          start();
        }}
        className="w-full min-h-[64px] rounded-2xl bg-primary text-primary-foreground px-5 py-4 flex items-center gap-3 shadow-float transition-transform active:scale-[0.98] motion-reduce:transition-none motion-reduce:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
      >
        <span className="h-11 w-11 shrink-0 rounded-xl bg-white/20 flex items-center justify-center">
          <Shield className="h-6 w-6" strokeWidth={2.4} aria-hidden="true" />
        </span>
        <span className="text-left">
          <span className="block text-lg font-extrabold leading-tight">J'ai une envie</span>
          <span className="block text-xs font-semibold opacity-90">
            Chocolat, sucre… ouvre ton Bouclier
          </span>
        </span>
      </button>

      <DialogPrimitive.Root open={open} onOpenChange={(next) => !next && close()}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Content
            aria-describedby={undefined}
            onOpenAutoFocus={(event) => {
              event.preventDefault();
              titleRef.current?.focus();
            }}
            className="fixed inset-0 z-50 flex flex-col bg-background focus:outline-none"
            style={{
              paddingTop: "env(safe-area-inset-top)",
              paddingBottom: "env(safe-area-inset-bottom)",
            }}
          >
            <div className="flex items-center justify-between px-4 pt-3 max-w-md w-full mx-auto">
              <div className="flex items-center gap-2 text-sm font-bold text-muted-foreground">
                <Shield className="h-4 w-4 text-primary" aria-hidden="true" />
                <span>Bouclier</span>
                {step && (
                  <span aria-label={`Étape ${STEP_NUMBER[step]} sur 4`}>
                    · {STEP_NUMBER[step]}/4
                  </span>
                )}
              </div>
              <DialogPrimitive.Close
                aria-label="Quitter le Bouclier"
                className="h-11 w-11 rounded-xl bg-secondary flex items-center justify-center text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </DialogPrimitive.Close>
            </div>

            <div className="flex-1 overflow-y-auto">
              <div
                key={screenKey ?? "idle"}
                className="max-w-md w-full mx-auto min-h-full px-5 py-6 flex flex-col justify-center gap-6 animate-fade-in motion-reduce:animate-none"
              >
                <DialogPrimitive.Title
                  ref={titleRef}
                  tabIndex={-1}
                  className={`font-extrabold text-foreground text-center focus:outline-none ${
                    step === "stop" ? "text-base uppercase tracking-widest text-primary" : "text-2xl"
                  }`}
                >
                  {title}
                </DialogPrimitive.Title>

                {step === "stop" && (
                  <>
                    <p className="text-3xl leading-snug font-extrabold text-foreground text-center">
                      {phrase}
                    </p>
                    <div className="h-2 rounded-full bg-secondary overflow-hidden" aria-hidden="true">
                      <div className="h-full rounded-full bg-primary bouclier-stop-bar" />
                    </div>
                    <Button
                      className={primaryBtn}
                      onClick={() => session && update({ ...session, step: "trigger" })}
                    >
                      Continuer
                    </Button>
                  </>
                )}

                {step === "trigger" && (
                  <div className="grid grid-cols-2 gap-3">
                    {TRIGGERS.map((trigger) => (
                      <button
                        key={trigger.id}
                        type="button"
                        className={`${choiceClass} min-h-[72px] text-center`}
                        onClick={() => chooseTrigger(trigger.id)}
                      >
                        <span className="block text-2xl" aria-hidden="true">
                          {trigger.emoji}
                        </span>
                        <span className="block text-base font-bold text-foreground">
                          {trigger.label}
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                {step === "hunger" && (
                  <>
                    <p className="text-center text-base text-muted-foreground font-semibold">
                      La faim n'est pas une envie à combattre. Quelques idées simples :
                    </p>
                    <ul className="rounded-2xl bg-success-soft p-4 space-y-2 text-base font-bold text-foreground">
                      {SNACK_IDEAS.map((idea) => (
                        <li key={idea} className="flex items-center gap-2">
                          <span className="h-2 w-2 rounded-full bg-success" aria-hidden="true" />
                          {idea}
                        </li>
                      ))}
                    </ul>
                    <div className="space-y-3">
                      <Button className={primaryBtn} onClick={() => finish("snack")}>
                        Je prends un en-cas
                      </Button>
                      <Button
                        variant="outline"
                        className={quietBtn}
                        onClick={() => session && update({ ...session, step: "mission" })}
                      >
                        C'est plutôt une envie
                      </Button>
                    </div>
                  </>
                )}

                {step === "mission" && (
                  <>
                    <p className="text-center text-base text-muted-foreground font-semibold">
                      Choisis une mission pour occuper ces 10 minutes.
                    </p>
                    {plan && <PlanCard plan={plan} />}
                    <div className="space-y-3">
                      {MISSIONS.map((item) => {
                        const Icon = MISSION_ICONS[item.id];
                        return (
                          <button
                            key={item.id}
                            type="button"
                            className={`${choiceClass} flex items-center gap-3 ${
                              item.recommended ? "border-primary bg-success-soft" : ""
                            }`}
                            onClick={() => startTimer({ mission: item.id })}
                          >
                            <span className="h-11 w-11 shrink-0 rounded-xl bg-supplement-soft flex items-center justify-center">
                              <Icon className="h-5 w-5 text-supplement" aria-hidden="true" />
                            </span>
                            <span className="flex-1">
                              <span className="flex items-center gap-2 text-base font-bold text-foreground">
                                {item.label}
                                {item.recommended && (
                                  <span className="rounded-full bg-primary text-primary-foreground text-[11px] font-extrabold px-2 py-0.5">
                                    Recommandé
                                  </span>
                                )}
                              </span>
                              <span className="block text-xs font-semibold text-muted-foreground">
                                {item.hint}
                              </span>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </>
                )}

                {step === "timer" && (
                  <>
                    <div
                      className="relative mx-auto h-56 w-56"
                      role="timer"
                      aria-label={`Temps restant : ${formatTime(remaining)}`}
                    >
                      <svg viewBox="0 0 200 200" className="h-full w-full -rotate-90" aria-hidden="true">
                        <circle
                          cx="100"
                          cy="100"
                          r={RING_RADIUS}
                          fill="none"
                          stroke="hsl(var(--secondary))"
                          strokeWidth="12"
                        />
                        <circle
                          cx="100"
                          cy="100"
                          r={RING_RADIUS}
                          fill="none"
                          stroke="hsl(var(--primary))"
                          strokeWidth="12"
                          strokeLinecap="round"
                          strokeDasharray={RING_LENGTH}
                          strokeDashoffset={RING_LENGTH * (1 - remaining / TIMER_MS)}
                          className="transition-[stroke-dashoffset] duration-500 ease-linear motion-reduce:transition-none"
                        />
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <span className="text-5xl font-extrabold tabular-nums text-foreground">
                          {formatTime(remaining)}
                        </span>
                        {mission && (
                          <span className="mt-1 text-sm font-bold text-muted-foreground">
                            {mission.label}
                          </span>
                        )}
                      </div>
                    </div>
                    {mission && (
                      <p className="text-center text-base font-semibold text-muted-foreground">
                        {mission.hint}
                      </p>
                    )}
                    {plan && <PlanCard plan={plan} />}
                    <Button variant="outline" className={quietBtn} onClick={() => finish("passed")}>
                      C'est déjà passé
                    </Button>
                  </>
                )}

                {step === "check" && (
                  <>
                    <p className="text-center text-base text-muted-foreground font-semibold">
                      Les 10 minutes sont écoulées. Où en est ton envie ?
                    </p>
                    <div className="space-y-3">
                      <Button className={primaryBtn} onClick={() => finish("passed")}>
                        C'est passé
                      </Button>
                      <Button
                        variant="outline"
                        className={quietBtn}
                        onClick={() =>
                          session && startTimer({ extensions: session.extensions + 1 })
                        }
                      >
                        Encore 10 min
                      </Button>
                      <Button variant="outline" className={quietBtn} onClick={() => finish("ate")}>
                        J'en mange, et c'est OK
                      </Button>
                    </div>
                  </>
                )}

                {done && (
                  <>
                    <p className="text-center text-xl leading-snug font-bold text-foreground">
                      {DONE_COPY[done].text}
                    </p>
                    <Button className={primaryBtn} onClick={close}>
                      Terminer
                    </Button>
                  </>
                )}
              </div>
            </div>
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
    </>
  );
};

const PlanCard = ({ plan }: { plan: string }) => (
  <div className="rounded-2xl bg-supplement-soft border-2 border-supplement/30 p-4">
    <p className="text-xs font-extrabold uppercase tracking-wide text-supplement">Mon plan</p>
    <p className="mt-1 text-base font-bold text-foreground">{plan}</p>
  </div>
);
