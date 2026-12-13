# AREA — Plan mis à jour pour le MVP et analyse des changements

État au 09/12/2026, cinq jours avant le MVP du 14/12. Le plan de référence est celui du jalon 1,
[`project-plan-milestone-1.pdf`](project-plan-milestone-1.pdf), versionné dans le dépôt le 01/12.
Ce document décrit chaque changement apporté depuis, avec ce qui l'a provoqué et son coût, puis donne
le plan à jour. Les tâches, les responsables et l'avancement sont relevés dans Linear (équipe ARE,
projet Plateforme) le 09/12.

Le PDF du dépôt intègre déjà les décisions du 30/11 et du 01/12 (retrait de Spotify et des webhooks,
iOS, Prisma confirmé) : elles figurent ci-dessous comme changements, avec la date où elles ont été
prises.

## Les changements en bref

| Date  | Changement                                                  | Cause                                                     | Coût                                                                              |
| ----- | ----------------------------------------------------------- | --------------------------------------------------------- | --------------------------------------------------------------------------------- |
| 07/12 | Création d'un workflow depuis le mobile (T18.7)             | Décision d'équipe, maquettes mobiles                      | 1 sous-issue, 2 points de conception ouverts                                      |
| 01/12 | Google Agenda, Linear et service Webhook ajoutés (T28, T29) | Élargir le catalogue                                      | 7 sous-issues, dont les 4 de T28 ; 9 services et 18 composants au lieu de 6 et 12 |
| 01/12 | Webhooks de retour (T28)                                    | Élargir le catalogue, déclenchement immédiat              | 4 sous-issues, une route publique signée, un ADR                                  |
| 01/12 | Spotify définitivement écarté (T29.1 annulée)               | Le sujet n'impose aucun service                           | Aucun : une sous-issue annulée avant tout travail                                 |
| 01/12 | iOS ajouté aux objectifs mobiles (T18.6)                    | Un seul code Expo pour les deux systèmes ; bonus du sujet | 1 sous-issue, un Mac ou EAS, un compte Apple pour un iPhone                       |
| 01/12 | Prisma gardé malgré l'égalité avec Drizzle                  | POC Drizzle du 30/11 : 9 tests sur 9                      | Aucun sur les tâches ; la justification change                                    |
| 30/11 | Spotify et webhooks retirés                                 | Absorber la pause des fêtes                               | Marge réduite à 1 service et 2 composants                                         |
| Plan  | Pause des fêtes en S5 et S6 (21/12 au 03/01)                | Fêtes de fin d'année                                      | 2 semaines sur 8 ; le périmètre obligatoire finit en S7                           |
| Plan  | Date du MVP fixée au 14/12 (fin S3)                         | Déduite : une date par jalon (plan, page 6)               | MVP 3 semaines après le début du projet                                           |

## Analyse de chaque changement

### Date du MVP fixée au 14/12

- **Ce qui a changé.** Avant le plan, le MVP n'avait pas de date, d'après l'équipe (09/12). Le plan du jalon 1 le fixe au
  14/12/2026, fin de S3, soit trois semaines après le début du projet le 23/11.
- **La preuve qui l'a causé.** Le plan ne donne pas la raison de cette date. Il précise seulement que
  chaque jalon devient une milestone Linear (page 6) : une date était donc nécessaire pour y rattacher
  les tâches du MVP. C'est une déduction, pas une décision écrite de l'équipe.
- **Coût.** 47 sous-issues sont rattachées au jalon MVP. Au 09/12, 19 sont faites et 28 restent
  ouvertes (voir « État du MVP au 09/12 »).

### Pause des fêtes en S5 et S6

- **Ce qui a changé.** Aucun travail n'est prévu du 21/12 au 03/01. Le périmètre obligatoire se
  termine en S7 ; S8 garde la documentation finale, la soutenance et les bonus.
- **La preuve qui l'a causé.** Les fêtes de fin d'année tombent sur deux des huit semaines du
  projet (plan, page 5).
