# Ulysse sur Android

Le projet Android est dans `android/` (généré par `npx cap add android`, Capacitor 8). Il est enregistré dans le dépôt **sans** fichiers de build, sans clé de signature et sans secret.

- Identifiant : `so.outspan.ulysse` — nom : Ulysse
- `versionCode 1`, `versionName "1.1.0"` dans `android/app/build.gradle`
- `versionName` doit rester identique à `APP_VERSION` (`src/lib/version.ts`, la version affichée dans Paramètres). Un test échoue s'ils diffèrent. À chaque envoi sur Google Play, augmente `versionCode` de 1.

## 1. Ce qui a été réglé dans le projet

| Réglage | Où | Pourquoi |
| --- | --- | --- |
| `android:launchMode="singleTop"` | `AndroidManifest.xml` | Exigence RevenueCat (le modèle Capacitor met `singleTask`). |
| `POST_NOTIFICATIONS` | `AndroidManifest.xml` | Notifications sur Android 13+. |
| `SCHEDULE_EXACT_ALARM` et `USE_EXACT_ALARM` **retirées** (`tools:node="remove"`) | `AndroidManifest.xml` | Le plugin de notifications déclare `SCHEDULE_EXACT_ALARM` de son côté ; on la retire du manifeste final. Les rappels sont programmés en alarme inexacte. |
| `allowBackup="false"` + `backup_rules.xml` + `data_extraction_rules.xml` | manifeste et `res/xml/` | Aucune sauvegarde Google ni transfert d'appareil à appareil : la page Confidentialité promet que les données restent sur l'appareil. |
| Icône adaptative (casque doré, fond `#15281F`) | `res/mipmap-*` | |
| Écran de démarrage (fond `#15281F`, casque doré) | `res/drawable*/splash.png`, `styles.xml` | |
| Petite icône de notification blanche | `res/drawable*/ic_stat_ulysse.png`, `smallIcon` dans `capacitor.config.ts` | |

Ne remets jamais `SCHEDULE_EXACT_ALARM` ni `USE_EXACT_ALARM` : Google Play demande une justification pour ces permissions, et l'appli n'en a pas besoin.

## 2. Comment marchent les rappels

Code : `src/lib/native.ts` (programmation) et `src/lib/reminder-plan.ts` (calcul des dates).

- Les prochaines occurrences sont programmées une par une dans le téléphone, 60 au maximum et 30 jours au plus. Elles arrivent même appli fermée.
- Un rappel par défaut dont la tâche est déjà faite n'est pas envoyé ce jour-là.
- Alarme inexacte : la notification peut arriver en retard, jusqu'à environ une heure si le téléphone est en veille profonde. C'est voulu.
- Les rappels sont reprogrammés au démarrage, au passage en arrière-plan, au retour, quand un rappel change et au changement de langue.
- La permission n'est demandée qu'après un appui de l'utilisateur.

**Limite acceptée.** Avec 3 rappels par jour, ils s'arrêtent après environ 20 jours sans ouvrir l'appli.

## 3. Préparer la machine

- Node.js, Android Studio (avec le SDK Android 36) et un JDK 21.

```
npm install
npm run build:native
```

`npm run build:native` (qui lance `cap sync`) est **obligatoire** après un clone et après chaque changement du code : il copie l'appli dans le projet Android et recrée des fichiers qui ne sont pas dans le dépôt (`android/capacitor-cordova-android-plugins/`, `android/app/src/main/assets/`).

Pour les achats, la clé publique RevenueCat Android se met dans `.env.local` avant `npm run build:native` (voir `docs/REVENUECAT.md`).

## 4. Créer et conserver la clé d'envoi

Google Play signe l'appli distribuée avec sa propre clé (« Play App Signing »). Toi, tu signes chaque envoi avec une **clé d'envoi** (upload key).

Création, une seule fois, **en dehors du dossier du projet** :

```
keytool -genkeypair -v -keystore ~/cles/ulysse-upload.jks -alias upload -keyalg RSA -keysize 2048 -validity 10000
```

Conservation :

