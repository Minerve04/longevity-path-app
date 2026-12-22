import { useState, useEffect } from "react";
import { Sparkles, Leaf, Pill, Flower2, Brain, Heart, Circle, Plus, X, Check, Trash2, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Cure, getDefaultCures, loadCustomCures, saveCustomCures } from "@/lib/cures";
import { AddCureModal } from "./AddCureModal";
import { useTranslation } from "react-i18next";

const getIconComponent = (icon: Cure["icon"]) => {
  switch (icon) {
    case "ginger":
      return Flower2;
    case "turmeric":
      return Leaf;
    case "propolis":
      return Heart;
    case "rhodiola":
      return Brain;
    case "chana":
      return Pill;
    case "reishi":
      return Circle;
    case "custom":
    default:
      return Sparkles;
  }
};

interface CureModalProps {
  activeCure: string | null;
  onActivate: (cureId: string, tasks: string[], duration: number) => void;
  onDeactivate: () => void;
}

export const CureModal = ({ activeCure, onActivate, onDeactivate }: CureModalProps) => {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [editingCure, setEditingCure] = useState<Cure | null>(null);
  const [customCures, setCustomCures] = useState<Cure[]>([]);

  useEffect(() => {
    setCustomCures(loadCustomCures());
  }, []);

  const allCures = [...getDefaultCures(), ...customCures];

  const handleActivate = (cure: Cure) => {
    onActivate(cure.id, cure.tasks, cure.duration);
    setOpen(false);
  };

  const handleAddCure = (cure: Cure) => {
    const updated = [...customCures, cure];
    setCustomCures(updated);
    saveCustomCures(updated);
  };

  const handleEditCure = (cure: Cure) => {
    const updated = customCures.map((c) => (c.id === cure.id ? cure : c));
    setCustomCures(updated);
    saveCustomCures(updated);
    setEditingCure(null);
  };

  const handleOpenEdit = (cure: Cure) => {
    setEditingCure(cure);
    setAddModalOpen(true);
  };

  const handleCloseAddModal = (open: boolean) => {
    setAddModalOpen(open);
    if (!open) setEditingCure(null);
  };

  const handleDeleteCure = (cureId: string) => {
    const updated = customCures.filter((c) => c.id !== cureId);
    setCustomCures(updated);
    saveCustomCures(updated);
  };

  const activeCureData = allCures.find((c) => c.id === activeCure);

  return (
    <>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <Button
            variant={activeCure ? "default" : "outline"}
            className="w-full h-12 text-[15px]"
          >
            <Sparkles className="h-4 w-4 mr-2" />
            {activeCure ? t("cure.active", { name: activeCureData?.name ?? "" }) : t("cure.activate")}
          </Button>
        </DialogTrigger>
        <DialogContent className="sm:max-w-md max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-foreground flex items-center justify-between pr-6">
              <span className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-primary" strokeWidth={1.8} />
                {t("cure.programs")}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setAddModalOpen(true)}
                >
                <Plus className="h-4 w-4 mr-1" />
                {t("cure.new")}
              </Button>
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3 mt-4">
            {allCures.map((cure) => {
              const isActive = activeCure === cure.id;
              const Icon = getIconComponent(cure.icon);

              return (
                <div
                  key={cure.id}
                  className={`rounded-2xl p-4 border bg-card transition-all ${
                    isActive ? "border-primary" : "border-border"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`w-10 h-10 shrink-0 rounded-full flex items-center justify-center ${
                        isActive ? "bg-primary" : "bg-secondary"
                      }`}
                    >
                      <Icon
                        className={`h-5 w-5 ${
                          isActive ? "text-primary-foreground" : "text-primary"
                        }`}
                      />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <h3 className="text-xl leading-tight text-foreground">{cure.name}</h3>
                        {cure.isCustom && (
                          <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-secondary text-primary">
                            {t("cure.custom")}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground mb-2">
                        {t("cure.meta", { description: cure.description, count: cure.duration })}
                      </p>
                      <div className="space-y-1">
                        {cure.tasks.map((task, i) => (
                          <div key={i} className="flex items-center gap-2 text-xs text-muted-foreground">
                            <div className="w-1 h-1 rounded-full bg-primary" />
                            {task}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                  <div className="mt-3 flex gap-2">
                    {isActive ? (
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1 border-destructive/50 text-destructive hover:bg-destructive/10"
                        onClick={onDeactivate}
                      >
                        <X className="h-4 w-4 mr-2" />
                        {t("cure.deactivate")}
                      </Button>
                    ) : (
                      <>
                        <Button
                          size="sm"
                          className="flex-1"
                          onClick={() => handleActivate(cure)}
                          disabled={!!activeCure}
                        >
                          <Check className="h-4 w-4 mr-2" />
                          {t("cure.activateBtn")}
                        </Button>
                        {cure.isCustom && (
                          <>
                            <Button
                              variant="outline"
                              size="sm"
                              aria-label={t("cure.editAria", { name: cure.name })}
                              onClick={() => handleOpenEdit(cure)}
                              >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              aria-label={t("cure.deleteAria", { name: cure.name })}
                              onClick={() => handleDeleteCure(cure.id)}
                              className="border-destructive/50 text-destructive hover:bg-destructive/10"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </>
                        )}
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          <p className="mt-2 text-xs text-muted-foreground">{t("settings.disclaimer")}</p>
        </DialogContent>
      </Dialog>

      <AddCureModal
        open={addModalOpen}
        onOpenChange={handleCloseAddModal}
        onAdd={handleAddCure}
        onEdit={handleEditCure}
        editingCure={editingCure}
      />
    </>
  );
};
