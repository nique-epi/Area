# AREA

[![API CI](https://github.com/nique-epi/area/actions/workflows/api-ci.yml/badge.svg)](https://github.com/nique-epi/area/actions/workflows/api-ci.yml)
[![Web CI](https://github.com/nique-epi/area/actions/workflows/web-ci.yml/badge.svg)](https://github.com/nique-epi/area/actions/workflows/web-ci.yml)
[![Mobile CI](https://github.com/nique-epi/area/actions/workflows/mobile-ci.yml/badge.svg)](https://github.com/nique-epi/area/actions/workflows/mobile-ci.yml)
[![Repo CI](https://github.com/nique-epi/area/actions/workflows/repo-ci.yml/badge.svg)](https://github.com/nique-epi/area/actions/workflows/repo-ci.yml)

Plateforme d'automatisation (Actions et REActions entre services), en monorepo TypeScript.

| Dossier       | Contenu                                                     | Outils                          |
| ------------- | ----------------------------------------------------------- | ------------------------------- |
| `apps/api`    | Serveur d'application NestJS 12, exécuté par Bun, port 8080 | ESLint + Prettier, Vitest       |
| `apps/web`    | Client web Next.js 16 en export statique, port 8081         | Biome, Vitest + Testing Library |
| `apps/mobile` | Client Android Expo SDK 58 (React Native 0.88)              | Biome, Jest (`jest-expo`)       |
| `packages/*`  | Code partagé entre les apps (vide pour l'instant)           |                                 |

## Prérequis

- [Bun](https://bun.sh) 1.4.5 : gestionnaire de paquets du dépôt et runtime de l'API (version dans `packageManager`).
- [Node.js](https://nodejs.org) 26 LTS : exécute Next.js, Vitest, ESLint, Jest et Expo (version dans `.node-version`).
- Docker, pour les images et Compose.

## Démarrer

```bash
bun install
```

Une seule installation à la racine : le dépôt est un workspace Bun avec un seul `bun.lock`. Elle pose aussi les hooks git (husky).

```bash
bun run dev
```

Lance les trois apps. Pour une seule, filtrer avec Turborepo :

```bash
bunx turbo run dev --filter=@area/api
```

## Vérifications

| Commande            | Effet                                                                         |
| ------------------- | ----------------------------------------------------------------------------- |
| `bun run lint`      | ESLint + Prettier (API), Biome (web, mobile), garde-fou « client pur » du web |
| `bun run typecheck` | `tsc --noEmit` dans chaque app                                                |
| `bun run test`      | Tests unitaires des trois apps                                                |
| `bun run test:e2e`  | Tests de bout en bout de l'API                                                |
| `bun run build`     | Bundle de l'API, export statique du web, bundle Metro Android                 |
| `bun run check`     | Tout ce qui précède, comme la CI                                              |

Chaque commande accepte un filtre : `bunx turbo run test --filter=@area/web`.

Le web est un client de l'API et rien d'autre : `bun run lint` échoue s'il contient un route handler (`src/app/**/route.ts`) ou une directive `"use server"`.

## Docker

```bash
cp .env.example .env
docker compose up --build
```

| Service         | Rôle                                                                    | Port |
| --------------- | ----------------------------------------------------------------------- | ---- |
| `server`        | API                                                                     | 8080 |
| `client_web`    | Web, servi par nginx ; expose l'APK sur `/client.apk`                   | 8081 |
| `client_mobile` | Construit l'APK Android, le copie dans le volume partagé, puis s'arrête |      |
| `postgres`      | Base de données, identifiants lus dans `.env`                           | 5432 |
| `migrate`       | Applique les migrations Prisma en attente, puis s'arrête                |      |
| `redis`         | File des jobs du worker                                                 | 6379 |
| `mailpit`       | Capte les emails envoyés par le serveur, interface web                  | 8025 |

Les migrations sont appliquées à chaque `docker compose up`, sans commande manuelle : `server` ne démarre qu'une fois `migrate` terminé sans erreur. Les commandes pour le faire à la main sont dans [docs/database](docs/database/README.md#migrations).

Les trois Dockerfiles (`apps/*/docker/Dockerfile`) prennent la racine du dépôt comme contexte. Pour obtenir l'APK seul :

```bash
docker build -f apps/mobile/docker/Dockerfile --target apk --output . .
```

L'APK est un build release signé avec la clé de debug générée par Expo, pour les ABI `arm64-v8a` et `x86_64`.

## CI

Une CI par app (`.github/workflows/api-ci.yml`, `web-ci.yml`, `mobile-ci.yml`), déclenchée seulement quand l'app, `packages/` ou la configuration racine change. Chacune enchaîne lint, typecheck, tests et build, puis construit l'image Docker sans la publier ; la CI mobile publie l'APK en artefact.

`repo-ci.yml` tourne sur chaque PR : messages de commit (commitlint), format et lint Biome, `bun audit` (échec à partir d'une vulnérabilité `high`).

## Conventions

- Branches courtes `feat/<id>-<sujet>`, PR obligatoire avec une relecture.
- [Conventional Commits](https://www.conventionalcommits.org) avec scope obligatoire, par exemple `feat(api): add workflow endpoint`. Le hook `commit-msg` et la CI les vérifient.
- Le hook `pre-commit` lance lint-staged sur les fichiers indexés.
