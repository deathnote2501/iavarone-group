# IAvarone Group

Site public : https://iavarone-group.fr · Dépôt : https://github.com/deathnote2501/iavarone-group

Vitrine du groupe IAvarone : formation, conseil, agents IA, marques et produits, références clients et ressources. La charte V2 reprend la direction jaune de `../_backups/iac_brand-studio/v2/group.html` et le parcours de `../_backups/iac_brand-studio/v2/ecosysteme.html`.

## Développer et vérifier

```sh
npm ci
npm run dev
npm run test:unit
npm run verify   # lint, types, audit différentiel (site et vidéo), lint/bundle vidéo, build preview et tests E2E (port 32605 par défaut)
```

Le build n'appelle pas IndexNow ; `VERCEL_ENV=preview` fait aussi ignorer une invocation explicite du script. Après vérification du déploiement de production, lancer `npm run indexnow`. Le déploiement de la branche `main` sur GitHub est géré par Vercel.

## Repères

- Next.js 16, React 19, TypeScript, Tailwind CSS 4, Inter et Lucide.
- `src/app/group-v2.css` : thème clair, jaune `#FBBC05`, noir et les trois autres couleurs Google en soutien.
- `src/components/sections/Hero.tsx`, `ActivitiesGrid.tsx`, `ProjectPath.tsx` : accueil, répertoire de marques et parcours d’orientation en HTML rendu par le serveur.
- `src/components/ui/brand-color.ts` : couleurs de présentation des marques, indépendantes de leurs données éditoriales.
- `src/lib/site.ts`, `services.ts`, `seo-index.ts` : contenus et règles de référencement existantes.
- `public/brand-v2/group-auvergne.png` : illustration architecturale approuvée, reprise du Brand Studio ; elle ne représente pas les bureaux du groupe. Portrait et vidéo d’origine conservés.
- `src/lib/organisation.ts`, `src/components/sections/OrgChart.tsx`, `src/app/notre-organisation/` : organisation augmentée par l'IA (voir plus bas).
- `e2e/design-v2.spec.ts` : affichage des 81 pages de référence à 360, 768 et 1440 px, navigation mobile, liens de contact, modale de RDV simulée, redirections et images de partage.

## SEO / GEO

Depuis le 2 décembre 2026, l’accueil renvoie à la vitrine CRM IA, le hub Conseil IA et la fiche de la marque présentent son offre de développement sur mesure, et la page Organisation renvoie à l’étude de cas du CRM interne. Les quatre liens figurent dans les paragraphes du HTML.

42 URL dans le sitemap (relevé du 7 octobre 2026, `/notre-organisation` comprise ; le README en annonçait 43 avant cet ajout) et 82 pages publiques, dont 38 pages locales volontairement `noindex`. Ces exclusions évitent la cannibalisation entre les sites et ne doivent pas être levées globalement.

La refonte conserve les textes indexables, H1, titres, descriptions, canoniques, JSON-LD et anciens liens internes. Contrôle reproductible :

```sh
python3 scripts/design-seo-snapshot.py \
  --base http://localhost:3102 \
  --extra-paths docs/5-sources/local-page-paths.json \
  --compare docs/5-sources/design-v2-before-all.json \
  --output docs/5-sources/design-v2-local.json
```

Le script compare aussi `robots.txt`, `llms.txt`, `llms-full.txt` et `pricing.md`. Il mesure la conservation technique, pas les positions dans les moteurs de recherche.

[Compte rendu de refonte](docs/2-sprints/refonte-v2.md). Les maquettes V1 et V2 restent conservées dans le dépôt Brand Studio.

## Audit SEO et GEO du 12 septembre 2026

Canonical contact/à propos/légal, sitemap nettoyé, attribution Qualiopi corrigée vers les partenaires dans le contenu et le JSON-LD.

Contrôles : lint, types, build, smoke et tests SEO ciblés. Rapport : [.seo-boost-logs/rapport-2026-09-12-audit.md](.seo-boost-logs/rapport-2026-09-12-audit.md). Audit transversal et refonte proposée des routines dans le dépôt frère `iac_seo`.

## Visibilité et clics Google · décembre 2026

Le guide de prompt engineering présente le programme de formation et reçoit trois liens contextuels. Paris détaille le premier rendez-vous de conseil. À Annecy, la page formation présente les ateliers en entreprise et la page agent IA explique l'aide à la mise en place. Chaque fiche marque a une description dédiée de 155 caractères maximum.

Relecture Search Console le **30 décembre 2026**, avec les positions de départ et les preuves de livraison dans le [rapport du 2 décembre](.seo-boost-logs/rapport-2026-12-02-ctr-top10.md).

## Images — septembre 2026

La page Marques possède une nouvelle illustration de cadrage de projet, à la place du panorama répété. Le panorama d’accueil est conservé en WebP (168 Ko contre 2,4 Mo). Portrait et vidéo conservés. [Audit et provenance](docs/5-sources/images-2026-09/README.md).