- **Coût.** Deux semaines sur huit, soit un quart du calendrier. Le retrait de Spotify et des
  webhooks le 30/11 en découle directement.

### Spotify et webhooks retirés le 30/11

- **Ce qui a changé.** Le catalogue est réduit à six services, dont quatre en OAuth2, et 12
  composants (7 actions, 5 réactions). Tous les services sont surveillés par polling.
- **La preuve qui l'a causé.** La pause des fêtes retire deux semaines de travail ; le plan
  l'indique en page 2 : retrait « pour absorber la pause des fêtes ».
- **Coût.** La marge au-dessus du minimum du sujet (S ≥ 5, A + R ≥ 10) tombe à un service et deux
  composants : un connecteur abandonné aurait mis le projet sous le minimum.

### Prisma gardé malgré l'égalité avec Drizzle

- **Ce qui a changé.** Prisma était retenu parce que seul son POC était validé avec Better Auth.
  L'équipe le garde le 01/12, comme choix d'équipe à score égal (4,50 contre 4,50).
- **La preuve qui l'a causé.** Le POC Drizzle du 30/11 (Nolan) passe 9 tests sur 9 avec Better Auth
  1.7.29 et PostgreSQL 17.9 : l'argument qui départageait les deux ORM tombe (plan, pages 24, 28 et 36).
- **Coût.** Aucun sur les tâches : le schéma Prisma (T04.1) est fait le 03/12. Drizzle reste le repli
  direct si le typage du JSONB devient trop pénible.

### iOS ajouté aux objectifs mobiles le 01/12

- **Ce qui a changé.** Le client mobile vise Android et iOS, avec un seul code Expo. L'app iOS est
  une sous-issue de T18 : T18.6 (ARE-125), build, simulateur et VoiceOver.
- **La preuve qui l'a causé.** Le sujet exige Android et autorise iOS comme quête bonus. Expo cible
  les deux avec les composants natifs de chaque système (plan, page 13). Ce choix écarte Kotlin +
  Compose avant la notation, alors que son POC du 30/11 avait les builds les plus rapides (APK
  release en 26 s, 1,2 Mo).
- **Coût.** Une sous-issue. Le build iOS demande un Mac avec Xcode ou le service EAS ; installer
  l'app sur un vrai iPhone demande un compte Apple.

### Spotify définitivement écarté le 01/12

- **Ce qui a changé.** La révision du 01/12 a envisagé de reprendre Spotify (T29.1, ARE-132), puis
  l'a annulée le jour même.
- **La preuve qui l'a causé.** Décision d'équipe : le sujet n'impose aucun service (ARE-127, ARE-132).
- **Coût.** Aucun : la sous-issue est annulée avant tout travail.

### Webhooks de retour le 01/12 (T28)

- **Ce qui a changé.** Le serveur reçoit les événements des fournisseurs sur une route par
  fournisseur, vérifiée par signature HMAC, mise en file BullMQ et dédupliquée. GitHub passe par
  webhook, le polling restant en repli quand la stack n'a pas d'URL publique.
- **La preuve qui l'a causé.** Élargir le catalogue et déclencher un workflow dès l'arrivée de
  l'événement, sans attendre le prochain polling (ARE-126).
- **Coût.** Quatre sous-issues (T28.1 à T28.4, ARE-128 à ARE-131), sans date dans Linear. Une route
  publique de plus à protéger (signature, protection SSRF de la réaction « appeler une URL »), le
  scope GitHub `admin:repo_hook`
  ([doc](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/scopes-for-oauth-apps)), et un ADR sur le choix polling + webhooks. La phrase du plan « tous
  les services sont surveillés par polling » n'est plus vraie.

### Google Agenda, Linear et service Webhook ajoutés le 01/12 (T28, T29)

- **Ce qui a changé.** Trois services s'ajoutent : Google Agenda et Linear (T29, ARE-127), et un
  service Webhook générique (T28.3 et T28.4). Le catalogue passe de 6 à 9 services et de 12 à 18
  composants (10 actions, 8 réactions).
