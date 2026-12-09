# Gestion de rendez-vous d'une clinique (Teranga RDV)

Projet d'examen Spring Boot (M1 Génie Logiciel), domaine C : **Clinique (prise de RDV)**.

API REST en **monolithe modulaire**, schéma géré par **Flyway**, documentée avec **Swagger**, protégée par **JWT** avec trois rôles, conteneurisée avec **Docker**, accompagnée d'un client **Angular**.

Auteur : Mame Aby Diop

## Lancement en une commande

Prérequis : Docker Desktop (ou Docker + Compose) démarré.

```bash
git clone https://github.com/abibatouJoop-hub/gestion_rdv_clinique.git
cd gestion_rdv_clinique
cp .env.example .env      # PowerShell : Copy-Item .env.example .env
docker compose up --build
```

Avant le premier démarrage, ouvrez `.env` et renseignez au minimum `JWT_SECRET`, `ADMIN_EMAIL` et `ADMIN_PASSWORD` (voir « Authentification et rôles »).

Au premier démarrage, la construction de l'image prend quelques minutes. Les migrations Flyway sont appliquées automatiquement. Quand le journal affiche `Started CliniqueApiApplication` :

| Ressource | URL |
|---|---|
| Swagger UI | http://localhost:8080/swagger-ui.html |
| Santé de l'application | http://localhost:8080/actuator/health |
| Spécification OpenAPI | http://localhost:8080/v3/api-docs |

Les ports par défaut sont ceux ci-dessus. Pour les changer (par exemple `APP_PORT=8081` si le 8080 est occupé), modifiez `.env` : ce fichier n'est jamais versionné.

