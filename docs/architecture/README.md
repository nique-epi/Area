# Architecture : le moteur, le worker et le modèle de workflow

Ce document décrit les composants d'AREA et ce qu'ils s'échangent, le moteur qui remarque les
événements des services et exécute les workflows, et ce que ce moteur attend d'un workflow. Il
s'adresse à un développeur qui doit toucher au worker, à un connecteur ou au format d'un workflow.

Il est versionné avec le code : un changement du moteur, d'une file ou d'un hook le met à jour dans
la même pull request. Les détails ont chacun leur référence, que ce document résume et cite :

| Sujet                                                         | Référence                                                           |
| ------------------------------------------------------------- | ------------------------------------------------------------------- |
| Le format d'une définition, ses règles, la substitution       | [Définition d'un workflow](../workflows/README.md)                  |
| Le contrat d'un connecteur, le catalogue, `/about.json`       | [Connecteurs de services](../connectors/README.md)                  |
| Les routes `/workflows` et l'ordre des appels de planning     | [API des workflows](../api/workflows.md)                            |
| Les tables                                                    | [Schéma de la base](../database/README.md)                          |
| Pourquoi BullMQ sur Redis                                     | [ADR 0001](../adr/0001-file-de-jobs-bullmq-redis.md)                |
| Pourquoi un identifiant par événement et un premier poll muet | [ADR 0002](../adr/0002-identite-et-deduplication-des-evenements.md) |

## Les composants et leurs échanges

Qui parle à qui ? Les clients ne parlent qu'à l'API. Le serveur tourne en deux processus, l'API et
le worker, qui partagent PostgreSQL et Redis ; seul le worker exécute les workflows.

```mermaid
flowchart LR
  accTitle: Les composants d'AREA et leurs échanges
  accDescr: Le client web et le client mobile envoient des requêtes HTTP à l'API. L'API lit et écrit PostgreSQL, planifie les polls dans Redis et échange avec GitHub et Discord le temps d'un branchement OAuth. Le worker prend dans Redis les polls et les runs, lit et écrit PostgreSQL, et appelle les services pour lire les Actions et faire les REActions.
  Web["Client web<br/>Next.js"]:::client -- "HTTP" --> Api["API<br/>NestJS"]:::server
  Mobile["Client mobile<br/>Expo"]:::client -- "HTTP" --> Api
  Api -- "SQL" --> Postgres[("PostgreSQL")]:::store
  Api -- "planifie les polls" --> Redis[("Redis")]:::store
  Redis -- "polls et runs" --> Worker["Worker<br/>NestJS"]:::worker
  Worker -- "SQL" --> Postgres
  Worker -- "Actions, REActions" --> Services["Services tiers<br/>GitHub, Discord"]:::external
  Api -- "OAuth" --> Services
  classDef client fill:#1d4ed8,stroke:#1d4ed8,color:#ffffff
  classDef server fill:#6d28d9,stroke:#6d28d9,color:#ffffff
  classDef worker fill:#be185d,stroke:#be185d,color:#ffffff
  classDef store fill:#0f766e,stroke:#0f766e,color:#ffffff
  classDef external fill:#b45309,stroke:#b45309,color:#ffffff
```

| Échange             | Ce qui passe                                                                                                                                                        |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Clients → API       | Toutes les requêtes, en HTTP, avec le cookie de session. Les deux clients appellent l'API par le client généré depuis son document OpenAPI                          |
| API → PostgreSQL    | Comptes, sessions, services branchés, workflows ; l'historique des runs en lecture                                                                                  |
| API → Redis         | Un poll répété par workflow actif, ajouté à l'activation et retiré à la désactivation ou à la suppression ; la sonde de disponibilité y demande si un worker écoute |
| API → services      | Le branchement d'un service en OAuth : l'échange du code contre les jetons, et pour Discord la lecture du compte                                                    |
| Redis → worker      | Les jobs des deux files, `workflow-polls` et `workflow-runs`. Le worker met lui-même les runs en file pendant un poll : aucune route n'en ajoute                    |
| Worker → PostgreSQL | Les événements déjà vus, la portée surveillée d'un workflow, les runs et leur issue                                                                                 |
| Worker → services   | `detect` pour demander ce qu'une Action a vu, `react` pour faire une REAction, au nom du propriétaire du workflow                                                   |

