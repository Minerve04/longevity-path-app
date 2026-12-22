import { useRef, useState } from "react";
import { Download, Upload, Trash2, HardDrive } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Backup, buildBackup, clearAppData, importBackup, parseBackup } from "@/lib/storage";
import { deliverFile } from "@/lib/download";
import { toDateKey } from "@/lib/history";
import i18n, { getLanguage } from "@/i18n";
import { useTranslation } from "react-i18next";
import { isNativeReminders, syncNativeReminders } from "@/lib/nativeReminders";

/** Appli mobile : aligne les notifications programmées avant de recharger (sans effet sur le web). */
const reloadAfterDataChange = async () => {
  try {
    await syncNativeReminders();
  } catch {
    // la synchronisation du démarrage prendra le relais
  }
  window.location.reload();
};

const formatDate = (iso: string): string => {
  const date = new Date(iso);
  return Number.isNaN(date.getTime())
    ? i18n.t("data.unknownDate")
    : date.toLocaleDateString(getLanguage(), { day: "numeric", month: "long", year: "numeric" });
};

/** Sauvegarde (export / import) et effacement des données de l'appli. */
export const DataSettings = () => {
  const { t } = useTranslation();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [pendingBackup, setPendingBackup] = useState<Backup | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [clearOpen, setClearOpen] = useState(false);

  const handleExport = () => {
    const backup = buildBackup();
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
    const filename = `ulysse-sauvegarde-${toDateKey()}.json`;
    if (isNativeReminders()) {
      // Appli mobile : le fichier passe par la feuille de partage du téléphone
      deliverFile(blob, filename).catch(() => toast.error(t("data.errors.export")));
      return;
    }
    void deliverFile(blob, filename);
    toast.success(t("data.exportedTitle"), {
      description: t("data.exported", { count: Object.keys(backup.data).length }),
    });
  };

  const handleFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setImportError(null);

    let text = "";
    try {
      text = await file.text();
    } catch {
      setImportError(t("data.errors.read"));
      return;
    }
    const result = parseBackup(text);
    if (result.ok === false) {
      setImportError(result.error);
      return;
    }
    setPendingBackup(result.backup);
  };

  const confirmImport = () => {
    if (!pendingBackup) return;
    try {
      importBackup(pendingBackup);
    } catch {
      setPendingBackup(null);
      setImportError(t("data.errors.full"));
      return;
    }
    void reloadAfterDataChange();
  };

  const confirmClear = () => {
    clearAppData();
    void reloadAfterDataChange();
  };

  return (
    <>
      <section
        className="bg-card border border-border rounded-2xl p-5 space-y-3"
        aria-labelledby="backup-settings-title"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center">
            <HardDrive className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h2 id="backup-settings-title" className="text-[22px] leading-tight text-foreground">
              {t("data.backupTitle")}
            </h2>
            <p className="text-xs text-muted-foreground">
              {t("data.backupHelp")}
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <Button variant="outline" className="h-11 justify-start font-medium" onClick={handleExport}>
            <Download className="h-4 w-4 mr-2" />
            {t("data.export")}
          </Button>
          <Button
            variant="outline"
            className="h-11 justify-start font-medium"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload className="h-4 w-4 mr-2" />
            {t("data.import")}
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            className="sr-only"
            tabIndex={-1}
            aria-label={t("data.fileAria")}
            onChange={handleFile}
          />
        </div>

        {importError && (
          <p role="alert" className="text-sm text-destructive">
            {importError}
          </p>
        )}
      </section>

      <section className="bg-card border border-border rounded-2xl p-5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 shrink-0 rounded-full bg-destructive/10 flex items-center justify-center">
              <Trash2 className="h-5 w-5 text-destructive" />
            </div>
            <div>
              <h2 className="text-[22px] leading-tight text-foreground">{t("data.clearTitle")}</h2>
              <p className="text-xs text-muted-foreground">{t("data.clearSub")}</p>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="shrink-0 border-destructive/50 text-destructive hover:bg-destructive/10 font-medium"
            onClick={() => setClearOpen(true)}
          >
            {t("data.clear")}
          </Button>
        </div>
      </section>

      <AlertDialog open={!!pendingBackup} onOpenChange={(open) => !open && setPendingBackup(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("data.importConfirmTitle")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("data.importConfirmText", { date: formatDate(pendingBackup?.exportedAt ?? "") })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction onClick={confirmImport}>{t("data.importBtn")}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={clearOpen} onOpenChange={setClearOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("data.clearConfirmTitle")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("data.clearConfirmText")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={confirmClear}
            >
              {t("data.clearAll")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};