## Bandeau cookies (CNIL) — septembre 2026

Règle commune des vitrines (section « Vitrines et sites » de `0_dev/CLAUDE.md`), code dans `src/lib/cookie-consent.ts`. Ici : GA4 `G-MPZM0EYFQE` ; Vercel Analytics, sans cookie, reste hors consentement.

## Compteur de visites maison

Le composant de `src/lib/compteur/` envoie les pages vues à `POST /api/compteur` dès l’affichage.
Une page vue compte aussi comme une visite si le référent est extérieur au site ou absent. Le hub
Supabase `iac-hub` (Paris) conserve les totaux par date de Paris, chemin sans paramètres, origine
réduite au domaine ou à la campagne, et type d’appareil, dans `bi.web_compteur`. La série commence
le 2 décembre 2026. La connexion Vercel de production, `HUB_COMPTEUR_DATABASE_URL`, autorise
uniquement l’appel des deux fonctions d’écriture du schéma `compteur`. En local, le secret est
disponible dans Doppler `jeffrey/dev` et les tests utilisent uniquement le magasin en mémoire.

Le compteur fonctionne sans cookie, stockage navigateur ni identifiant, et ne conserve ni adresse
IP ni chaîne d’identification du navigateur. Les robots, navigateurs automatisés, aperçus et plages
IPv4 de centres de données sont écartés. Leurs totaux par motif se lisent dans
`bi.web_compteur_ecarts`. `/admin` et `/api` sont exclus. Activer « Ne pas me pister » (DNT) ou
Global Privacy Control (GPC) empêche tout comptage. Un bloqueur peut aussi empêcher l’envoi.
GA4 se charge uniquement après « Accepter ».

Les fichiers communs sont repris à l’identique depuis `iac_iavarone-conseil`. Régénérer la liste
IPv4 dans le dépôt de référence avec `node scripts/compteur-centres-de-donnees.mjs`, puis recopier
le fichier généré. En local, `COMPTEUR_MEMOIRE=1` active un magasin éphémère consultable par
`GET /api/compteur`. Playwright utilise ce magasin pour `e2e/compteur-visites.spec.ts`.

## Notre organisation (preuves agence IA et ERP) — octobre 2026

`/notre-organisation` présente l'organisation augmentée par l'IA : Jérôme au sommet, quatre pôles (Prestations, Produits SaaS, Gestion, Système et qualité), 14 agents répartis en quatre pôles, sans statut de fonctionnement ni date de relevé publiés, le socle consignes / ERP / outils, la différence entre marque, structure juridique et agent, un exemple ERP illustratif et les deux études publiques (agence et ERP) hébergées sur iavarone-conseil.fr et employe-ia.fr. L'accueil reprend le même organigramme détaillé (`OrgChart`, 14 cartes) entre les expertises et les produits (`OrganisationPreview`).

- Données : `src/lib/organisation.ts`, tirées en lecture seule des consignes des orchestrateurs (`iac_routines`) et des écrans de l'ERP. Un relevé daté, pas un statut en direct : à remettre à jour quand un agent est ajouté ou retiré. Aucun statut d'agent (pause, actif) n'est publié.
- Organigramme : `details`/`summary` natifs, lisible et utilisable sans JavaScript ; connecteurs dessinés en CSS à partir de 1280 px seulement.
- CTA : `BookingLink source="iavarone-group-cas-agence"` passe par la passerelle `jeromeiavarone.fr/rdv` (qui réécrit `page`) ; aucun lien vers l'ERP privé.
- Les décomptes de marques n'affichent plus « sept » : le répertoire en montre huit, portées par deux structures juridiques.
- Contrôle : `e2e/organisation.spec.ts`. Bilan : [docs/2-sprints/preuves-vitrines-20261007/README.md](docs/2-sprints/preuves-vitrines-20261007/README.md).

## Proposition de bandeau animé — octobre 2026

Trois images originales à choisir avant animation via fal.ai, avec direction artistique, contraintes d’intégration et tarifs vérifiés : [propositions de bandeau immersif](docs/5-sources/hero-video-concepts/README.md). Aucun changement du site à cette étape.


## Bandeau immersif — octobre 2026

L'accueil intègre désormais la vidéo « Fenêtre sur l’Auvergne », générée avec Kling 2.5 Turbo Pro et hébergée sur le site, sans appel fal.ai côté navigateur. Le titre et les CTA sont compactés pour rendre le bandeau visible dans le premier écran ; sur mobile, le texte de présentation reste complet après le bandeau.

