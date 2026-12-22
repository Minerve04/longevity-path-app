import type { ReactNode } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, Pencil, Trash2, LucideIcon } from "lucide-react";
import { CheckItem, CheckVariant } from "@/components/CheckItem";
import { Button } from "@/components/ui/button";
import { useTranslation } from "react-i18next";

interface SortableItemProps {
  id: string;
  label: string;
  checked?: boolean;
  onToggle?: () => void;
  onEdit?: () => void;
  onRemove?: () => void;
  variant?: CheckVariant;
  icon?: LucideIcon;
  /** Contenu libre (compteur) à la place de la case à cocher et de ses boutons. */
  children?: ReactNode;
}

export const SortableItem = ({
  id,
  label,
  checked,
  onToggle,
  onEdit,
  onRemove,
  variant,
  icon,
  children,
}: SortableItemProps) => {
  const { t } = useTranslation();
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`flex items-center gap-1 ${isDragging ? "z-50" : ""}`}
    >
      <button
        {...attributes}
        {...listeners}
        aria-label={t("item.move", { label })}
        className="h-8 w-8 flex items-center justify-center text-muted-foreground hover:text-foreground cursor-grab active:cursor-grabbing touch-none"
      >
        <GripVertical className="h-4 w-4" />
      </button>
      {children ? (
        <div className="flex-1 min-w-0">{children}</div>
      ) : (
        <>
      <div className="flex-1">
        <CheckItem
          label={label}
          checked={checked}
          onToggle={onToggle}
          variant={variant}
          icon={icon}
        />
      </div>
      <Button
        variant="ghost"
        size="icon"
        aria-label={t("item.edit", { label })}
        className="h-8 w-8 text-muted-foreground hover:text-foreground flex-shrink-0"
        onClick={onEdit}
      >
        <Pencil className="h-4 w-4" />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        aria-label={t("item.remove", { label })}
        className="h-8 w-8 text-muted-foreground hover:text-destructive flex-shrink-0"
        onClick={onRemove}
      >
        <Trash2 className="h-4 w-4" />
      </Button>
        </>
      )}
    </div>
  );
};
