# Définition d'un workflow

La **définition** d'un workflow est le JSON stocké dans la colonne `definition` de la table
`workflow`. Elle décrit le trigger, la condition éventuelle et les réactions, et l'ordre dans
lequel ils s'enchaînent. Le serveur la contrôle avant de l'enregistrer : une définition refusée
n'atteint jamais la base.

Ce document est la référence du format et des règles. Il est versionné avec le code : un
changement de la forme, d'une règle ou d'un opérateur le met à jour dans la même pull request.

Le contrôle existe dans le module
[`apps/api/src/workflows/definitions/`](../../apps/api/src/workflows/definitions/). Les routes
`POST /workflows` et `PATCH /workflows/:id` l'appellent avant d'écrire et répondent 400 avec la
liste des problèmes ; dans cette réponse, le chemin de chaque problème commence par `definition.`
(`definition.nodes.2.parameters.text`). Les routes sont décrites dans
[l'API des workflows](../api/workflows.md).

## La forme

Une définition est un objet avec une seule clé, `nodes` : la liste à plat des nœuds. Chaque nœud
nomme le nœud qui le suit ; `null` veut dire que le workflow s'arrête là. L'ordre de la liste n'a
pas de sens.

```json
{
  "nodes": [
    {
      "id": "trigger",
      "type": "trigger",
      "service": "github",
      "action": "issue_opened",
      "parameters": { "repository": "nique-epi/Area" },
      "next": "urgent"
    },
    {
      "id": "urgent",
      "type": "condition",
      "reference": { "node": "trigger", "key": "title" },
      "operator": "contains",
      "value": "urgent",
      "then": "notify",
      "else": null
    },
    {
      "id": "notify",
      "type": "reaction",
      "service": "discord",
      "reaction": "send_message",
      "parameters": {
        "channel": "alerts",
        "text": "Issue {{ trigger.title }}"
      },
      "next": "comment"
    },
    {
      "id": "comment",
      "type": "reaction",
      "service": "github",
      "reaction": "comment",
      "parameters": {
        "repository": "nique-epi/Area",
        "issue": "{{ trigger.number }}",
        "text": "Sent to Discord: {{ notify.url }}"
      },
      "next": null
    }
  ]
}
```

Les actions, réactions et paramètres de cet exemple sont ceux des connecteurs GitHub et Discord,
que le catalogue `GET /services` liste. Seule la valeur `alerts` tient la place de l'identifiant
d'un salon Discord.

### Les nœuds

Les trois types partagent `id` et `type`. Une clé qui n'est pas dans ces tableaux est refusée.

| Champ  | Contenu                                                                                             |
| ------ | --------------------------------------------------------------------------------------------------- |
| `id`   | Nom du nœud dans ce workflow : une lettre, puis des lettres, chiffres ou `_`, 64 caractères au plus |
| `type` | `trigger`, `reaction` ou `condition`                                                                |

Un **trigger** et une **réaction** :

| Champ                  | Contenu                                                                  |
| ---------------------- | ------------------------------------------------------------------------ |
| `service`              | L'`id` du service dans le catalogue                                      |
| `action` ou `reaction` | L'`id` de l'action (trigger) ou de la réaction dans ce service           |
| `parameters`           | Un objet nom → valeur ; une valeur est un texte, un nombre ou un booléen |
| `next`                 | L'`id` du nœud suivant, ou `null`                                        |

Une **condition** :

| Champ       | Contenu                                                                        |
| ----------- | ------------------------------------------------------------------------------ |
| `reference` | La clé comparée : `{ "node": <id d'un nœud précédent>, "key": <clé publiée> }` |
| `operator`  | Un des opérateurs du tableau plus bas                                          |
| `value`     | La valeur à laquelle la clé est comparée                                       |
| `then`      | L'`id` du nœud suivant quand la comparaison est vraie, ou `null`               |
| `else`      | L'`id` du nœud suivant quand elle est fausse, ou `null`                        |

### Ce que publie chaque nœud

Un nœud publie des valeurs pour les nœuds qui le suivent sur le chemin du run. Chaque valeur est un
texte, un nombre ou un booléen, rangée sous une clé.

| Type        | Publie                                            | D'où viennent les valeurs                                                   |
| ----------- | ------------------------------------------------- | --------------------------------------------------------------------------- |
| `trigger`   | les clés que son action déclare dans `publishes`  | l'événement que le connecteur a détecté, mis dans le job du run par le poll |
| `reaction`  | les clés que sa réaction déclare dans `publishes` | ce que le connecteur rend une fois la réaction faite                        |
| `condition` | rien                                              | une référence vers une condition est refusée à l'enregistrement             |

Les clés de chaque action et réaction sont dans le catalogue `GET /services`. Par exemple, l'action
GitHub `issue_opened` publie `number`, `title`, `body`, `url`, `author` et `labels`, et la réaction
Discord `send_message` publie `message` et `url`.

### Les références

Un paramètre dont la valeur est écrite en texte peut reprendre une valeur publiée par un nœud précédent :
`{{ nœud.clé }}`, où `nœud` est l'`id` du nœud et `clé` une des clés que son action ou sa réaction
déclare dans `publishes` (voir [Connecteurs de services](../connectors/README.md)). Les espaces
autour sont libres, sauts de ligne compris. Un `{{ … }}` qui ne contient pas exactement
`nœud.clé` est refusé : rien de ce que l'utilisateur écrit n'est jamais évalué comme du code. Un
`{{` sans `}}` plus loin dans la valeur n'est pas une référence : il reste du texte. Une clé publiée ne peut être reprise
que si elle est faite de lettres, de chiffres et de `_`.

## Les règles contrôlées à l'enregistrement

Chaque règle refusée donne un problème `{ path, message }`. `path` désigne l'endroit dans le
JSON (`nodes.2.parameters.text`). Tous les problèmes sont renvoyés ensemble.

| Règle                                                                | Exemple de message                                            |
| -------------------------------------------------------------------- | ------------------------------------------------------------- |
| exactement un trigger                                                | `a workflow has exactly one trigger, found 2`                 |
| au moins une réaction                                                | `a workflow has at least one reaction`                        |
| au plus une condition                                                | `a workflow has at most one condition, found 2`               |
| un `id` par nœud                                                     | `the id "notify" is already used`                             |
| un successeur est un nœud du workflow                                | `"ghost" is not a node of this workflow`                      |
| aucun nœud ne mène au trigger                                        | `no node leads back to the trigger`                           |
| un seul nœud mène à un nœud donné : pas de jonction, pas de boucle   | `2 nodes lead to "comment": branches do not merge`            |
| tout nœud est atteignable depuis le trigger                          | `"alone" is not reachable from the trigger`                   |
| une condition a au moins une branche non vide                        | `a condition needs at least one branch with a reaction`       |
| le service, puis l'action ou la réaction, existent dans le catalogue | `no service "forge" in the catalogue`                         |
| un paramètre porte un nom que le nœud déclare                        | `"comment" has no parameter "colour"`                         |
| chaque paramètre requis est présent                                  | `"comment" requires the parameter "text"`                     |
| une référence vise un nœud précédent                                 | `"comment" is not an earlier node`                            |
| une référence vise une clé que ce nœud publie                        | `"trigger" does not publish "assignee"`                       |
| une référence ne vise pas la condition, qui ne publie rien           | `"urgent" is a condition and publishes no value`              |
| l'opérateur d'une condition s'applique au type de la clé             | `"greater_than" does not apply to "title", which is a string` |
| la valeur d'une condition a le type de la clé                        | `"title" is a string, the value must be one too`              |

Un **nœud précédent** est un nœud situé sur le chemin entre le trigger et le nœud qui référence.
Une réaction d'une branche ne voit donc pas les nœuds de l'autre branche, et le trigger ne peut
rien référencer.

Une définition contient 50 nœuds au plus, donc jusqu'à 49 réactions. Un paramètre de texte, ou la
valeur de texte d'une condition, fait 4 000 caractères au plus. Au-delà, la définition est refusée
avant tout autre contrôle.

## Les opérateurs d'une condition

| Opérateur                                                                  | S'applique à           |
| -------------------------------------------------------------------------- | ---------------------- |
| `equals`, `not_equals`                                                     | texte, nombre, booléen |
| `contains`, `starts_with`, `ends_with`                                     | texte                  |
| `greater_than`, `greater_than_or_equal`, `less_than`, `less_than_or_equal` | nombre                 |

`conditionHolds` dit si une comparaison est vraie ; `successorAfter` donne l'`id` du nœud par
lequel le run continue, ou `null` quand la branche choisie est vide. L'exécuteur du worker les
appelle à chaque condition.

## La substitution à l'exécution

Avant d'appeler une réaction, le moteur remplace chaque référence `{{ nœud.clé }}` de ses
paramètres par la valeur que ce nœud a publiée pendant le run. `resolvedParameters` fait ce
remplacement : il reçoit les paramètres d'un nœud et ce que les nœuds du run ont publié, rangé
par `id` de nœud puis par clé, et rend les paramètres prêts à envoyer. L'exécuteur du worker
l'appelle avant chaque réaction.

```ts
resolvedParameters(
  { channel: 'alerts', text: 'Issue {{ trigger.title }}' },
  { trigger: { title: 'Database down', number: 42 } },
);
// { channel: 'alerts', text: 'Issue Database down' }
```

| Cas                                                          | Résultat                                                                         |
| ------------------------------------------------------------ | -------------------------------------------------------------------------------- |
| Une référence dans un texte : `Issue #{{ trigger.number }}`  | La valeur est écrite dans le texte : `Issue #42`                                 |
| Une référence seule : `{{ trigger.number }}`                 | La valeur publiée, avec son type : le nombre `42`, pas le texte `"42"`           |
| Un paramètre sans référence (texte, nombre, booléen)         | Inchangé                                                                         |
| Une valeur publiée qui ressemble à du code ou à un `{{ … }}` | Copiée telle quelle, en une seule passe : elle n'est ni évaluée ni relue         |
| Une valeur absente                                           | `MissingValueError` : aucun paramètre n'est rendu, la réaction n'est pas appelée |

Une valeur est **absente** quand le nœud visé n'a rien publié sous cette clé pendant ce run, ou
qu'il a publié `null`. Un texte vide, `0` et `false` sont des valeurs présentes.

## Les choix du groupe

Le sujet laisse ces points à l'équipe. Ils sont décidés ainsi :

| Question                             | Décision                                                                                                                                                                                                                                                                         |
| ------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Forme du JSON                        | Une liste à plat où chaque nœud nomme son successeur, plutôt qu'un arbre imbriqué                                                                                                                                                                                                |
| Branche vide                         | Valide : le run s'arrête. Deux branches vides sont refusées, car la condition ne servirait à rien                                                                                                                                                                                |
| Casse du texte                       | Les cinq opérateurs de texte ignorent la casse : « URGENT » contient « urgent »                                                                                                                                                                                                  |
| Type des valeurs de paramètres       | Non contrôlé à l'enregistrement : un `{{ … }}` peut alimenter un paramètre numérique. Seuls les noms le sont                                                                                                                                                                     |
| Valeur du mauvais type à l'exécution | La comparaison lève `ConditionTypeError` : le run échoue au lieu de prendre une branche au hasard                                                                                                                                                                                |
| Statut d'une définition refusée      | 400, comme toute entrée invalide de l'API                                                                                                                                                                                                                                        |
| Valeur absente à l'exécution         | La substitution lève `MissingValueError` : le run échoue au lieu d'envoyer un texte troué au service                                                                                                                                                                             |
| Type d'une valeur substituée         | Une référence seule garde le type publié ; mêlée à du texte, la valeur devient du texte                                                                                                                                                                                          |
| Réaction qui échoue                  | Le run s'arrête sur ce nœud : il est enregistré `FAILED` avec l'`id` du nœud et un message, les réactions suivantes ne sont pas appelées, celles déjà faites ne sont pas annulées                                                                                                |
| Type d'un paramètre à l'exécution    | Contrôlé juste avant la réaction, contre le type que le catalogue déclare : un texte dans un paramètre numérique, ou un nombre publié mis seul dans un paramètre texte, fait échouer le run sur ce nœud. Les bornes et les listes de valeurs du catalogue ne sont pas contrôlées |
| Nouvel essai d'un run échoué         | Aucun pour l'instant                                                                                                                                                                                                                                                             |

## L'exécution

Le worker exécute un run avec `runNodes` (`apps/api/src/workflows/runs/services/helpers/execution.helper.ts`).
Il reçoit la définition, ce que le trigger a publié et la fonction qui appelle une réaction. Il part
du trigger et suit `next`, ou la branche que la condition choisit, jusqu'à un nœud sans successeur.
Ce qu'une réaction publie est rangé sous l'`id` de son nœud et devient lisible par les nœuds suivants.

Toute erreur levée sur un nœud est rendue dans une `NodeFailedError` qui porte l'`id` du nœud ;
`failureOf` en tire ce que le run enregistre (`failedNodeId` et `error`).

Le message enregistré suit la règle de l'historique des runs : seule une erreur destinée au
propriétaire du workflow garde son texte. Ce sont `RunError`, qu'un connecteur lève quand le service
refuse, et les erreurs du moteur (`MissingValueError`, `ConditionTypeError`, `ParameterTypeError`,
une définition invalide, un service ou une réaction inconnus). Toute autre erreur est enregistrée
comme « the run stopped on an internal error », et le worker en écrit le détail dans ses logs.

Le poll écrit aussi un run `FAILED`, sans rien exécuter, quand le service refuse de dire ce que le
trigger a vu : `failedNodeId` est l'`id` du trigger, et le message suit la même règle. Une erreur
qui n'est pas destinée au propriétaire n'écrit rien, et le poll échoue comme avant.

Un run se termine une seule fois : un job relivré pour un run déjà terminé n'exécute rien. Un job
relivré après la mort d'un worker en plein run repart du trigger, donc une réaction déjà faite est
refaite.

## Où intervenir

| Vous voulez…                                | Regardez                                                                          |
| ------------------------------------------- | --------------------------------------------------------------------------------- |
| Changer la forme du JSON                    | `validators/workflow-definition.schema.ts`                                        |
| Ajouter ou changer une règle du graphe      | `services/helpers/definition.helper.ts`                                           |
| Ajouter un opérateur                        | `constants/definitions.constants.ts`, puis `services/helpers/condition.helper.ts` |
| Changer la syntaxe d'une référence          | `constants/definitions.constants.ts`, `services/helpers/reference.helper.ts`      |
| Changer ce qui remplace une référence       | `services/helpers/substitution.helper.ts`                                         |
| Changer le parcours des nœuds d'un run      | `apps/api/src/workflows/runs/services/helpers/execution.helper.ts`                |
| Changer la réponse d'une définition refusée | `services/definitions.service.ts`                                                 |

Les chemins sont relatifs à `apps/api/src/workflows/definitions/`.
