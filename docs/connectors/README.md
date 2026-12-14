# Connecteurs de services

Un **connecteur** décrit un service tiers (GitHub, Discord, Google…) côté serveur : ses actions
(ce qui peut déclencher un workflow) et ses réactions (ce qu'un workflow peut faire). Le serveur
trouve tous les connecteurs au démarrage ; les routes `GET /about.json` et `GET /services` les
publient pour les clients web et mobile.

Ce document est la référence du format. Il est versionné avec le code : un changement du contrat
ou des deux réponses le met à jour dans la même pull request.

## Le contrat

Le contrat est dans [`apps/api/src/connectors/registry/models/connector.model.ts`](../../apps/api/src/connectors/registry/models/connector.model.ts).

Un connecteur (`ServiceConnector`) porte sa description dans le champ `definition`, de type
`ServiceDefinition`. C'est de la donnée pure, servie telle quelle aux clients. Le reste du
connecteur (le code qui appelle le service, ses dépendances injectées) n'en fait pas partie et ne
peut donc jamais se retrouver dans une réponse.

Un connecteur qui déclare des réactions les exécute dans sa méthode `react`. Le worker l'appelle
une fois par nœud réaction d'un run, avec un `ReactionCall` :

| Champ de `ReactionCall` | Contenu                                                             |
| ----------------------- | ------------------------------------------------------------------- |
| `reaction`              | L'`id` de la réaction à exécuter                                    |
| `parameters`            | Les paramètres du nœud, références remplacées et types contrôlés    |
| `userId`                | Le propriétaire du workflow, pour retrouver sa connexion au service |

`react` rend les valeurs que la réaction publie, par clé (un objet vide si elle ne publie rien),
et lève une `RunError` quand le service refuse : le run s'arrête alors sur ce nœud et son message
est montré au propriétaire du workflow. Le message de toute autre erreur est remplacé par un texte
générique dans l'historique. Demander une
réaction à un connecteur sans méthode `react` lève `ReactionNotSupportedError`.

| Champ de `ServiceDefinition` | Contenu                                                                                        |
| ---------------------------- | ---------------------------------------------------------------------------------------------- |
| `id`                         | Clé stable du service (`github`). C'est elle que `ServiceConnection.serviceId` stocke en base. |
| `name`                       | Nom affiché (`GitHub`)                                                                         |
| `description`                | Une phrase sur le service                                                                      |
| `actions`                    | Les actions, une `NodeDefinition` chacune                                                      |
| `reactions`                  | Les réactions, une `NodeDefinition` chacune                                                    |

Une action et une réaction se décrivent de la même façon (`NodeDefinition`) :

| Champ         | Contenu                                                         |
| ------------- | --------------------------------------------------------------- |
| `id`          | Clé stable, unique dans le service (`issue_opened`)             |
| `name`        | Nom affiché                                                     |
| `description` | Une phrase sur ce que fait le nœud                              |
| `parameters`  | Le JSON Schema des paramètres que l'utilisateur remplit         |
| `publishes`   | Les clés que le nœud publie pour les nœuds suivants du workflow |

Le contrat porte aussi la méthode `detect`, que le worker appelle toutes les minutes pour chaque
workflow actif dont le déclencheur est une action du service :

```ts
detect(call: ActionCall): Promise<DetectedEvent[]>;
```

| Champ de `ActionCall` | Contenu                                                             |
| --------------------- | ------------------------------------------------------------------- |
| `action`              | L'`id` de l'action                                                  |
| `parameters`          | Les valeurs que l'utilisateur a remplies                            |
| `userId`              | Le propriétaire du workflow, pour retrouver sa connexion au service |

- Chaque événement rendu est `{ externalId, published }` : `externalId` est l'identifiant stable
  de l'élément chez le service, `published` porte une valeur par clé de `publishes`.
- `detect` rend les événements du plus ancien au plus récent : le serveur lance un run par nouvel
  événement, dans l'ordre reçu. Un connecteur trie sur un champ du service (numéro, date,
  identifiant croissant), jamais sur l'ordre dans lequel l'API les liste.