Arrêt : `docker compose down` (conserve les données) ou `docker compose down -v` (repart d'une base vide).

## Données de test

- Les **6 spécialités** (médecine générale, cardiologie, pédiatrie, dermatologie, gynécologie, ophtalmologie) sont chargées par une migration Flyway.
- Le fichier **docs/requetes.http** déroule les scénarios métier : connexion, création des comptes, d'un médecin, de patients et de créneaux, prise de rendez-vous, quota, conflit, liste d'attente, annulation, présence et absence, rappels et notifications. Il s'ouvre dans IntelliJ IDEA ou VS Code (extension REST Client).
- La spécification complète est exportée dans **docs/openapi.json**.
- Un compte **ADMIN** est créé au premier démarrage à partir de `ADMIN_EMAIL` et `ADMIN_PASSWORD` s'il n'en existe aucun. Les autres comptes se créent ensuite par l'API (`POST /api/utilisateurs`).

## Architecture : 6 modules

```
                    ┌──────────────┐
                    │ transactions │  rendez-vous, liste d'attente, rappels
                    └───┬──────┬───┘
         appelle l'api  │      │  appelle l'api
              ┌─────────▼┐    ┌▼─────────┐
              │catalogue │    │ acteurs  │
              │spécialités,   │patients, │
              │médecins, │    │comptes,  │
              │créneaux  │    │pénalités │
              └──────────┘    └──────────┘

 transactions ┄┄ événements (RendezVousPris, RendezVousAnnule, RappelRendezVous) ┄┄▶ notifications
 securite : JWT, filtre, règles d'accès par rôle (appelle l'api de acteurs)
 shared   : erreurs, configuration (aucune logique métier)
```

| Module | Responsabilité |
|---|---|
| `catalogue` | Spécialités, médecins, créneaux |
| `acteurs` | Patients (pénalités, blocage) et comptes utilisateurs |
| `transactions` | Rendez-vous, liste d'attente, rappels J-1 |
| `notifications` | Messages au patient et au médecin concernés, par événements |
| `securite` | Authentification JWT et autorisations |
| `shared` | Exceptions, format d'erreur, configuration |

Chaque module est un package racine (`sn.isi.clinique_api.<module>`) avec deux sous-packages : `api` (interfaces, DTO, événements : seule partie visible des autres modules) et `internal` (entités, repositories, services, contrôleurs). Aucune relation JPA entre modules (seulement des identifiants) et aucune dépendance cyclique. Les règles sont vérifiées automatiquement par `ArchitectureTest` (Spring Modulith). Détails dans `docs/note-architecture.md`.

## Règles de gestion

| Règle | Valeur |
|---|---|
| Quota | 3 rendez-vous confirmés à venir par patient |
| Patient bloqué | 5 points de pénalité ou plus |
| Annulation à moins de 24 h | +1 point |
| Absence | +2 points |
| Présence | rendez-vous passé à `HONORE`, sans pénalité |
| Créneau déjà pris | inscription possible en liste d'attente ; au retour du créneau, le premier patient éligible l'obtient |
| Conflit | un patient ne peut pas avoir deux rendez-vous qui se chevauchent ; un médecin non plus pour ses créneaux |
| Rappels | une notification la veille (planificateur horaire) |
| Notifications | à chaque prise ou annulation : une pour le patient, une pour le médecin |

Statuts d'un rendez-vous : `CONFIRME`, `ANNULE`, `ABSENT`, `HONORE`. Marquer présent ou absent n'est possible qu'après l'heure du rendez-vous.

Erreurs : un seul format JSON (code, message, horodatage, détails) avec les codes 400, 401, 403, 404 et 409.

## Authentification et rôles

L'API est protégée par un jeton JWT. Toutes les routes exigent un jeton, sauf la connexion, Swagger et `/actuator/health`.

| Rôle | Droits |
|---|---|
| ADMIN | Tout, y compris la gestion des comptes (`/api/utilisateurs`) |
| SECRETAIRE | Patients, médecins, spécialités, créneaux, rendez-vous, liste d'attente, notifications |
| MEDECIN | Lecture de ses propres rendez-vous et notifications, marquer son patient présent ou absent |

Les patients ne se connectent pas : ils reçoivent les notifications de la clinique. Un médecin ne voit que ses propres données (le rendez-vous d'un confrère renvoie 404).

### Variables d'environnement

| Variable | Rôle |
|---|---|
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Compte ADMIN créé au premier démarrage s'il n'en existe aucun |
| `JWT_SECRET` | Clé de signature des jetons (32 caractères minimum, l'application refuse de démarrer sinon) |
| `JWT_EXPIRATION_MINUTES` | Durée de validité d'un jeton (60 par défaut) |

Générer un secret (PowerShell) :

```powershell
$b = New-Object byte[] 48; [System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b); [Convert]::ToBase64String($b)
```

### Utilisation

1. `POST /api/auth/connexion` avec `{"email": "...", "motDePasse": "..."}` renvoie un jeton.
2. Envoyer ensuite `Authorization: Bearer <token>` à chaque requête.
3. Dans Swagger, le bouton **Authorize** permet de coller le jeton une fois pour toutes.

Flux d'un nouveau médecin : la secrétaire enregistre le médecin, puis l'ADMIN lui crée son compte (`POST /api/utilisateurs`, rôle `MEDECIN`, avec son `medecinId`).

### Codes d'erreur de sécurité

| Code | Signification |
|---|---|
| 401 `NON_AUTHENTIFIE` | Jeton absent, invalide ou expiré |
| 401 `IDENTIFIANTS_INVALIDES` | E-mail ou mot de passe incorrect |
| 403 `ACCES_REFUSE` | Rôle insuffisant pour cette action |
| 404 | Ressource inexistante ou appartenant à un autre médecin |

## Tests

```bash
cd clinique_api
./mvnw test          # PowerShell : .\mvnw test
```

**79 tests** :

| Famille | Nombre | Contenu |
|---|---|---|
| Unitaires (JUnit 5, Mockito) | 40 | Quota, pénalités, présence et absence, liste d'attente, notifications, filtrage par médecin |
| Intégration (MockMvc, Testcontainers) | 37 | Un jeu par module, sur un vrai PostgreSQL éphémère, y compris la sécurité (401, 403, 404) et les comptes. Docker doit être démarré |
| Architecture (Spring Modulith) | 2 | `ApplicationModules.verify()` |

## Migrations Flyway

Un dossier par module dans `clinique_api/src/main/resources/db/migration/`. Hibernate est réglé sur `ddl-auto: validate` : seul Flyway crée et fait évoluer le schéma. Une migration déjà appliquée n'est jamais modifiée.

## Frontend (Angular)

Le dossier `clinique_front` contient le client Angular **Teranga RDV**, destiné au personnel de la clinique (secrétaire, administrateur, médecin). Il utilise l'authentification de l'API : le jeton est envoyé par un intercepteur et les écrans sont limités selon le rôle.

```bash
cd clinique_front
npm install
npx ng serve         # http://localhost:4200
```

Les appels `/api/...` sont redirigés vers l'API par `proxy.conf.json`. Adaptez le port de la cible si votre API n'écoute pas sur 8081.

## Déclaration des outils d'assistance

J'ai utilisé **Claude (Anthropic)** comme assistant pour : la conception du découpage en modules, la rédaction d'une partie du code et des tests, la réalisation du client Angular, et la résolution d'erreurs de configuration Docker, Maven et Testcontainers.

Je me suis assuré de comprendre chaque partie du code livré.