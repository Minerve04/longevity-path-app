// Image à partager : le mois en vert et la série en cours, aux couleurs d'Ulysse.
// Rien n'est envoyé : l'image est créée sur l'appareil et partagée par la personne.
import { Directory, Filesystem } from "@capacitor/filesystem";
import { Share } from "@capacitor/share";
import { isNative } from "@/lib/native";
import { downloadBlob } from "@/lib/download";
import { dayLevel } from "@/lib/scale";

/** Mêmes teintes que l'échelle de réussite des statistiques. */
const LEVEL_COLORS = ["#EEF2F0", "#DDF0E4", "#B5DDC3", "#82C49B", "#4BA372", "#1F7A4D"];
const FOREST = "#15281F";
const MUTED = "#53655C";

export interface ShareCardText {
  month: string;
  headline: string;
  detail: string;
  weekdays: string[]; // lundi → dimanche
  footer: string;
}

export interface ShareCardData {
  year: number;
  month: number;
  progress: number[]; // un nombre par jour du mois
}

export const SHARE_SIZE = { width: 1080, height: 1350 };

export const drawShareCard = async (data: ShareCardData, text: ShareCardText): Promise<Blob> => {
  await Promise.all(
    ["500 64px Cormorant", "400 32px Inter", "600 32px Inter"].map((font) =>
      document.fonts?.load(font).catch(() => undefined),
    ),
  );
  const canvas = document.createElement("canvas");
  canvas.width = SHARE_SIZE.width;
  canvas.height = SHARE_SIZE.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas");

  ctx.fillStyle = "#FAFAFA";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";

  ctx.fillStyle = FOREST;
  ctx.font = "500 72px Cormorant, Georgia, serif";
  ctx.fillText("Ulysse", 90, 150);
  ctx.fillStyle = MUTED;
  ctx.font = "400 34px Inter, system-ui, sans-serif";
  ctx.fillText(text.month, 90, 205);

  ctx.fillStyle = FOREST;
  ctx.font = "500 96px Cormorant, Georgia, serif";
  ctx.fillText(text.headline, 90, 345);
  ctx.fillStyle = MUTED;
  ctx.font = "400 34px Inter, system-ui, sans-serif";
  ctx.fillText(text.detail, 90, 405);

  // Calendrier du mois, semaine du lundi au dimanche
  const left = 90;
  const top = 480;
  const cell = (canvas.width - 2 * left) / 7;
  const radius = cell * 0.4;
  ctx.textAlign = "center";
  ctx.font = "600 26px Inter, system-ui, sans-serif";
  ctx.fillStyle = MUTED;
  text.weekdays.forEach((day, i) => ctx.fillText(day, left + cell * i + cell / 2, top));

  const offset = (new Date(data.year, data.month, 1).getDay() + 6) % 7;
  data.progress.forEach((progress, index) => {
    const slot = index + offset;
    const x = left + cell * (slot % 7) + cell / 2;
    const y = top + 40 + cell * Math.floor(slot / 7) + cell / 2;
    const level = dayLevel(progress);
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fillStyle = LEVEL_COLORS[level];
    ctx.fill();
    ctx.fillStyle = level === 5 ? "#FFFFFF" : level === 0 ? MUTED : FOREST;
    ctx.font = "500 30px Inter, system-ui, sans-serif";
    ctx.fillText(String(index + 1), x, y + 11);
  });

  ctx.fillStyle = MUTED;
  ctx.font = "400 32px Inter, system-ui, sans-serif";
  ctx.fillText(text.footer, canvas.width / 2, canvas.height - 80);

  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("image"))), "image/png"),
  );
};

const toBase64 = async (blob: Blob): Promise<string> => {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
};

const isCancel = (error: unknown) =>
  (error as DOMException)?.name === "AbortError" ||
  String((error as Error)?.message ?? error).toLowerCase().includes("cancel");

/** Feuille de partage du téléphone ; sur ordinateur, téléchargement de l'image. */
export const shareImage = async (blob: Blob, filename: string, message: string): Promise<void> => {
  if (isNative()) {
    const { uri } = await Filesystem.writeFile({
      path: filename,
      data: await toBase64(blob),
      directory: Directory.Cache,
    });
    await Share.share({ files: [uri], text: message }).catch((error) => {
      if (!isCancel(error)) throw error;
    });
    return;
  }
  const file = new File([blob], filename, { type: "image/png" });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], text: message });
      return;
    } catch (error) {
      if (isCancel(error)) return;
    }
  }
  downloadBlob(blob, filename);
};