- **La preuve qui l'a causé.** Élargir le catalogue avec des cas d'usage réels : relier l'agenda et
  le suivi de projet de l'équipe aux autres services (user story de ARE-127). Le retrait du 30/11
  avait laissé une marge d'un seul service au-dessus du minimum.
- **Coût.** Sept sous-issues : T29.2 à T29.4 (ARE-133 à ARE-135) et T28.1 à T28.4 (ARE-128 à
  ARE-131), ces quatre dernières déjà comptées avec le retour des webhooks. La marge passe à quatre services et huit composants. Linear demande le scope `admin`
  pour créer un webhook par l'API ([doc](https://linear.app/developers/webhooks)).

### Création d'un workflow depuis le mobile le 07/12 (T18.7)

- **Ce qui a changé.** Le mobile reçoit un éditeur qui crée un workflow : un nom, une action et une
  ou plusieurs réactions (T18.7, ARE-136, en Backlog). Modifier un workflow existant depuis le
  mobile reste hors périmètre.
- **La preuve qui l'a causé.** Décision d'équipe du 07/12, appuyée sur les maquettes Android et iOS
  « Nouveau workflow » et « Choisir une action » ([docs/design/mobile](design/mobile/README.md)). Le
  plan limite le mobile à lister, activer et montrer l'historique des workflows, la création étant hors
  périmètre (page 13) : c'est un ajout de l'équipe, pas une exigence.
- **Coût.** Une sous-issue, bloquée par T18.2 et T07.3. Deux points restent à trancher : la
  condition, proposée par l'éditeur web et absente des maquettes mobiles, et le bouton « Connecter »
  d'un service, qui demande une connexion OAuth lancée depuis le mobile, prévue par aucune issue.

## Plan à jour

### Jalons et calendrier

Les jalons du plan sont inchangés : plan fin S1 (29/11/2026), MVP le 14/12/2026 (fin S3), rendu final
fin S8 (17/01/2027), pause des fêtes en S5 et S6. Semaines du lundi au dimanche : S1 23/11, S2 30/11,
S3 07/12, S4 14/12, S5 21/12, S6 28/12, S7 04/01, S8 11/01.

Le jalon Plan n'est pas clos dans Linear : ses six sous-issues sont faites, la dernière (T01.6) le
04/12, cinq jours après l'échéance, mais T01 reste « In Progress ».

### Tâches

Les responsables sont ceux des issues Linear : l'assigné de l'issue parente, puis les assignés des
sous-issues. « Faites » compte toutes les sous-issues terminées d'une tâche, quel que soit leur
jalon, sous-issues annulées exclues. T27 n'a pas de sous-issue : « Tous » vient du plan. Les titres sont ceux de
Linear. Pour les tâches T28 et T29 et la sous-issue T18.7, la semaine reste à fixer. L'app iOS (T18.6)
est prévue en S8 par le plan.

