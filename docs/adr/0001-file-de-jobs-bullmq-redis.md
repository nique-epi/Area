# ADR 0001 · File de jobs : BullMQ sur Redis, dans un worker séparé de l'API

- **Statut** : accepté
- **Date** : 2026-12-04
- **Issue** : ARE-59 (T09.1), sous-issue d'ARE-9 (T09, ENG-ASYNC)

## Contexte

Un workflow AREA doit se déclencher sans client ouvert. Le serveur doit donc pouvoir faire un
travail plus tard ou ailleurs que dans la requête HTTP : interroger un service tiers à intervalle
régulier, puis exécuter les réactions du workflow. Trois exigences en découlent :

1. **La requête répond avant la fin du travail.** Un webhook reçu ou un workflow activé met un
   travail en file et rend la main tout de suite.
2. **Aucun travail en file n'est perdu.** Si le worker s'arrête (déploiement, crash), les travaux
   en attente restent stockés hors du process. Le worker relancé les reprend.
3. **Un même événement ne lance qu'une exécution**, même s'il est vu deux fois (deux polls, un
   webhook rejoué par le fournisseur).

Le serveur est une application NestJS 12 exécutée par Bun 1.4.5, avec PostgreSQL 17 et Prisma 7.

## Options étudiées

Quatre intégrations ont été écrites dans la même application NestJS sous Bun (POC jobs, ARE-31) :
pg-boss avec Prisma, pg-boss avec Drizzle, BullMQ sur Redis et BullMQ sur PostgreSQL. Le tableau
retient les trois voies de stockage.
Chacune a passé les 8 mêmes vérifications : démarrage, exécution, doublon, dix envois simultanés,
retries, envoi interrompu, poll planifié, arrêt propre.

| Critère                                               | BullMQ + Redis                     | BullMQ + PostgreSQL                    | pg-boss + PostgreSQL                           |
| ----------------------------------------------------- | ---------------------------------- | -------------------------------------- | ---------------------------------------------- |
| Délai entre l'envoi et la fin du run                  | 22 ms                              | environ 70 ms                          | environ 505 ms (intervalle de polling minimal) |
| Module NestJS officiel                                | oui (`@nestjs/bullmq`)             | oui                                    | non (intégration écrite à la main)             |
| Code d'intégration écrit                              | 74 lignes                          | 17 lignes de plus que BullMQ sur Redis | 112 lignes                                     |
| Reprise après la mort d'un worker, réglages courts    | 6,4 s                              | non testé                              | 6,7 s                                          |
| Envoi du job et écriture en base dans une transaction | non : ordre d'écriture à respecter | non                                    | oui                                            |
| Services à exploiter                                  | PostgreSQL et Redis                | PostgreSQL seul                        | PostgreSQL seul                                |

- La reprise a été mesurée avec des réglages courts : `lockDuration` 5 s et `stalledInterval` 2 s
  pour BullMQ, `expireInSeconds` 5 et une supervision toutes les 2 s pour pg-boss. Le worker garde
  les défauts de BullMQ, avec lesquels le POC a mesuré une reprise en 60,4 s.
- En mode notification (`useListenNotify`), pg-boss descend à 47 à 59 ms. Un retry différé attend
  alors un passage de secours, toutes les 30 s par défaut.

Kafka et RabbitMQ ont été écartés : ce sont des transporteurs de messages. Ni l'un ni l'autre
n'offre nativement les tâches répétées, la déduplication et les retries différés dont le moteur a
besoin.

Parmi les produits comparables, n8n utilise Bull sur Redis, et Activepieces comme Automatisch
utilisent BullMQ sur Redis.

## Décision

**BullMQ, sur Redis.**

- C'est la file la plus utilisée de l'écosystème Node. C'est aussi la seule à avoir un module
  NestJS officiel, et celle des plateformes d'automatisation écrites en Node.
- C'est l'intégration la plus courte et la plus réactive mesurée. pg-boss en mode notification
  s'en approche (47 à 59 ms), mais ses retries différés attendent alors jusqu'à 30 s.

**Le worker est un process séparé de l'API, issu du même code.**

- `src/main.ts` démarre l'API HTTP. Elle ne traitera jamais de job : elle se contentera d'en mettre
  en file. Aucune route ne le fait encore ; la première branchera `RunsModule` dans `AppModule`.
- `src/worker.ts` démarre `WorkerModule` par `NestFactory.createApplicationContext`, sans serveur
  HTTP. C'est le seul module qui déclare les processors (`*.processor.ts`).
- Un travail long ou bloqué ne ralentit donc jamais les réponses de l'API, et le nombre de workers
  se règle sans toucher à l'API.

**Les workers sont tous identiques : pas de process maître.**

- Les tâches répétées (le polling d'un workflow) sont stockées dans Redis comme des « job
  schedulers » BullMQ, un par workflow actif.
- À chaque échéance, Redis crée un job, et un seul des workers le prend. Lancer un ou plusieurs
  workers ne change pas le code.
- Si un worker tombe, les autres continuent. Aucune élection de leader n'est nécessaire.

## Conséquences

- **Redis devient un service à exploiter.** Il faut le déployer, le protéger par mot de passe et
  activer sa persistance sur disque. Sans persistance, un redémarrage de Redis perd les jobs en
  file. Le Compose démarre Redis depuis la PR #11 ; le conteneur du worker relève de T03.
- **La déduplication repose sur un ordre d'écriture**, faute de transaction commune entre Redis et
  PostgreSQL : vérifier que l'événement est inconnu, ajouter le job sous un identifiant
  déterministe, puis inscrire l'événement dans `ProcessedEvent`. Un arrêt entre l'ajout et
  l'inscription est rattrapé au rejeu, car BullMQ ignore l'ajout d'un identifiant de job déjà présent.
- **Cette protection dure tant que le job est conservé.** Les jobs terminés restent 7 jours dans
  Redis (`RUN_JOB_RETENTION`). Au-delà, seule la contrainte d'unicité de `ProcessedEvent`
  protège.
- **Une exécution a un identifiant fixé à la mise en file.** Le job porte l'identifiant du
  `WorkflowRun`, et le worker crée ou reprend la ligne sous cet identifiant. Un job repris après
  la mort d'un worker ne crée donc pas une seconde exécution.
- **Porte de sortie** : BullMQ sait stocker ses jobs dans PostgreSQL sans changer le code des
  workers, ce que le POC a prouvé. pg-boss reste l'alternative si l'envoi du job doit devenir
  transactionnel avec la base.

## Lancer en local

```bash
docker compose up -d redis
bun run --cwd apps/api dev          # API
bun run --cwd apps/api dev:worker   # worker
```

`REDIS_URL` (voir `apps/api/.env.example`) indique au process le Redis à utiliser.