Les deux processus sont construits depuis la même image et le même code (`main.ts` pour l'API,
`worker.ts` pour le worker). Le worker est une application NestJS sans serveur HTTP ; dans Docker
Compose c'est le service `worker`. Il consomme les deux files, chacune un job à la fois (la
concurrence par défaut de BullMQ) : un poll et un run peuvent donc s'exécuter en même temps.
Plusieurs conteneurs worker peuvent tourner, et BullMQ ne donne un job qu'à un seul d'entre eux.

## Le moteur

Le moteur, c'est ce que fait le worker : interroger chaque workflow actif, mettre un run en file pour
chaque événement nouveau, puis exécuter ce run.

### Deux files

| File             | Job            | Contenu du job                                                    | Ajouté par                                      | Conservé après la fin                           |
| ---------------- | -------------- | ----------------------------------------------------------------- | ----------------------------------------------- | ----------------------------------------------- |
| `workflow-polls` | `poll-trigger` | l'identifiant du workflow                                         | un planificateur BullMQ, toutes les 60 secondes | rien en cas de succès ; les 100 derniers échecs |
| `workflow-runs`  | `execute-run`  | l'identifiant du run, celui du workflow, ce que l'Action a publié | le worker, pendant un poll                      | 7 jours, succès comme échec                     |

L'intervalle de 60 secondes est **provisoire** : il sera réglé par service quand un service en
demandera un autre. Tant qu'il ne l'est pas, tout workflow est interrogé toutes les minutes.

### Du poll au run

Que se passe-t-il chaque minute pour un workflow actif ?

```mermaid
sequenceDiagram
  accTitle: Du poll d'un workflow à l'exécution de son run
  accDescr: Toutes les minutes, Redis donne au worker le poll d'un workflow. Le worker lit le workflow dans PostgreSQL et demande au service ce que l'Action a vu. Pour chaque événement inconnu, il met un run en file dans Redis sous un identifiant calculé, puis enregistre l'événement dans PostgreSQL. Plus tard, Redis lui donne le run : il l'écrit RUNNING, fait chaque REAction sur le service, puis l'écrit SUCCEEDED ou FAILED.
  participant R as Redis
  participant W as Worker
  participant D as PostgreSQL
  participant S as Service
  R->>W: job poll-trigger
  W->>D: lit le workflow et les événements déjà vus
  W->>S: detect (l'Action)
  S-->>W: événements, du plus ancien au plus récent
  W->>R: run en file, id calculé
  W->>D: événement enregistré
  Note over R,W: plus tard, même worker ou un autre
  R->>W: job execute-run
  W->>D: run RUNNING
  W->>S: react, une fois par REAction
  W->>D: run SUCCEEDED ou FAILED
```

