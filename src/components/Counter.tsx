import { ReactNode, useEffect, useRef, useState } from "react";
import { Plus, Minus, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { haptic } from "@/lib/haptics";
import { formatNumber } from "@/lib/locale";
import { useTranslation } from "react-i18next";

interface CounterProps {
  label: string;
  goal: number;
  value: number;
  onChange: (value: number) => void;
  increments?: number[];
  decrement?: number;
  /** Boutons supplémentaires dans l'en-tête (modifier, supprimer). */
  actions?: ReactNode;
}

export const Counter = ({ 
  label, 
  goal, 
  value, 
  onChange, 
  increments = [10, 20, 50],
  decrement = 10,
  actions,
}: CounterProps) => {
  const { t } = useTranslation();
  const [isAnimating, setIsAnimating] = useState(false);
  const [popping, setPopping] = useState(false);
  const progress = Math.min((value / goal) * 100, 100);
  const isComplete = value >= goal;
  const wasComplete = useRef(isComplete);

  useEffect(() => {
    if (isComplete && !wasComplete.current) {
      setPopping(true);
      haptic("success");
      const t = setTimeout(() => setPopping(false), 450);
      wasComplete.current = isComplete;
      return () => clearTimeout(t);
    }
    wasComplete.current = isComplete;
  }, [isComplete]);

  const handleIncrement = (amount: number) => {
    setIsAnimating(true);
    haptic("light");
    onChange(Math.max(0, value + amount));
    setTimeout(() => setIsAnimating(false), 200);
  };

  const handleReset = () => {
    haptic("light");
    onChange(0);
  };

  return (
    <div
      className={`rounded-2xl p-5 border bg-card transition-all duration-300 ${
        popping ? "animate-pop" : "animate-slide-up"
      } ${isComplete ? "border-gold" : "border-border"}`}
    >

      <div className="flex items-center justify-between mb-2">
        <span className="min-w-0 break-words text-[15px] font-medium text-foreground">
          {label}
        </span>
        <div className="flex items-center">
          {actions}
          <Button
            variant="ghost"
            size="icon"
            aria-label={t("counter.reset", { label })}
            className="h-8 w-8 text-muted-foreground hover:text-foreground"
            onClick={handleReset}
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      <div className="flex items-center gap-4 mb-4">
        <div className="relative flex-1">
          <div className="h-1 bg-secondary rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-500 ease-out bg-gold"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
        <div className={`text-right min-w-[80px] transition-transform ${isAnimating ? "animate-counter" : ""}`}>
          <span className="font-display text-[34px] leading-none font-medium text-foreground">
            {formatNumber(value)}
          </span>
          <span className="text-sm text-muted-foreground">/{formatNumber(goal)}</span>
        </div>
      </div>

      <div className="flex gap-2">
        <Button
          variant="secondary"
          size="sm"
          className="h-10 px-4"
          onClick={() => handleIncrement(-decrement)}
        >
          <Minus className="h-3 w-3 mr-1" />
          {decrement}
        </Button>
        {increments.map((inc) => (
          <Button
            key={inc}
            variant="secondary"
            size="sm"
            className="h-10 px-4"
            onClick={() => handleIncrement(inc)}
          >
            <Plus className="h-3 w-3 mr-1" />
            {inc}
          </Button>
        ))}
      </div>
    </div>
  );
};