| #   | Tâche                                                      | Linear  | Responsables         | Semaine | Jalon | Faites |
| --- | ---------------------------------------------------------- | ------- | -------------------- | ------- | ----- | ------ |
| T01 | Plan : POC, documents de sélection, fonctionnalités        | ARE-1   | Tous                 | S1      | Plan  | 6 / 6  |
| T02 | Monorepo et CI                                             | ARE-2   | Yannis               | S2      | MVP   | 3 / 3  |
| T03 | Docker Compose et healthchecks (SYS-HEALTH)                | ARE-4   | Yannis, Lukas        | S2–S3   | MVP   | 3 / 4  |
| T04 | Schéma Prisma et migrations                                | ARE-5   | Yannis, Nolan        | S2–S3   | MVP   | 2 / 3  |
| T05 | Auth : inscription avec confirmation par email, connexion  | ARE-6   | Loann                | S2      | MVP   | 4 / 4  |
| T06 | OpenAPI sur /docs, client généré ; conformité après le MVP | ARE-7   | Loann                | S2–S4   | MVP   | 1 / 4  |
| T07 | Registre des connecteurs et catalogue                      | ARE-3   | Nolan                | S2      | MVP   | 3 / 3  |
| T08 | Connexion OAuth2, jetons chiffrés (SEC-CRYPTO)             | ARE-8   | Loann                | S3–S4   | MVP   | 0 / 4  |
| T09 | Worker : polling et déduplication (ENG-ASYNC)              | ARE-9   | Nolan                | S2–S4   | MVP   | 1 / 4  |
| T10 | Moteur de workflows : validation, variables, condition     | ARE-10  | Nolan, Lukas, Yannis | S3      | MVP   | 0 / 4  |
| T11 | Connecteurs GitHub et Discord                              | ARE-11  | Nolan, Lukas         | S3–S4   | MVP   | 0 / 6  |
| T12 | Web : auth, FR/EN, mise en page accessible                 | ARE-12  | Lukas                | S2      | MVP   | 2 / 4  |
| T13 | Web : éditeur de workflows                                 | ARE-13  | Lukas                | S3–S4   | MVP   | 0 / 5  |
| T14 | Tests unitaires et fonctionnels, collections Bruno         | ARE-14  | Tous                 | S2–S8   | Final | 0 / 5  |
| T15 | Première documentation de l'architecture                   | ARE-15  | Loann, Nolan         | S3      | MVP   | 0 / 2  |
| T16 | Démo MVP de bout en bout                                   | ARE-16  | Lukas, Yannis        | S3      | MVP   | 0 / 3  |
| T17 | Plan mis à jour et analyse des changements                 | ARE-17  | Yannis, Loann        | S3      | MVP   | 0 / 2  |
| T18 | Mobile : auth, workflows, historique, FR/EN, iOS, création | ARE-18  | Yannis               | S4–S8   | Final | 1 / 7  |
| T19 | Connexion Google (OIDC)                                    | ARE-19  | Loann, Lukas, Yannis | S7      | Final | 0 / 4  |
| T20 | Connecteurs Gmail et Drive                                 | ARE-20  | Nolan                | S7      | Final | 0 / 2  |
| T21 | Connecteurs Timer et Météo                                 | ARE-21  | Lukas                | S7      | Final | 0 / 2  |
| T22 | Finir les fonctionnalités du catalogue, avec leurs preuves | ARE-22  | Tous                 | S4–S7   | Final | 0 / 5  |
| T23 | Déploiement automatique                                    | ARE-23  | Yannis               | S7      | Final | 0 / 2  |
| T24 | Audit accessibilité WCAG AA                                | ARE-24  | Lukas, Yannis        | S7–S8   | Final | 0 / 3  |
| T25 | Documentation finale et post-mortem                        | ARE-25  | Loann, Lukas, Nolan  | S7–S8   | Final | 0 / 4  |
| T26 | Démo finale et soutenance                                  | ARE-26  | Tous                 | S8      | Final | 0 / 4  |
| T27 | Bonus au choix de l'équipe                                 | ARE-27  | Tous                 | S8      | Final | —      |
| T28 | Webhooks : réception des événements et service Webhook     | ARE-126 | Nolan, Loann         | à fixer | Final | 0 / 4  |
| T29 | Connecteurs Google Agenda et Linear                        | ARE-127 | Nolan, Loann         | à fixer | Final | 0 / 3  |

### Services, actions et réactions

Neuf services, dont six en OAuth2, et 18 composants (10 actions, 8 réactions). La cible du sujet
(S ≥ 5, A + R ≥ 10) est dépassée de quatre services et huit composants.

