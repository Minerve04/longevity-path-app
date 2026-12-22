# RevenueCat dans Ulysse

## Offre retenue (22 décembre 2026)

| Élément | Valeur |
| --- | --- |
| Droit d'accès RevenueCat | `premium` |
| Offre courante RevenueCat | `default`, formules `Annual` et `Monthly` |
| Abonnement annuel | 29,99 €/an en zone euro, 29,99 $/an ailleurs, produit `ulysse_premium` forfait `annuel` (Google), `ulysse_premium_annuel` (Apple) |
| Abonnement mensuel | 3,99 €/mois en zone euro, 3,99 $/mois ailleurs, forfait `mensuel` (Google), `ulysse_premium_mensuel` (Apple) |
| Essai | 7 jours gratuits, réglé dans chaque store sur les deux formules, nouveaux abonnés seulement |
| Gratuit | Aujourd'hui, Bouclier, cures, rappels, Paramètres |
| Payant | Onglet Statistiques (`src/components/StatsGate.tsx`) |

Les devises sont imposées par les stores : dans un pays vendu en monnaie locale (livre, franc suisse…), saisir l'équivalent du prix en dollars. L'appli affiche toujours le prix du store.

L'essai démarre quand l'utilisateur s'abonne ; le premier paiement tombe à la fin des 7 jours.
Sur le web, et dans une version construite sans clé RevenueCat, l'onglet Statistiques reste ouvert.

Ce document explique comment brancher les abonnements App Store / Google Play.
Le code est déjà en place ; **tant que les étapes ci-dessous ne sont pas faites, rien n'est payant
et rien ne s'affiche** (ni sur le web, ni dans l'appli mobile).

## Comment c'est construit

| Élément | Rôle |
| --- | --- |
| `src/lib/purchases.ts` | Seul fichier qui parle à RevenueCat (chargement du SDK, statut, offre, achat, restauration, gestion). |
| `src/components/PremiumProvider.tsx` + `src/hooks/usePremium.ts` | Donne à l'appli `status`, `isPremium`, `offering`, `purchase`, `restore`, `manage`. |
| `src/pages/Premium.tsx` | Écran `/premium`. |
| `src/lib/premium.ts` | Avantages, `TERMS_URL` et règle d'accès aux Statistiques. |
| `capacitor.config.ts` | Appli mobile : `so.outspan.ulysse`, nom « Ulysse », dossier `dist`. |

Règles respectées par le code :