- Garde le fichier `.jks`, son mot de passe, l'alias et le mot de passe de la clé dans un gestionnaire de mots de passe, plus une copie hors ligne (clé USB rangée).
- Ne mets jamais la clé ni ses mots de passe dans le dépôt, dans un e-mail ou dans une discussion. `.gitignore` refuse déjà `*.jks`, `*.keystore`, `keystore.properties` et `key.properties`.
- Si la clé d'envoi est perdue ou volée, tu peux en faire enregistrer une nouvelle depuis la Play Console (Configuration > Intégrité de l'appli > Signature d'application). La clé de signature gérée par Google, elle, ne change pas.

## 5. Construire l'AAB signé

**Avec Android Studio** (le plus simple) :

1. `npx cap open android`
2. Build > Generate Signed App Bundle / APK > Android App Bundle
3. Choisis ta clé d'envoi, puis la variante `release`
4. Le fichier est `android/app/release/app-release.aab` (dossier ignoré par Git)

**En ligne de commande** :

```
cd android
./gradlew bundleRelease \
  -Pandroid.injected.signing.store.file=$HOME/cles/ulysse-upload.jks \
  -Pandroid.injected.signing.store.password=... \
  -Pandroid.injected.signing.key.alias=upload \
  -Pandroid.injected.signing.key.password=...
```

Résultat : `android/app/build/outputs/bundle/release/app-release.aab`.

Avant l'envoi, vérifie le manifeste final (Android Studio : ouvre `AndroidManifest.xml`, onglet « Merged Manifest ») : `POST_NOTIFICATIONS` présente, `SCHEDULE_EXACT_ALARM` et `USE_EXACT_ALARM` absentes, `allowBackup` à `false`.

## 6. Tester les rappels sur un téléphone

Installe l'appli (`npx cap run android`, ou la piste de test interne de Google Play). Utilise un vrai téléphone, si possible Android 13 ou plus.

1. **Permission.** Au premier lancement, aucune demande ne doit apparaître toute seule. Touche « Autoriser » dans le bandeau : la demande d'Android s'affiche. Refuse-la deux fois : la section Rappels explique comment l'activer dans les réglages du téléphone. Active-la dans les réglages, reviens dans l'appli : le message disparaît.
2. **Appli ouverte.** Crée un rappel 2 minutes plus tard et reste dans l'appli : une seule notification, pas de deuxième message dans l'appli.
3. **Appli fermée.** Crée un rappel 5 minutes plus tard, ferme l'appli depuis les applis récentes, verrouille le téléphone. La notification doit arriver (un retard de quelques minutes est normal).
4. **Appui.** Touche la notification : Ulysse s'ouvre sur Aujourd'hui.
5. **Modification.** Change l'heure, désactive puis supprime un rappel : l'ancienne notification ne doit plus arriver.
6. **Redémarrage.** Programme un rappel 10 minutes plus tard, redémarre le téléphone, n'ouvre pas l'appli : la notification doit arriver.
7. **Lendemain.** Vérifie qu'un rappel revient le jour suivant sans rouvrir l'appli.
8. **Économie de batterie.** Active l'économiseur de batterie, laisse le téléphone immobile, écran éteint, 30 minutes avant l'heure du rappel. Un retard est acceptable ; une absence totale ne l'est pas. Sur Xiaomi, Huawei, Oppo, OnePlus et Samsung, vérifie aussi avec l'appli « optimisée » par défaut : certains fabricants bloquent les applis fermées, et il faut alors autoriser le démarrage automatique ou retirer la restriction de batterie pour Ulysse.
9. **Langue.** Change la langue dans Paramètres : le prochain rappel arrive dans la nouvelle langue, et le nom du canal (réglages Android de l'appli) est traduit.
10. **Bouton retour.** Depuis Paramètres : retour à l'écran précédent. Fenêtre ouverte (Bouclier, modale) : elle se ferme d'abord. Depuis Aujourd'hui : l'appli se ferme.
11. **Export / import.** « Exporter mes données » ouvre le partage d'Android ; enregistre le fichier, puis réimporte-le.
12. **Sauvegarde Google.** `adb shell bmgr backupnow so.outspan.ulysse` doit refuser la sauvegarde.

## 7. Vérifications automatiques

GitHub Actions (`.github/workflows/mobile.yml`) compile l'appli à chaque envoi sur la branche `stores-ios-android`, puis l'ouvre sur un téléphone virtuel : rappel reçu appli fermée, bouton retour. Résultats dans la branche `stores-builds`. Un vrai téléphone reste nécessaire pour la section 6.
