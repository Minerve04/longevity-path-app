import { useEffect, useRef, useState } from "react";
import { Check, LucideIcon, CircleDot } from "lucide-react";
import { haptic } from "@/lib/haptics";

export type CheckVariant = "sport" | "supplement" | "cure";

interface CheckItemProps {
  label: string;
  checked: boolean;
  onToggle: () => void;
  variant?: CheckVariant;
  icon?: LucideIcon;
}

export const CheckItem = ({
  label,
  checked,
  onToggle,
  icon: Icon = CircleDot,
}: CheckItemProps) => {
  const [popping, setPopping] = useState(false);
  const prevChecked = useRef(checked);

  useEffect(() => {
    if (checked && !prevChecked.current) {
      setPopping(true);
      const t = setTimeout(() => setPopping(false), 450);
      prevChecked.current = checked;
      return () => clearTimeout(t);
    }
    prevChecked.current = checked;
  }, [checked]);

  const handleClick = () => {
    haptic(checked ? "light" : "medium");
    onToggle();
  };

  return (
    <button
      onClick={handleClick}
      className={`w-full rounded-2xl p-4 flex items-center gap-4 border bg-card text-left
        transition-all duration-300 ease-out active:scale-[0.98]
        focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2
        ${popping ? "animate-pop" : "animate-slide-up"}
        ${checked ? "border-gold" : "border-border"}`}
    >

      <div className="h-11 w-11 rounded-full bg-secondary flex items-center justify-center flex-shrink-0">
        <Icon className="h-5 w-5 text-primary" strokeWidth={1.8} />
      </div>

      <span className="flex-1 text-[15px] font-medium text-foreground">
        {label}
      </span>

      <div
        className={`w-7 h-7 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-all duration-300 ${
          checked ? "bg-gold border-gold" : "border-border bg-card"
        }`}
      >
        {checked && <Check className="h-4 w-4 text-primary-foreground" strokeWidth={3} />}
      </div>
    </button>
  );
};