- Sur le web, le SDK n'est jamais chargé et aucun appel n'est fait à RevenueCat.
- Dans l'appli mobile, le SDK n'est chargé que si la clé publique de la plateforme est fournie.
- L'utilisateur reste anonyme (pas d'`appUserID`), et aucune donnée de santé ou d'usage n'est envoyée (pas d'attributs).
- Le droit d'accès s'appelle `premium` (constante `ENTITLEMENT_ID`).
- Prix, devise et durée viennent toujours du store.
- Le lien « Ulysse Premium » des Paramètres n'apparaît que si les achats sont prêts **et** que `PREMIUM_FEATURES` n'est pas vide.
- Seul l'onglet Statistiques est réservé aux abonnés.

## 1. Créer les produits dans les stores

**App Store Connect**
1. Créer l'appli avec l'identifiant `so.outspan.ulysse`.
2. Accepter le contrat « Apps payantes » et remplir les informations bancaires et fiscales (sans cela, les produits ne se chargent pas).
3. Abonnements → créer un groupe d'abonnements, puis les abonnements (par exemple un annuel et un mensuel). Renseigner prix, durée, nom affiché et, si souhaité, un essai gratuit (offre de lancement).

**Google Play Console**
1. Créer l'appli avec le nom de paquet `so.outspan.ulysse`.
2. Envoyer une première version signée sur une piste de test interne (les produits ne sont utilisables qu'après).
3. Monétisation → Abonnements → créer les abonnements, leurs forfaits de base et, si souhaité, une offre d'essai gratuit.

## 2. Configurer RevenueCat

1. Créer un projet, puis y ajouter une appli **App Store** et une appli **Play Store**, en suivant les instructions de RevenueCat pour relier chaque store (clé d'API App Store Connect / compte de service Google).
2. **Products** : importer les produits créés dans les stores.
3. **Entitlements** : créer le droit d'accès dont l'identifiant est exactement `premium`, et y attacher tous les produits.
4. **Offerings** : créer une offre, la marquer comme offre courante (« current »), et y ajouter les formules avec les types standard (`Annual`, `Monthly`…). L'écran affiche l'annuelle en premier.
5. **API keys** : relever la clé **publique** de chaque appli (elle commence par `appl_` pour iOS et `goog_` pour Android).

> Ne jamais utiliser une clé secrète (`sk_…`) dans l'appli : le code la refuse et les achats restent indisponibles.

## 3. Variables à remplir

Créer un fichier `.env.local` à la racine du projet (ce fichier n'est pas enregistré dans le dépôt) :

```
VITE_REVENUECAT_IOS_KEY=appl_xxxxxxxxxxxxxxxxxxxxxxxx
VITE_REVENUECAT_ANDROID_KEY=goog_xxxxxxxxxxxxxxxxxxxxxxxx
```

Les clés sont lues au moment du `build` : il faut reconstruire l'appli après les avoir remplies.
Une clé absente ne provoque aucune erreur : les achats sont simplement indisponibles sur cette plateforme.

Dans `src/lib/premium.ts` :

- `PREMIUM_FEATURES` : la liste des avantages affichés, avec un `id` et un `textKey` (clé présente dans les 4 fichiers de `src/locales/`).
- `TERMS_URL` : https://outspan.so/terms. Cette page doit décrire l'abonnement avant la mise en vente.

## 4. Générer les applis

Les dossiers `android/` et `ios/` sont dans le dépôt (voir `docs/ANDROID.md`). Après chaque modification du code web :

```
npm install
npm run build:native
```

Pour ouvrir les projets : `npx cap open ios` et `npx cap open android`.

`capacitor.config.ts` ne contient pas de `server.url` : l'appli embarque son propre code et ne charge pas le site web.
Dans l'appli mobile, le service worker n'est pas enregistré et la proposition d'installation n'est pas affichée.

### iOS

- Capacitor 8 demande iOS 15 ou plus récent et une version récente de Xcode.
- Xcode → cible **App** → *Signing & Capabilities* → **+ Capability** → **In-App Purchase**.
- *Build Settings* → `SWIFT_LANGUAGE_VERSION` à **5.0 ou plus**.
- Dépendances : les projets iOS créés par Capacitor 8 utilisent **Swift Package Manager**. Après `npx cap sync`, vérifier dans Xcode (*Package Dependencies*) que le paquet RevenueCat est bien résolu.
- Renseigner l'équipe de signature et l'identifiant `so.outspan.ulysse`.

### Android

- Dans `android/app/src/main/AndroidManifest.xml`, l'activité principale doit avoir `android:launchMode="standard"` ou `"singleTop"`. Le modèle Capacitor met `singleTask` : **il faut le changer**, sinon un achat peut être annulé quand l'utilisateur quitte l'appli pour valider le paiement dans son appli bancaire.
- Signer l'appli avec la même clé que celle envoyée sur Google Play.

## 5. Tester en sandbox

**iOS**
- App Store Connect → Utilisateurs et accès → Sandbox : créer un compte testeur.
- Tester sur un vrai iPhone (ou avec un fichier de configuration StoreKit dans Xcode), connecté avec ce compte dans Réglages → App Store → Compte Sandbox.
- En sandbox, les abonnements se renouvellent en accéléré.

**Android**
- Play Console → Configuration → Tests de licence : ajouter l'adresse Google du testeur.
- Installer l'appli depuis la piste de test interne (une appli lancée directement depuis Android Studio avec une autre signature ne voit pas les produits).

**Scénarios à vérifier sur chaque plateforme**
- [ ] Les formules s'affichent, l'annuelle en premier, avec le prix et la devise du store.
- [ ] L'essai gratuit n'apparaît que s'il existe et, sur iOS, seulement pour un compte qui n'en a jamais profité.
- [ ] Achat réussi : l'écran passe à « Ton abonnement est actif ».
- [ ] Achat annulé : aucun message d'erreur.
- [ ] Achat en attente (iOS : « Demander l'autorisation d'acheter » ; Android : moyen de paiement lent) : message d'attente.
- [ ] Mode avion : message « Pas de connexion ».
- [ ] « Restaurer mes achats » après réinstallation.
- [ ] « Gérer mon abonnement » ouvre bien la page d'abonnements du store.
- [ ] Résiliation puis expiration : le droit `premium` redevient inactif.
- [ ] Le tableau de bord RevenueCat ne montre qu'un identifiant anonyme (`$RCAnonymousID:…`), sans attribut.

## 6. Avant publication

- [ ] `PREMIUM_FEATURES` est rempli avec les vrais avantages, traduits dans les 4 langues, et le contenu premium existe réellement dans l'appli.
- [ ] `TERMS_URL` est rempli si Ulysse a ses propres conditions (obligatoire pour afficher un lien sur Android).
- [ ] Les fiches App Store et Google Play contiennent le lien vers la politique de confidentialité et, sur l'App Store, vers les conditions d'utilisation.
- [x] La page Confidentialité de l'appli passe au présent d'elle-même dans une version construite avec une clé RevenueCat.
- [ ] outspan.so : retirer « Gratuite » là où c'est inexact et décrire l'abonnement dans les conditions d'utilisation.
- [ ] Les déclarations de confidentialité des stores (« Confidentialité de l'app » chez Apple, « Sécurité des données » chez Google) mentionnent l'historique d'achat et l'identifiant transmis à RevenueCat.
- [ ] L'écran `/premium` affiche le prix, la durée, le renouvellement automatique, « Restaurer mes achats » et les liens légaux (exigences des stores).
- [ ] Les clés utilisées dans la version publiée sont les clés publiques de production, pas une clé de test.
- [ ] Les produits sont approuvés (« Prêt à soumettre » / actifs) et attachés à la première version envoyée en validation.
- [ ] Les icônes et écrans de lancement des projets `ios/` et `android/` sont ceux d'Ulysse.