| Service       | Auth          | Actions                                 | REActions                   | Détection                 | Tâche    |
| ------------- | ------------- | --------------------------------------- | --------------------------- | ------------------------- | -------- |
| Gmail         | OAuth2 Google | Nouveau mail (filtre expéditeur, objet) | Envoyer un mail             | Polling `history.list`    | T20      |
| Google Drive  | OAuth2 Google | Nouveau fichier dans un dossier         | Créer un fichier texte      | Polling `changes.list`    | T20      |
| Google Agenda | OAuth2 Google | Événement qui commence dans N minutes   | Créer un événement          | Polling `events.list`     | T29      |
| GitHub        | OAuth2        | Nouvelle issue · PR fusionnée           | Créer une issue · Commenter | Webhook, polling en repli | T11, T28 |
| Discord       | OAuth2 (bot)  | Message dans un salon                   | Envoyer un message          | Polling                   | T11      |
| Linear        | OAuth2        | Issue passée à un statut                | Créer une issue             | Webhook, polling en repli | T29      |
| Webhook       | URL secrète   | Requête reçue                           | Appeler une URL             | Réception HTTP            | T28      |
| Timer         | Aucune        | Chaque jour à HH:MM                     | —                           | Cron                      | T21      |
| Météo         | Aucune        | Pluie prévue demain (Open-Meteo)        | —                           | Polling                   | T21      |

### Fonctionnalités additionnelles

Le sujet permet de réviser la sélection une seule fois, au MVP : elle « can be revised once at the
second milestone, and is then frozen ». Cette section la confirme ou la révise (T17.2, ARE-93). État
relevé le 12/12 sur `main` et dans Linear.

**Statut : proposée le 12/12, en attente de validation par l'équipe.**

| Id         | Difficulté | Responsable | Observable au MVP                                                                                                   | Reste à livrer                                                                           | Recommandation |
| ---------- | ---------- | ----------- | ------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- | -------------- |
| SYS-HEALTH | 1          | À trancher  | `GET /health/ready` : base, Redis et worker, chacun borné ; `docker compose ps` montre `healthy`                    | L'état des fournisseurs d'auth tiers, exigé par T03.3, n'est pas vérifié                 | Garder         |
| SEC-CRYPTO | 2          | Loann       | Jetons chiffrés en base (T08.2) ; dump en clair d'avant chiffrement ([preuve](features/SEC-CRYPTO.md))              | Preuve d'après chiffrement ; rotation, jeton altéré, logs sans jeton (T22.2)             | Garder         |
| ENG-ASYNC  | 3          | Nolan       | Worker séparé de l'API, files BullMQ sur Redis, aucun job perdu ([ADR 0001](adr/0001-file-de-jobs-bullmq-redis.md)) | Polling (T09.2), déduplication (T09.3), timeouts et concurrence (T09.4), preuves (T22.1) | Garder         |
| ENG-RETRY  | 2          | Lukas       | Rien                                                                                                                | Retries bornés (T22.5), idempotence et file des échecs (T22.3)                           | Garder         |
| ENG-ADR    | 1          | Yannis      | 1 ADR sur 3                                                                                                         | 2 ADR, dont un sur le moteur (T22.4)                                                     | Garder         |

Après cette révision, D = 9 pour une cible de 8. Au MVP, 3 points sur 9 s'observent : SYS-HEALTH
(1) et SEC-CRYPTO (2), à condition que la preuve d'après chiffrement soit capturée avant le 14/12.

#### Raisons d'apprentissage

- **ENG-ASYNC (Nolan).** Concevoir une file de travaux et la reprise après un crash du worker.
- **SEC-CRYPTO (Loann).** Le chiffrement lui-même est confié à Better Auth (XChaCha20-Poly1305), et
  non écrit à la main en AES-256-GCM comme l'annonçait T08.2 : un code de chiffrement maison est un
  risque que la bibliothèque évite. Ce qui reste à apprendre est la rotation d'une clé sans perdre
  les jetons, et la preuve d'une attaque rejouable devant l'évaluateur.
- **ENG-RETRY (Lukas).** Un membre front sort de sa zone : idempotence des réactions, retries
  bornés et file des échecs, sans dépendre d'un broker.
- **SYS-HEALTH.** Un endpoint qui dit l'état de chaque dépendance sans exposer de secret.
- **ENG-ADR (Yannis, tous contribuent).** Écrire les décisions avec leurs vraies alternatives : les
  ADR servent de base aux soutenances individuelles.

