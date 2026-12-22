import { ReactNode, useState, useEffect, useRef } from "react";
import { Play, Pause, RotateCcw, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTranslation } from "react-i18next";

interface TimerCardProps {
  label: string;
  duration: number; // in seconds
  isComplete: boolean;
  onComplete: (complete: boolean) => void;
  /** Contenu facultatif en bas de la carte (ex. distance). */
  footer?: ReactNode;
}

export const TimerCard = ({ label, duration, isComplete, onComplete, footer }: TimerCardProps) => {
  const { t } = useTranslation();
  const [timeLeft, setTimeLeft] = useState(duration);
  const [isRunning, setIsRunning] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const progress = ((duration - timeLeft) / duration) * 100;

  useEffect(() => {
    if (isRunning && timeLeft > 0) {
      intervalRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            setIsRunning(false);
            onComplete(true);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [isRunning, timeLeft, onComplete]);

  // Terminé autrement que par le minuteur (distance saisie, appli rouverte) : il s'arrête à zéro
  useEffect(() => {
    if (!isComplete) return;
    setIsRunning(false);
    setTimeLeft(0);
  }, [isComplete]);

  const toggleTimer = () => {
    setIsRunning(!isRunning);
  };

  const resetTimer = () => {
    setIsRunning(false);
    setTimeLeft(duration);
    onComplete(false);
  };

  const markComplete = () => {
    setTimeLeft(0);
    setIsRunning(false);
    onComplete(true);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  return (
    <div
      className={`rounded-2xl p-5 border bg-card animate-slide-up transition-all duration-300 ${
        isComplete ? "border-gold" : "border-border"
      }`}
    >
      <div className="flex items-center justify-between mb-2">
        <span className="text-[15px] font-medium text-foreground">
          {label}
        </span>
        <Button
          variant="ghost"
          size="icon"
          aria-label={t("timer.reset", { label })}
          className="h-8 w-8 text-muted-foreground hover:text-foreground"
          onClick={resetTimer}
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </Button>
      </div>

      <div className="flex items-center gap-4 mb-4">
        <div className="relative flex-1">
          <div className="h-1 bg-secondary rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-300 bg-gold"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
        <div className="text-right min-w-[80px]">
          <span className="font-display text-[34px] leading-none font-medium tabular-nums text-foreground">
            {formatTime(timeLeft)}
          </span>
        </div>
      </div>

      <div className="flex gap-2">
        <Button
          variant={isRunning ? "outline" : "default"}
          size="sm"
          className="h-10 flex-1"
          onClick={toggleTimer}
          disabled={isComplete}
        >
          {isRunning ? (
            <>
              <Pause className="h-4 w-4 mr-2" />
              {t("timer.pause")}
            </>
          ) : (
            <>
              <Play className="h-4 w-4 mr-2" />
              {t("timer.start")}
            </>
          )}
        </Button>
        <Button
          variant="secondary"
          size="sm"
          className="h-10 px-4"
          aria-label={t("timer.markDone", { label })}
          onClick={markComplete}
          disabled={isComplete}
        >
          <Check className="h-4 w-4" />
        </Button>
      </div>

      {footer && <div className="mt-2 -mb-2">{footer}</div>}
    </div>
  );
};
