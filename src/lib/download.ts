// Remise d'un fichier généré dans l'appli.
import { Capacitor } from "@capacitor/core";

/**
 * Appli mobile : la WebView ne sait ni télécharger un fichier créé dans la page
 * ni ouvrir le partage du navigateur. Le fichier est écrit dans le dossier
 * temporaire de l'appli puis remis à la feuille de partage du téléphone
 * (« Enregistrer dans Fichiers », Drive, e-mail… au choix de l'utilisateur).
 * Rejette si le fichier n'a pas pu être écrit ou partagé ; un partage annulé
 * n'est pas une erreur.
 */
async function shareFileNatively(blob: Blob, filename: string) {
  const [{ Filesystem, Directory, Encoding }, { Share }] = await Promise.all([
    import("@capacitor/filesystem"),
    import("@capacitor/share"),
  ]);
  const { uri } = await Filesystem.writeFile({
    path: filename,
    data: await blob.text(),
    directory: Directory.Cache,
    encoding: Encoding.UTF8,
  });
  try {
    await Share.share({ title: filename, files: [uri] });
  } catch (e) {
    const message = String((e as Error)?.message ?? e).toLowerCase();
    if (message.includes("cancel")) return;
    throw e;
  }
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

/** Sur mobile, propose la feuille de partage (« Enregistrer dans Fichiers ») ; sinon télécharge. */
export async function deliverFile(blob: Blob, filename: string) {
  if (Capacitor.isNativePlatform()) return shareFileNatively(blob, filename);
  const file = new File([blob], filename, { type: blob.type });
  const touch = window.matchMedia("(pointer: coarse)").matches;
  if (touch && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: filename });
      return;
    } catch (e) {
      if ((e as DOMException).name === "AbortError") return;
    }
  }
  downloadBlob(blob, filename);
}
