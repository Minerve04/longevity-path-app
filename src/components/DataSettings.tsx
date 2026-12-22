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

const formatDate = (iso: string): string => {
  const date = new Date(iso);
  return Number.isNaN(date.getTime())
    ? "date inconnue"
    : date.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
};

/** Sauvegarde (export / import) et effacement des données de l'appli. */
export const DataSettings = () => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [pendingBackup, setPendingBackup] = useState<Backup | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [clearOpen, setClearOpen] = useState(false);

  const handleExport = () => {
    const backup = buildBackup();
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
    void deliverFile(blob, `ulysse-sauvegarde-${toDateKey()}.json`);
    toast.success("Sauvegarde prête", {
      description: `${Object.keys(backup.data).length} éléments exportés.`,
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
      setImportError("Impossible de lire ce fichier. Réessaie avec un autre fichier.");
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
      setImportError("L'import n'a pas pu se terminer : l'espace de stockage de l'appareil est plein.");
      return;
    }
    window.location.reload();
  };

  const confirmClear = () => {
    clearAppData();
    window.location.reload();
  };

  return (
    <>
      <section
        className="bg-card border border-border rounded-2xl shadow-soft p-4 space-y-3"
        aria-labelledby="backup-settings-title"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-supplement-soft flex items-center justify-center">
            <HardDrive className="h-5 w-5 text-supplement" />
          </div>
          <div>
            <h2 id="backup-settings-title" className="text-base font-extrabold text-foreground">
              Sauvegarde
            </h2>
            <p className="text-xs font-semibold text-muted-foreground">
              Garde une copie de tes données ou retrouve-les sur un autre appareil.
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <Button variant="outline" className="h-11 justify-start font-bold" onClick={handleExport}>
            <Download className="h-4 w-4 mr-2" />
            Exporter mes données
          </Button>
          <Button
            variant="outline"
            className="h-11 justify-start font-bold"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload className="h-4 w-4 mr-2" />
            Importer une sauvegarde
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            className="sr-only"
            tabIndex={-1}
            aria-label="Fichier de sauvegarde à importer"
            onChange={handleFile}
          />
        </div>

        {importError && (
          <p role="alert" className="text-sm font-semibold text-destructive">
            {importError}
          </p>
        )}
      </section>

      <section className="bg-card border border-border rounded-2xl shadow-soft p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-destructive/10 flex items-center justify-center">
              <Trash2 className="h-5 w-5 text-destructive" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-foreground">Effacer les données</h2>
              <p className="text-xs font-semibold text-muted-foreground">Réinitialiser l'application</p>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="border-destructive/50 text-destructive hover:bg-destructive/10 font-bold"
            onClick={() => setClearOpen(true)}
          >
            Effacer
          </Button>
        </div>
      </section>

      <AlertDialog open={!!pendingBackup} onOpenChange={(open) => !open && setPendingBackup(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Importer cette sauvegarde ?</AlertDialogTitle>
            <AlertDialogDescription>
              Sauvegarde du {formatDate(pendingBackup?.exportedAt ?? "")}. Elle remplacera toutes
              les données actuelles d'Ulysse sur cet appareil.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction onClick={confirmImport}>Importer</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={clearOpen} onOpenChange={setClearOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Effacer toutes tes données ?</AlertDialogTitle>
            <AlertDialogDescription>
              Ton historique, tes objectifs, tes rappels et tes réglages seront supprimés de cet
              appareil. Cette action est définitive : pense à exporter une sauvegarde avant.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={confirmClear}
            >
              Tout effacer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};
