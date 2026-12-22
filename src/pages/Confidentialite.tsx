import { Link } from "react-router-dom";
import { ArrowLeft, Smartphone, CloudOff, HardDrive } from "lucide-react";
import { BottomNav } from "@/components/BottomNav";

const POINTS = [
  {
    icon: Smartphone,
    title: "Tes données restent sur ton appareil",
    text: "Tout ce que tu saisis dans Ulysse (journées, objectifs, rappels, envies, réglages) est enregistré uniquement dans ce navigateur, sur cet appareil.",
  },
  {
    icon: CloudOff,
    title: "Rien n'est envoyé à un serveur",
    text: "Ulysse fonctionne sans compte. Tes données ne sont ni transmises, ni partagées, ni analysées ailleurs que sur ton appareil.",
  },
  {
    icon: HardDrive,
    title: "Tu gardes la main",
    text: "Depuis Paramètres, tu peux à tout moment exporter toutes tes données dans un fichier, les importer sur un autre appareil ou tout effacer.",
  },
];

const Confidentialite = () => (
  <div className="min-h-screen bg-background pb-24">
    <header className="sticky top-0 z-30 bg-card/90 backdrop-blur-xl border-b border-border px-4 pt-4 pb-4 shadow-soft">
      <div className="max-w-md mx-auto">
        <Link
          to="/settings"
          className="inline-flex items-center gap-1.5 min-h-11 text-sm font-bold text-primary hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Paramètres
        </Link>
        <h1 className="text-2xl font-extrabold text-gradient-emerald">Confidentialité</h1>
      </div>
    </header>

    <main className="max-w-md mx-auto px-4 py-6 space-y-4">
      {POINTS.map(({ icon: Icon, title, text }) => (
        <section key={title} className="bg-card border border-border rounded-2xl shadow-soft p-4 flex gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
            <Icon className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h2 className="text-base font-extrabold text-foreground">{title}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{text}</p>
          </div>
        </section>
      ))}

      <p className="text-xs font-semibold text-muted-foreground px-1">
        Si tu effaces les données de ton navigateur ou désinstalles l'appli, tes données Ulysse
        sont supprimées avec. Ulysse est un outil de bien-être et ne remplace pas un avis médical.
      </p>
    </main>

    <BottomNav />
  </div>
);

export default Confidentialite;
