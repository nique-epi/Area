# ADR 0002 · Identité et déduplication des événements détectés

- **Statut** : accepté
- **Date** : 2026-12-12
- **Issue** : ARE-61 (T09.3), sous-issue d'ARE-9 (T09, ENG-ASYNC)

## Contexte

Un workflow actif est interrogé toutes les minutes : le worker demande au connecteur de son
déclencheur ce que l'action a vu. Un service tiers renvoie en général ses derniers éléments, pas
seulement les nouveaux : la même issue GitHub revient donc à chaque poll. Le sujet exige qu'une
même occurrence ne soit pas traitée indéfiniment comme un nouvel événement.

L'ADR 0001 a fixé l'ordre d'écriture entre Redis et PostgreSQL. Il restait à décider comment un
événement est identifié, et sous quel identifiant son exécution est mise en file.

## Options étudiées

| Option                                             | Ce qu'elle demande au connecteur  | Limite                                                              |
| -------------------------------------------------- | --------------------------------- | ------------------------------------------------------------------- |
| Curseur par workflow (date ou id du dernier vu)    | un ordre fiable côté service      | un état à stocker par action, un élément antidaté est perdu         |
| Identifiant par événement, comparé à ceux déjà vus | un identifiant stable par élément | une ligne par événement et par workflow                             |
| Empreinte du contenu de l'événement                | rien                              | deux événements identiques se confondent, un contenu modifié rejoue |

L'identifiant par événement est le modèle de Zapier : chaque élément renvoyé porte un `id`, comparé
à ceux déjà vus pour ce Zap (<https://docs.zapier.com/integrations/build/deduplication>).

## Décision

**Chaque événement détecté porte un identifiant externe, donné par le connecteur.**

- La méthode `detect` d'un connecteur rend des événements `{ externalId, published }`.
  `externalId` est l'identifiant de l'élément chez le service (le numéro d'une issue, l'id d'un
  message).
- La déduplication vaut par workflow : deux workflows qui voient le même événement lancent chacun
  leur exécution. C'est la contrainte `UNIQUE (workflowId, externalEventId)` de `ProcessedEvent`.

**L'exécution d'un événement a un identifiant calculé, pas tiré au hasard.**

- C'est un UUID version 5 (RFC 9562) : l'empreinte SHA-1 de l'identifiant externe, dans l'espace de
  noms de l'identifiant du workflow. Le même événement du même workflow donne toujours le même
  identifiant d'exécution.
- Cet identifiant est aussi celui du job BullMQ, comme pour toute exécution (ADR 0001).

**Le poll écrit dans l'ordre fixé par l'ADR 0001**, pour chaque événement rendu :

1. il écarte l'événement s'il est déjà dans `ProcessedEvent` ;
2. il met l'exécution en file sous son identifiant calculé ;
3. il inscrit l'événement dans `ProcessedEvent`.

## Conséquences

- **Un arrêt du worker entre les étapes 2 et 3 ne rejoue rien.** Au poll suivant l'événement est
  encore inconnu de `ProcessedEvent`, mais BullMQ ignore l'ajout d'un job dont l'identifiant existe
  déjà, puis l'étape 3 s'écrit.
- **Un arrêt avant l'étape 2 ne perd rien** : l'événement est revu au poll suivant, tant que le
  service le renvoie encore.
- **Une exécution rejouée ne crée pas de seconde ligne** : le worker crée ou reprend le
  `WorkflowRun` sous l'identifiant du job.
- **Un connecteur doit rendre un identifiant stable.** S'il change entre deux polls, l'événement
  est rejoué ; s'il est partagé par deux éléments, le second est ignoré.
- **`ProcessedEvent` grossit d'une ligne par événement.** Aucune purge n'est écrite. Les lignes
  partent avec leur workflow à sa suppression.
- **Les webhooks (T28) passeront par le même chemin** : même identifiant externe, même table.