| Étape               | Ce qui se passe                                                                                                                                                                        |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| lit le workflow     | Un workflow supprimé retire son propre poll ; un workflow désactivé ne fait rien                                                                                                       |
| detect              | Le connecteur de l'Action rend des événements `{ externalId, published }` ; un refus du service fait échouer le poll et écrit un run `FAILED` sur le trigger dans l'historique         |
| run en file         | Seulement pour un événement jamais vu ; au premier poll d'un trigger, tout est enregistré et rien n'est mis en file (voir [Les hooks](#les-hooks))                                     |
| run RUNNING         | La ligne `workflow_run` est créée sous l'identifiant du job, ou reprise si elle existe encore `RUNNING`                                                                                |
| react               | Le worker relit la définition, la contrôle à nouveau contre le catalogue, puis suit les nœuds depuis le trigger                                                                        |
| SUCCEEDED ou FAILED | Un run échoue sur le premier nœud qui échoue ; il garde l'`id` de ce nœud et un message. Les règles du message sont dans [Définition d'un workflow](../workflows/README.md#lexécution) |

### L'exécution d'un run

Le worker part du trigger, dont les valeurs sont dans le job, et suit le successeur de chaque nœud
jusqu'à un nœud qui n'en a pas :

- à une REAction, il remplace les références de ses paramètres, contrôle chaque valeur contre le type
  que le catalogue déclare, puis demande au connecteur de la faire pour le propriétaire du workflow.
  Ce que la REAction publie devient lisible par les nœuds suivants ;
- à une condition, il compare la clé visée à la valeur, et continue par une seule branche, ou s'arrête
  si cette branche est vide ;
- au premier nœud qui échoue, le run s'arrête. Une REAction déjà faite n'est pas annulée, et un run
  échoué n'est pas retenté.

## Le modèle de workflow

Un workflow (une AREA pour l'utilisateur) est une liste à plat de nœuds, où chaque nœud nomme celui
qui le suit. Il y a trois types de nœuds :

| Type      | Nombre                         | Rôle                                                                                         |
| --------- | ------------------------------ | -------------------------------------------------------------------------------------------- |
| trigger   | exactement 1                   | l'Action d'un service qui démarre le workflow ; il est le premier nœud de tout run           |
| reaction  | 1 à 49 (48 avec une condition) | une REAction d'un service, faite quand le run atteint ce nœud                                |
| condition | 0 ou 1                         | compare une valeur publiée à une constante, et choisit entre deux branches, `then` et `else` |

Une définition contient 50 nœuds au plus. Les branches ne se rejoignent pas et rien ne boucle : le
chemin d'un run est une suite de nœuds sans retour. Une branche peut être vide, ce qui termine le run,
mais pas les deux.

Le serveur contrôle une définition avant tout enregistrement, par `POST /workflows` et
`PATCH /workflows/:id`, et refuse avec un 400 qui liste tous les problèmes. La forme exacte, chaque
règle avec son message et les opérateurs d'une condition sont dans
[Définition d'un workflow](../workflows/README.md#les-règles-contrôlées-à-lenregistrement).

### Les données entre les étapes

Un nœud transmet des valeurs aux nœuds qui le suivent sur le chemin du run. Ce qu'il publie, et
comment un autre nœud le reprend, est décrit dans la référence :

- [ce que publie chaque type de nœud](../workflows/README.md#ce-que-publie-chaque-nœud) : le trigger
  les clés de son Action, une réaction les clés de sa REAction, la condition rien ;
- [les références](../workflows/README.md#les-références) : `{{ trigger.title }}`, l'`id` d'un nœud
  précédent et une clé qu'il publie, contrôlées à l'enregistrement ;
- [la substitution à l'exécution](../workflows/README.md#la-substitution-à-lexécution) : une valeur
  absente fait échouer le run sur ce nœud au lieu d'envoyer un texte troué, et une valeur substituée
  est copiée telle quelle, jamais évaluée ni relue.

## Les hooks

Un hook est ce qui remarque qu'une Action a eu lieu. Aujourd'hui le seul hook est le **poll** : le
worker interroge le service toutes les minutes. Les webhooks, où le service prévient AREA lui-même,
sont **prévus** et ne sont pas écrits ; ils doivent passer par la même identification et la même
table que le poll.

### Identifier un événement

Le connecteur donne à chaque événement l'identifiant que le service lui donne : le numéro d'une
issue, l'id d'un message Discord. Le worker le préfixe par la **portée** du trigger, une empreinte de
son service, de son Action et de ses paramètres. L'issue 42 de deux dépôts différents donne donc deux
événements, même dans un workflow dont on a changé le dépôt surveillé.

Un événement vaut pour un workflow : deux workflows qui voient la même issue lancent chacun leur run.

L'identifiant du run d'un événement n'est pas tiré au hasard : c'est un UUID version 5 calculé depuis
l'identifiant du workflow et celui de l'événement. Le même événement du même workflow donne toujours
le même run, et ce run est aussi l'identifiant du job dans Redis.

### Planifier

| Moment                                | Ce qui est fait                                                                                                                                              |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Un workflow est créé actif            | L'API l'écrit, puis ajoute un planificateur BullMQ nommé par l'identifiant du workflow, toutes les 60 secondes ; si l'ajout échoue, le workflow est supprimé |
| Un workflow est activé                | L'API ajoute le planificateur, puis écrit l'état en base                                                                                                     |
| Un workflow est désactivé ou supprimé | L'API retire le planificateur, après avoir écrit en base                                                                                                     |
| Le worker démarre                     | Il replanifie chaque workflow actif ; replanifier un poll qui existe ne change rien                                                                          |

L'ordre des écritures fait qu'une erreur au milieu ne laisse jamais un workflow actif sans poll : au
pire, un poll reste pour un workflow désactivé ou supprimé, et le poll l'ignore ou se retire. Un
workflow créé reste pourtant sans poll, jusqu'au prochain démarrage du worker, dans deux cas : le
processus de l'API s'arrête entre l'écriture du workflow et l'ajout de son poll, ou l'ajout du poll
puis la suppression qui le compense échouent tous les deux.

### Persister

| Donnée                  | Où                                                        | Écrite par                                                                                           | Combien de temps                                  |
| ----------------------- | --------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| Le poll planifié        | Redis                                                     | l'API, et le worker à son démarrage                                                                  | tant que le workflow est actif                    |
| La portée surveillée    | colonne `watchedTrigger` de `workflow`                    | le worker, au premier poll d'un trigger ; l'API la remet à vide à chaque activation ou désactivation | jusqu'au prochain changement d'état               |
| Les événements déjà vus | table `processed_event`, unique par workflow et événement | le worker, pendant un poll                                                                           | jusqu'à la suppression du workflow ; aucune purge |
| Le job d'un run         | Redis, file `workflow-runs`                               | le worker, pendant un poll                                                                           | 7 jours après sa fin                              |
| Le run et son issue     | table `workflow_run`                                      | le worker                                                                                            | jusqu'à la suppression du workflow                |

Le premier poll d'un trigger enregistre tout ce que le service montre et ne lance rien : un workflow
qu'on vient d'activer ne se déclenche pas pour ce qui existait déjà. Il repart de ce poll muet quand
la portée notée n'est plus celle du trigger, donc après un changement de trigger et après chaque
activation ou désactivation.

Pour un événement nouveau, le poll écrit dans cet ordre : il met le run en file dans Redis, **puis**
enregistre l'événement dans PostgreSQL. Un événement reste enregistré même si son run échoue, donc
aucun poll suivant ne le rejoue.

### Pas deux fois après un crash du worker

Le worker peut s'arrêter à tout moment : un conteneur tué, une machine qui redémarre. BullMQ verrouille
chaque job pour 30 secondes et renouvelle ce verrou tant que le worker vit ; toutes les 30 secondes, un
worker en marche remet en attente un job dont le verrou a expiré (valeurs par défaut de BullMQ 6, non
changées ici). Selon le moment de l'arrêt :

| Le worker s'arrête…                                    | Ensuite                                                                                                                                            | Résultat                                                  |
| ------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| pendant un poll, avant de mettre le run en file        | Le poll suivant voit encore l'événement comme inconnu                                                                                              | Un run, si le service montre encore l'événement           |
| entre la mise en file et l'enregistrement              | Le poll suivant remet le run en file sous le même identifiant ; BullMQ ignore un job dont l'identifiant existe déjà, puis l'événement s'enregistre | Un seul run                                               |
| pendant un run                                         | Le job est remis en attente ; la ligne du run est encore `RUNNING`, donc le run repart du trigger                                                  | Un seul run, mais une REAction déjà faite est **refaite** |
| après la fin du run, avant que BullMQ note le job fini | Le job est remis en attente ; la ligne du run est déjà terminée                                                                                    | Rien n'est exécuté une seconde fois                       |

La garantie est donc : **un événement donne au plus un run**, et une REAction est faite **au moins une
fois**. Une REAction n'est faite deux fois que si le worker meurt pendant ce run.

Deux limites connues, non traitées aujourd'hui :

- **Un run abandonné deux fois reste `RUNNING`.** BullMQ ne remet un même job en attente qu'une fois ;
  au second abandon il le passe en échec sans appeler le worker, et rien n'écrit la fin du run.
- **Un run en file est perdu si Redis perd ses données.** Le service `redis` de `compose.yml` n'a pas
  de volume : un conteneur recréé repart vide. Les polls ne reviennent qu'au prochain démarrage du
  worker, et un run qui attendait n'est jamais rejoué, puisque son événement est déjà enregistré.

## Les choix du groupe sur le moteur

Le sujet laisse ces points à l'équipe. Les choix sur le format d'un workflow (branche vide, casse du
texte, valeur absente…) sont dans [Définition d'un workflow](../workflows/README.md#les-choix-du-groupe).

| Question                                 | Décision                                                                                                                                           |
| ---------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Comment remarquer une Action             | Un poll toutes les 60 secondes (**provisoire**) ; les webhooks sont prévus                                                                         |
| Où attendent les jobs                    | BullMQ sur Redis ([ADR 0001](../adr/0001-file-de-jobs-bullmq-redis.md))                                                                            |
| Comment reconnaître un événement déjà vu | Par l'identifiant que le service lui donne, préfixé par la portée du trigger ([ADR 0002](../adr/0002-identite-et-deduplication-des-evenements.md)) |
| Ce qui existait avant l'activation       | Enregistré par un premier poll muet, jamais exécuté                                                                                                |
| Un événement vu par deux workflows       | Un run pour chacun                                                                                                                                 |
| Un run échoué                            | Pas de nouvel essai                                                                                                                                |
| Un run interrompu par l'arrêt du worker  | Repris depuis le trigger : une REAction déjà faite est refaite                                                                                     |
| La purge des événements déjà vus         | Aucune ; ils partent avec leur workflow                                                                                                            |

## Où intervenir

| Vous voulez…                                            | Regardez                                                                                        |
| ------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Changer l'intervalle des polls ou leur conservation     | `workflows/polling/constants/polling.constants.ts`                                              |
| Changer ce que fait un poll                             | `poll()` dans `workflows/polling/services/polling.service.ts`                                   |
| Changer la portée d'un trigger                          | `workflows/polling/services/helpers/polling.helper.ts`                                          |
| Changer l'identifiant du run d'un événement             | `workflows/runs/services/helpers/run.helper.ts`                                                 |
| Changer la conservation des runs dans Redis             | `workflows/runs/jobs/constants.ts`                                                              |
| Changer ce que fait un run                              | `execute()` dans `workflows/runs/services/runs.service.ts`                                      |
| Changer le parcours des nœuds                           | `workflows/runs/services/helpers/execution.helper.ts`                                           |
| Planifier ou retirer un poll depuis une route           | `workflows/library/services/library.service.ts`                                                 |
| Ajouter un consommateur de file                         | un fichier `*.processor.ts`, déclaré dans `worker.module.ts`                                    |
| Écrire ce qu'une Action voit ou ce qu'une REAction fait | `detect` et `react` du connecteur, contrat dans `connectors/registry/models/connector.model.ts` |

Les chemins sont relatifs à `apps/api/src/`.