- Le premier poll d'un déclencheur enregistre ce que `detect` rend sans lancer d'exécution : un
  connecteur n'a pas à cacher ce qui existait avant l'activation.
- `externalId` n'a pas à contenir les paramètres : le serveur le range sous la portée du
  déclencheur (service, action, paramètres).
- `detect` peut rendre un élément déjà rendu au poll précédent : le serveur écarte ceux qu'il a
  déjà vus pour ce workflow, d'après `externalId`
  ([ADR 0002](../adr/0002-identite-et-deduplication-des-evenements.md)).
- Un connecteur qui ne déclare aucune action n'écrit pas `detect`. Interroger un connecteur sans
  méthode `detect` lève `ActionNotSupportedError` : le poll échoue et reste visible dans Redis.
- Un connecteur qui déclare des actions doit écrire `detect`. Rien ne le contrôle au démarrage :
  sans elle, un workflow sur ses actions s'enregistre, puis chacun de ses polls échoue.
- Un événement dont l'exécution échoue reste enregistré : il n'est pas relancé au poll suivant.

Un module de connecteur s'importe dans `ConnectorsModule`, que l'API et le worker importent.

### Les paramètres

`parameters` est un JSON Schema (draft 2020-12) valide tel quel, limité à ce sous-ensemble :

- un objet : `type: 'object'`, `properties`, `required`, et toujours `additionalProperties: false` ;
- chaque propriété est l'une de :
  - `{ type: 'string', description, enum? }` ;
  - `{ type: 'integer' | 'number', description, minimum?, maximum? }` ;
  - `{ type: 'boolean', description }`.

Un client peut le passer à n'importe quel validateur JSON Schema ou générateur de formulaire.

Ajouter un type de paramètre à ce sous-ensemble (dans `connector.model.ts`) demande aussi sa
description Swagger dans `apps/api/src/connectors/catalog/validators/catalog.dto.ts` : la
compilation échoue tant que `PARAMETER_DTOS` n'a pas de classe pour ce type.

### Les clés publiées

`publishes` liste ce que le nœud met à disposition de la suite du workflow, par exemple le titre
d'une issue : `{ key: 'title', type: 'string', description: 'Issue title' }`. `type` vaut
`string`, `number` ou `boolean`.

## Le registre

`RegistryService` trouve les connecteurs au démarrage et les range par `id` de service. Il offre :

| Méthode                   | Rôle                                                                                                              |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `get(id)`                 | Le connecteur du service `id`. Lève `UnknownServiceError` si aucun connecteur ne le sert.                         |
| `detect(serviceId, call)` | Les événements que l'action a vus. Lève `ActionNotSupportedError` si le connecteur n'a pas de méthode `detect`.   |
| `react(serviceId, call)`  | Les valeurs que la réaction publie. Lève `ReactionNotSupportedError` si le connecteur n'a pas de méthode `react`. |
| `definitions()`           | Les `ServiceDefinition` de tous les services, triées par `id` : ce que servent les deux routes.                   |

## Les vérifications au démarrage

Le registre refuse de démarrer l'application (`ConnectorDefinitionError`, un message par problème,
séparés par `; `) quand :

| Problème                                                 | Message                                                              |
| -------------------------------------------------------- | -------------------------------------------------------------------- |
| deux connecteurs ont le même `id`                        | `two connectors use the id "github"`                                 |
| une action et une réaction d'un service ont le même `id` | `github declares "issue" twice`                                      |
| un paramètre de `required` n'est pas dans `properties`   | `github.issue_opened requires the undeclared parameter "repository"` |
| une clé est publiée deux fois par le même nœud           | `github.issue_opened publishes "title" twice`                        |

Deux services différents peuvent avoir un nœud de même `id`.

## Ajouter un connecteur

1. Créer le module du service dans `apps/api/src/connectors/<service>/`.
2. Y écrire une classe marquée `@Connector()` qui implémente `ServiceConnector` (sa description
   dans `definition`), et la déclarer
   dans les `providers` du module. `@Connector()` rend la classe injectable ; le compilateur refuse
   une classe qui n'implémente pas `ServiceConnector`.