- `src/components/sections/ImmersivePanorama.tsx` : lecture muette inline, bouton pause, pause persistante, arrêt hors écran et onglet masqué ; démarre seule à l'arrivée, même avec réduction des animations. La présentation animée du groupe (`Hero.tsx`) est dépliée et démarre seule, muette et en boucle.
- `public/brand-v2/group-auvergne-immersive.mp4` : H.264, 1600 × 638, 20,08 s, 5,1 Mo, sans audio ; aller puis retour à partir du clip de 10 s pour éviter une coupe au raccord.
- `public/brand-v2/group-auvergne-immersive.webp` : poster de 86 Ko pour l'affichage immédiat et sans JavaScript.
- `e2e/immersive-hero.spec.ts` : visibilité initiale desktop/mobile et lecture réellement vérifiée par progression du temps.
- [Compte rendu, captures et validations](docs/2-sprints/bandeau-immersif-20261018/README.md).

## Identités légales — 18 octobre 2026

La SAS IAvarone Conseil est seule éditrice de ce site : mentions légales, footer, responsable du traitement et `legalName` JSON-LD. `src/lib/site.ts` reste la référence (forme SAS, siège 8 T boulevard Léon Malfreyt, capital 150 €, SIRET 932 210 339 00010). L’EI reste présentée dans sa biographie et la marque de formation ; les huit relations de marques sont conservées.

Tests publics indépendants `e2e/legal-identities.spec.ts`, intégrés à `verify` : rouge avant correction, puis 76 E2E verts avec `PORT=32703 npm run verify`. Trois revues indépendantes favorables, dont sécurité bloquante. [Bilan et preuves du lot L1](docs/2-sprints/identites-legales-20261018/README.md). Le lot est intégré à `main` ; les identités légales sont couvertes par la suite `verify` actuelle.

## Accueil vidéo validé : novembre 2026

La vidéo commence directement sous le menu. Le titre, la phrase courte, le bouton principal
et la preuve sont superposés en bas à gauche, sans portrait ni ligne « Jérôme Iavarone ».
La couleur et le décor existants sont conservés ; les autres contenus restent sous l’accueil.
Le texte reste rendu par le serveur et disponible sans JavaScript.

La boucle ne lit que les 10 premières secondes du MP4 existant : fondu d’une seconde vers
le poster initial, retour masqué à zéro, puis réapparition progressive. La partie inversée
n’est plus lue ; aucun fichier vidéo n’est régénéré. Pause en haut, adaptée aux fenêtres courtes et persistante
après défilement ; arrêt hors écran/onglet et repli image après erreur.

Copie : `src/lib/site.ts` (`HOME_VIDEO_HERO`).
Les présentations d’anciens heroes ci-dessus constituent l’historique des livraisons.

## Mesure des clics de RDV : novembre 2026

Plan CRO des vitrines du 17 novembre 2026 (`iac_seo/reports/2026-11-17-cro-vitrines/plan.md`).

- Événements GA4 (après « Accepter » seulement) : `booking_click` au clic sur un lien de RDV (`BookingLink`), avec `cta_location`, `cta_page` et `link_url` ; `contact_form_submit` à l'envoi du formulaire. Le seul `page_view` est celui du `config` GA4.
- `cta_location` est obligatoire et typé : `CTA_LOCATIONS` dans `src/lib/site.ts` (`header`, `hero`, `milieu`, `fin`, `footer`, `barre-mobile`, `contact`), repris en `data-cta` sur l'ancre. Libellés des boutons : `BOOKING_CTA`.
- En-tête : bouton de RDV visible à toutes les largeurs (« RDV » sous 640 px), le menu mobile ne le répète plus.
- Pages de service : RDV avant le lien sortant vers la marque, second bouton en fin de page. Pages de ville : lien vers le site du formateur après le bouton de RDV, dans un nouvel onglet.
- Contrôle : `e2e/cro-conversion.spec.ts`.

## Dépendances et outil vidéo
Les paquets `remotion` et `@remotion/*` sont alignés sur 4.0.544, ESLint reste en 9.x (9.39.5). `npm run verify:video-tools` réinstalle le lockfile vidéo puis vérifie lint, TypeScript et bundle ; il est inclus dans `verify` et dans la CI. Le contrôle de sécurité utilise les copies identiques du ci-kit : audit des deux lockfiles, dépendances de développement incluses, blocage seulement des nouvelles failles high/critical par rapport au SHA de base explicite.

Restants de l’audit du 18/11/2026 : picomatch GHSA-fc5q-39xc-vjpf n’a aucune version corrigée publiée ; minimatch GHSA-g3hv-75wg-m249 demande la majeure 11 (hors périmètre autorisé). Aucun override majeur ni exclusion d’avis ajouté. Ces points sont à réexaminer avant le 18/12/2026.

IndexNow : clé renouvelée le 2026-11-18 après les refus HTTP 403 de Bing avec l'ancienne clé. Le script vérifie que la clé servie en production correspond exactement, puis envoie le même lot aux points d'entrée `https://api.indexnow.org/IndexNow` et `https://yandex.com/indexnow`, indépendamment. Le code de sortie vaut 0 si au moins un point d'entrée accepte (HTTP 200 ou 202), et 1 si tous refusent ou échouent, si la clé est invalide ou si son contrôle ou la lecture du sitemap échoue ; attendre la fin du déploiement avant l'envoi.