#### Fonctionnalités plus dures que prévu

Aucune fonctionnalité n'a été jugée plus dure que prévu au 12/12 : rien n'a été signalé au
responsable local, et rien n'est à reprendre dans le post-mortem à ce titre. Le risque principal
est ENG-RETRY : aucune ligne écrite au MVP, et ses deux sous-issues pèsent 7 points d'estimation.

## État du MVP au 09/12

19 des 47 sous-issues du jalon MVP sont faites. Ce décompte ne prend que les sous-issues rangées dans
le jalon MVP : 8 sous-issues des tâches du MVP sont prévues après lui, dans le jalon Final (T06.4,
T08.3, T09.4, T11.4 à T11.6, T13.4 et T13.5). Les 28 ouvertes se répartissent ainsi :

| Domaine              | Sous-issues ouvertes              | Responsables         |
| -------------------- | --------------------------------- | -------------------- |
| Compose et base      | T03.4 (en cours), T04.3           | Yannis, Nolan        |
| OpenAPI              | T06.2 (en cours), T06.3           | Loann                |
| OAuth2 et SEC-CRYPTO | T08.1, T08.2, T08.4               | Loann                |
| Worker               | T09.2, T09.3                      | Nolan                |
| Moteur               | T10.1, T10.2, T10.3, T10.4        | Nolan, Yannis, Lukas |
| Connecteurs          | T11.1, T11.2, T11.3               | Nolan, Lukas         |
| Web                  | T12.1, T12.3, T13.1, T13.2, T13.3 | Lukas                |
| Documentation        | T15.1, T15.2                      | Loann, Nolan         |
| Démo                 | T16.1, T16.2, T16.3               | Lukas, Yannis        |
| Plan                 | T17.1, T17.2                      | Yannis, Loann        |

La démo du MVP (T16) dépend du moteur (T10), des connecteurs GitHub et Discord (T11) et de l'éditeur
web (T13), dont aucune sous-issue n'est terminée. Le plan annonçait aussi au MVP 3 points
sur 9 observables, le tiers exigé : SYS-HEALTH (1 point) et SEC-CRYPTO (2 points). Pour SYS-HEALTH,
l'endpoint de santé est fait (T03.3, le 09/12), mais les healthchecks Compose (T03.4) sont en cours.
La preuve de SEC-CRYPTO demande le dump des jetons en clair (T08.4) avant leur chiffrement (T08.2),
tous deux ouverts.

## Écarts entre le plan et Linear

Ces écarts sont relevés, pas corrigés : chacun demande une décision de l'équipe.

| Sujet                             | Plan                                                | Linear                                                                    |
| --------------------------------- | --------------------------------------------------- | ------------------------------------------------------------------------- |
| Responsable de SYS-HEALTH         | Yannis                                              | Endpoint de santé (T03.3) fait par Lukas                                  |
| Issues parentes sans responsable  | T01, T14 à T17, T22, T24 à T27 nommés ; T29 absente | Aucun assigné sur ARE-1, 14, 15, 16, 17, 22, 24, 25, 26, 27, 127          |
| Statut des parentes terminées     | —                                                   | T01, T02 et T05 ont toutes leurs sous-issues faites mais restent ouvertes |
| Jalon de T14                      | Court de S2 à S8                                    | Rangé dans Final                                                          |
| Dates                             | Une semaine par tâche                               | Aucune date d'échéance sur les issues, seulement les jalons               |
| Responsables de T25               | Tous                                                | Loann, Lukas, Nolan : aucune sous-issue pour Yannis                       |
| Semaines de T18                   | S4–S7, iOS en S8                                    | Une seule tâche, donc S4–S8 dans le tableau ci-dessus                     |
| Healthchecks Compose (SYS-HEALTH) | S2                                                  | T03.4 toujours en cours le 09/12                                          |

## Questions ouvertes

- Quelle semaine pour T28, T29 et T18.7 ?
- Qui porte SYS-HEALTH : Yannis, comme dans le plan, ou Lukas, qui a fait l'endpoint ?
