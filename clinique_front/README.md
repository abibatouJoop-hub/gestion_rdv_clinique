# Teranga RDV · frontend Angular

Interface web de la clinique : prise de rendez-vous, planning, liste d'attente, patients,
médecins et créneaux, notifications et comptes du personnel. Elle consomme l'API Spring Boot
du dossier [`clinique_api`](../clinique_api), qu'elle ne modifie pas.

Angular 22 (composants autonomes, sans zone.js), signaux, formulaires réactifs typés, SCSS,
tests Vitest. Aucune bibliothèque d'interface : composants et styles maison.

## Prérequis

- Node.js 22 ou plus récent (testé avec Node 24) et npm.
- L'API démarrée (voir le [README principal](../README.md)) : `docker compose up --build` à la racine.
  Le port de l'API est fixé par `APP_PORT` dans le fichier `.env` de la racine (8081 ici).

## Installation et lancement

```bash
cd clinique_front
npm install
npx ng serve
```

Ouvrir <http://localhost:4200>. Les appels `/api/...` sont relayés vers l'API par le proxy
de développement ([`proxy.conf.json`](proxy.conf.json), cible `http://127.0.0.1:8081`) :
l'API n'autorise pas les appels d'une autre origine, le proxy est donc indispensable.
Si l'API écoute sur un autre port, modifier la cible du proxy.

> `ng serve` ne relit ni `angular.json` ni `proxy.conf.json` en cours de route :
> après une modification de l'un d'eux, l'arrêter (Ctrl+C) et le relancer.

**Première connexion** : le compte administrateur est créé par l'API au premier démarrage à partir
des variables `ADMIN_EMAIL` et `ADMIN_PASSWORD` du fichier `.env` de la racine. Aucun identifiant
n'est écrit dans le code du front. L'administrateur crée ensuite les comptes du personnel
(écran **Comptes**).

## Commandes

| Commande | Rôle |
| --- | --- |
| `npx ng serve` | Serveur de développement avec rechargement à chaud |
| `npx ng build` | Build de production dans `dist/clinique_front` |
| `npx ng test --watch=false` | Tests unitaires (Vitest + jsdom), une passe |
| `npx ng test` | Tests en mode veille |

## Rôles et écrans

| Rôle | Accès |
| --- | --- |
| Secrétaire | Tableau de bord, rendez-vous, planning, liste d'attente, patients, médecins, créneaux, notifications |
| Administrateur | Tout ce que voit la secrétaire, plus les **comptes** |
| Médecin | Son agenda et ses notifications |

Le menu et les gardes de route suivent le rôle, mais **la sécurité est assurée par l'API** :
le front ne fait que masquer ce qui serait refusé.