3. Importer ce module dans `ConnectorsModule` (`apps/api/src/connectors/connectors.module.ts`),
   que `AppModule` et `WorkerModule` importent tous deux.

Rien d'autre à toucher : ni le registre, ni les routes.

```ts
@Connector()
export class GithubConnector implements ServiceConnector {
  readonly definition: ServiceDefinition = {
    id: 'github',
    name: 'GitHub',
    description: 'Code hosting and issues.',
    actions: [
      {
        id: 'issue_opened',
        name: 'Issue opened',
        description: 'An issue was opened in a repository.',
        parameters: {
          type: 'object',
          properties: {
            repository: { type: 'string', description: 'owner/name' },
          },
          required: ['repository'],
          additionalProperties: false,
        },
        publishes: [
          { key: 'title', type: 'string', description: 'Issue title' },
        ],
      },
    ],
    reactions: [],
  };
}
```

(Exemple raccourci : le vrai connecteur est décrit dans [GitHub et Discord](#github-et-discord).)

## GitHub et Discord

Les deux services écrits. Chaque connecteur lit la connexion du propriétaire du workflow avec
`ConnectionsService` : `accessToken` déchiffre le jeton du compte avec `BETTER_AUTH_SECRET`,
`resourceIds` rend les serveurs Discord enregistrés. Une connexion absente ou `NEEDS_RECONNECT`
lève `ServiceNotConnectedError`, que le connecteur transforme en `RunError`.

| Service   | Nœud                  | Type     | Paramètres                     | Publie                                                     |
| --------- | --------------------- | -------- | ------------------------------ | ---------------------------------------------------------- |
| `github`  | `issue_opened`        | action   | `repository`                   | `number`, `title`, `body`, `url`, `author`, `labels`       |
| `github`  | `pull_request_merged` | action   | `repository`                   | `number`, `title`, `body`, `url`, `author`, `base`, `head` |
| `github`  | `comment`             | réaction | `repository`, `issue`, `text`  | `url`                                                      |
| `github`  | `create_issue`        | réaction | `repository`, `title`, `body?` | `number`, `url`                                            |
| `discord` | `message_posted`      | action   | `channel`                      | `message`, `text`, `author`, `url`                         |
| `discord` | `send_message`        | réaction | `channel`, `text`              | `message`, `url`                                           |

- **GitHub** appelle l'API REST avec le jeton OAuth du propriétaire. `issue_opened` lit les 30
  issues et pull requests créées en dernier et garde les issues ; `externalId` est l'`id` GitHub de l'issue.
  `labels` joint les noms par `, `, `body` vaut `''` pour une issue sans texte.
  `pull_request_merged` lit les 30 pull requests fermées mises à jour en dernier et garde celles
  qui ont un `merged_at` ; `externalId` est l'`id` GitHub de la pull request. `create_issue` envoie
  `body: ''` quand le workflow n'en donne pas. Les deux actions rendent leurs événements du plus
  ancien au plus récent, pour que les runs partent dans l'ordre où les choses sont arrivées. Rien
  n'empêche encore un workflow d'écrire ce qu'il surveille : `issue_opened` puis `create_issue` sur
  le même dépôt crée une issue par minute, puisque l'issue est écrite avec le compte du
  propriétaire.
- **Discord** poste avec le bot d'AREA (`DISCORD_BOT_TOKEN`, lu par le worker à chaque appel). Le
  salon doit appartenir à un serveur de `resourceIds` : Discord renvoie le serveur du salon, et un
  salon hors de ces serveurs, ou sans serveur, est refusé. Un message ne notifie personne
  (`allowed_mentions` vide) et ne dépasse pas 2 000 caractères. `message_posted` lit les 50 derniers
  messages du salon, après la même vérification du serveur, et garde, du plus ancien au plus récent,
  ceux de type `0` (normal) ou `19` (réponse) dont l'auteur n'est pas un bot : le bot d'AREA ne
  relance pas le workflow qui poste dans le salon qu'il surveille. `text` n'est rempli que si
  l'intent privilégié Message Content est activé pour le bot dans le portail développeur Discord.
  Un salon qui retire au bot la permission de lire l'historique rend une liste vide, sans erreur :
  le workflow ne se déclenche jamais et le propriétaire ne voit rien.

Les refus deviennent une `RunError`. Dans une réaction, le run échoue et son message est montré au
propriétaire. Dans une action, c'est le poll qui échoue, chaque minute, sans lancer de run : il écrit
dans l'historique un run en échec sur le déclencheur, avec le message, une seule fois tant que le
refus ne change pas et qu'aucun autre run ne vient après.

| Cas                                                  | GitHub                              | Discord               |
| ---------------------------------------------------- | ----------------------------------- | --------------------- |
| Service non branché ou à rebrancher                  | oui                                 | oui                   |
| Paramètre mal formé                                  | dépôt hors de la forme `owner/name` | id de salon invalide  |
| Salon d'un serveur que l'utilisateur n'a pas apporté | —                                   | oui                   |
| Texte de plus de 2 000 caractères                    | —                                   | oui                   |
| `DISCORD_BOT_TOKEN` vide                             | —                                   | oui                   |
| Statut `400`                                         | service indisponible                | un message            |
| Statut `401`, `403`, `404` ou `429`                  | un message par statut               | un message par statut |
| Statut `410` ou `422`                                | un message par statut               | —                     |
| Autre statut d'erreur                                | service indisponible                | service indisponible  |

Les textes sont dans `GITHUB_RUN_ERRORS` et `DISCORD_RUN_ERRORS`, dans le dossier `constants/` de
chaque connecteur. Toute autre erreur (réseau, délai de 10 s dépassé) remonte telle quelle et
s'affiche comme une erreur interne.

## `GET /about.json`

Sans session. Décrit le client, l'heure du serveur et chaque service, avec seulement le nom et la
description de ses actions et réactions. Les services sont triés par `id`.

```json
{
  "client": { "host": "10.101.53.35" },
  "server": {
    "current_time": 1765065600,
    "services": [
      {
        "name": "github",
        "actions": [
          {
            "name": "issue_opened",
            "description": "An issue was opened in a repository."
          }
        ],
        "reactions": []
      }
    ]
  }
}
```

- `client.host` : l'adresse IP que le serveur voit pour le client (`req.ip` d'Express).
- `server.current_time` : l'heure du serveur en secondes Unix.
- `services[].name` et `actions[].name` : les `id` du service et du nœud.

Le controller passe l'IP du client, `definitions()` et l'heure au helper pur `toAboutResponse`,
qui construit ce document.

## `GET /services`

Sans session. Donne la `ServiceDefinition` de chaque service, plus `oauthProvider` : c'est ce qu'un
client lit pour construire le formulaire d'un nœud et proposer ses clés publiées. `oauthProvider` est
le `provider` à passer à `POST /api/auth/link-social` pour connecter le service
([Authentication API](../api/auth.md#plug-in-a-service)), ou `null` quand le service ne demande
aucune connexion. Le controller le lit dans `OAUTH_SERVICES`
([`connections.constants.ts`](../../apps/api/src/connections/constants/connections.constants.ts)) :
un connecteur ne le déclare pas.

```json
{
  "services": [
    {
      "id": "github",
      "name": "GitHub",
      "description": "Code hosting and issues.",
      "oauthProvider": "github",
      "actions": [
        {
          "id": "issue_opened",
          "name": "Issue opened",
          "description": "An issue was opened in a repository.",
          "parameters": {
            "type": "object",
            "properties": {
              "repository": { "type": "string", "description": "owner/name" }
            },
            "required": ["repository"],
            "additionalProperties": false
          },
          "publishes": [
            { "key": "title", "type": "string", "description": "Issue title" }
          ]
        }
      ],
      "reactions": []
    }
  ]
}
```

Les deux réponses ont un fichier Bruno : `apps/api/bruno/about/get-about.bru` et
`apps/api/bruno/services/list-services.bru`.
