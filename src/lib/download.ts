import { Directory, Encoding, Filesystem } from "@capacitor/filesystem";
import { Share } from "@capacitor/share";
import { isNative } from "@/lib/native";

// Remise d'un fichier généré dans le navigateur.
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
  if (isNative()) {
    const { uri } = await Filesystem.writeFile({
      path: filename,
      data: await blob.text(),
      directory: Directory.Cache,
      encoding: Encoding.UTF8,
    });
    // Fermer la feuille de partage n'est pas une erreur
    await Share.share({ files: [uri], title: filename }).catch((e) => {
      if (!String((e as Error)?.message ?? e).toLowerCase().includes("cancel")) throw e;
    });
    return;
  }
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