| Écran (route) | Composant | Services | Endpoints de l'API |
| --- | --- | --- | --- |
| Connexion (`/connexion`) | `LoginComponent` | `AuthService` | `POST /api/auth/connexion`, `GET /api/auth/moi` |
| Tableau de bord (`/accueil`) | `DashboardComponent` | `TableauDeBordService`, `RendezVousService`, `CreneauService`, `NotificationService` | `GET /api/rendez-vous`, `GET /api/rendez-vous/attente`, `GET /api/creneaux`, `GET /api/notifications` |
| Nouveau rendez-vous (`/rendez-vous/nouveau`) | `NouveauRdvComponent` | `PatientService`, `CreneauService`, `RendezVousService` | `GET/POST /api/patients`, `GET /api/creneaux?medecinId&date&libre`, `POST /api/rendez-vous`, `POST /api/rendez-vous/attente` |
| Planning (`/rendez-vous`) | `PlanningComponent` | `PlanningService`, `RendezVousService`, `PointageService` | `GET /api/rendez-vous`, `POST /api/rendez-vous/{id}/annulation`, `…/presence`, `…/absence` |
| Liste d'attente (`/attente`) | `AttenteComponent` | `RendezVousService`, `ReferentielService` | `GET /api/rendez-vous/attente`, `DELETE /api/rendez-vous/attente/{id}`, `GET /api/creneaux/{id}` |
| Patients (`/patients`, `?fiche=id`) | `PatientListComponent`, `FichePatientComponent` | `PatientService`, `RendezVousService`, `NotificationService` | `GET/POST/PUT /api/patients`, `GET /api/rendez-vous?patientId`, `GET /api/notifications?patientId` |
| Médecins et spécialités (`/admin/medecins`) | `MedecinsComponent`, `CarteSpecialitesComponent` | `AnnuaireMedecinsService`, `MedecinService`, `SpecialiteService` | `GET/POST/PUT /api/medecins` (filtres `nom`, `specialiteId`, `date`, `disponible`), `GET/POST /api/specialites` |
| Créneaux (`/admin/creneaux`, `?medecinId=id`) | `CreneauxComponent` | `CreneauService`, `ReservationCreneauService` | `GET/POST/PUT/DELETE /api/creneaux`, `GET /api/rendez-vous` (patient d'un créneau réservé) |
| Notifications envoyées (`/admin/notifications`) | `NotificationsComponent` | `JournalNotificationsService`, `RendezVousService` | `GET /api/notifications`, `POST /api/rendez-vous/rappels` |
| Comptes (`/admin/comptes`, ADMIN) | `ComptesComponent` | `UtilisateurService` | `GET/POST /api/utilisateurs`, `PATCH /api/utilisateurs/{id}/activation`, `…/desactivation` |
| Mon agenda (`/medecin/agenda`) | `AgendaComponent` | `RendezVousService`, `PointageService`, `NotificationService` | `GET /api/rendez-vous`, `GET /api/patients/{id}`, `POST /api/rendez-vous/{id}/presence`, `…/absence` |
| Mes notifications (`/medecin/notifications`) | `MesNotificationsComponent` | `NotificationService` | `GET /api/notifications`, `PATCH /api/notifications/{id}/lue` |

`ReferentielService` garde en cache les patients, médecins, spécialités et créneaux, car les
rendez-vous ne contiennent que des identifiants. Il est chargé à l'ouverture de la coquille.

## Organisation du code

```
src/
├── index.html, main.ts, styles.scss
├── styles/                 jetons de design (_tokens), base, badges, formulaires, tableaux
├── assets/                 logo et icône (SVG)
├── environments/           apiBase = '/api'
└── app/
    ├── app.config.ts       routeur, HttpClient + intercepteurs, locale fr-FR
    ├── app.routes.ts       routes paresseuses, gardes de session et de rôle
    ├── core/               ce qui ne dépend d'aucun écran
    │   ├── models/         interfaces des données de l'API (un fichier par ressource)
    │   ├── services/       un service HTTP par ressource + auth, référentiel, toasts, horloge
    │   ├── interceptors/   ajout du jeton, normalisation des erreurs, session expirée
    │   ├── guards/         session (authGuard, sansSessionGuard) et rôle (roleGuard)
    │   └── utils/          dates, paramètres HTTP, erreurs, statuts/badges, règles métier affichées
    ├── layout/shell/       coquille : barre latérale, menu par rôle, zone de contenu
    ├── shared/             composants réutilisables (modale, confirmation, pagination, badges,
    │                       états vide/erreur/chargement, toasts, listes, formulaire patient) et pipes
    ├── features/           un dossier par écran, chacun avec son fichier de routes
    │   ├── auth/  accueil/  rendez-vous/  attente/  patients/  medecin/
    │   └── admin/          medecins/, creneaux/, notifications/, comptes/
    └── testing/            données et session factices pour les tests
```

Principes suivis :

- **Modèle / service / vue** : les composants n'injectent jamais `HttpClient`. Ils passent par
  un service de ressource (`core/services`) ou par un service d'écran qui compose plusieurs
  appels (`PlanningService`, `AnnuaireMedecinsService`…).
- Composants autonomes en `OnPush`, état en signaux, abonnements fermés par `takeUntilDestroyed`.
- Formulaires réactifs typés (`nonNullable`), mode `strict` et `strictTemplates`, aucun `any`.
- Une route paresseuse par écran ; les paramètres d'URL (`?fiche=`, `?medecinId=`) sont liés
  aux entrées des composants.
- Les fiches et formulaires s'ouvrent en fenêtre modale ou en panneau latéral, pilotés par l'URL
  quand on doit pouvoir y arriver depuis un autre écran.

## Sécurité

- Le jeton JWT est gardé en `sessionStorage` (il disparaît avec l'onglet), jamais dans l'URL
  ni dans les journaux. À son expiration ou sur un 401, la session est fermée et l'utilisateur
  renvoyé à la connexion avec un message.
- Aucun mot de passe n'est conservé : le champ est vidé après chaque tentative de connexion,
  et le mot de passe initial d'un compte n'existe que dans la fenêtre de création.
- Aucun `innerHTML` ni `bypassSecurityTrust*` : tout le texte passe par l'interpolation d'Angular.
- Les règles métier (quota, pénalités, annulation tardive) sont rappelées à l'écran, mais seule
  l'API les applique ; ses messages d'erreur sont affichés tels quels.

## Accessibilité

- Lien « Aller au contenu », repères `header` / `nav` / `main`, titre d'onglet par page,
  `aria-current` sur l'entrée de menu active.
- Au changement de page, le focus passe au contenu principal (lecteurs d'écran).
- Fenêtres modales : `role="dialog"` (ou `alertdialog` pour une confirmation), focus piégé,
  fermeture par Échap, retour du focus à l'élément d'origine.
- Chaque champ a son libellé ; les erreurs sont reliées par `aria-describedby` et `aria-invalid`.
- Toasts annoncés (`status`, ou `alert` pour une erreur), anneau de focus visible, mouvements supprimés si le système le demande (`prefers-reduced-motion`).

## Améliorations backend proposées

Le front contourne aujourd'hui ces limites côté client ; les traiter dans l'API allégerait les échanges.

1. **Filtres sur `GET /api/rendez-vous`** : seuls `patientId` et `statut` existent. Le planning,
   l'agenda, le tableau de bord et « Voir le patient » d'un créneau chargent les 1000 rendez-vous
   les plus récents (tri décroissant, pour ne jamais perdre ceux du jour ou à venir) et filtrent
   par médecin, par date ou par créneau à l'écran ; l'historique plus ancien n'y apparaît donc pas.
   Ajouter `medecinId`, `du`/`au` et `creneauId`.
2. **Noms dans les DTO** : rendez-vous et liste d'attente ne renvoient que des identifiants.
   Ajouter `patientNom` et `medecinNom` (comme `CreneauDto.medecinNom`) éviterait le cache de
   référentiel et, pour un médecin (qui ne peut pas lister les patients), un appel par patient.
3. **Créneaux à venir** : `GET /api/creneaux?libre=true` renvoie aussi les créneaux passés.
   Un paramètre `aVenir=true` (ou `depuis`) éviterait de les filtrer à l'écran.
4. **Filtre `type` sur `GET /api/notifications`** : il est fait côté client sur 1000 éléments.
5. **Format d'erreur homogène** : `code` est une chaîne pour les erreurs de sécurité et un nombre
   pour les erreurs métier. Un code métier stable (`CRENEAU_RESERVE`, `QUOTA_ATTEINT`…)
   permettrait des messages adaptés sans analyser le texte.
6. **Mot de passe et accès** : aucun endpoint pour changer ou réinitialiser son mot de passe,
   ni pour demander un compte. Les liens « Mot de passe oublié ? » et « Demander un accès » de
   l'écran de connexion restent donc désactivés (« Bientôt disponible »).
7. **CORS** : `CorsConfig` est vide ; en production, autoriser explicitement l'origine du front
   (ou servir le front derrière le même domaine que l'API).
8. **Documentation** : `docs/openapi.json` ne correspond plus aux contrôleurs ; le régénérer
   depuis `/v3/api-docs`.
9. **Indicateurs** : un endpoint de statistiques (rendez-vous du jour, taux d'absence, créneaux
   libres) remplacerait les calculs du tableau de bord.
