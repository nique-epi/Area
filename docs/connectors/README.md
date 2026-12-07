# Connecteurs de services

Un **connecteur** décrit un service tiers (GitHub, Discord, Google…) côté serveur : ses actions
(ce qui peut déclencher un workflow) et ses réactions (ce qu'un workflow peut faire). Le serveur
trouve tous les connecteurs au démarrage ; les routes `GET /about.json` et `GET /services` les
publient pour les clients web et mobile.

Ce document est la référence du format. Il est versionné avec le code : un changement du contrat
ou des deux réponses le met à jour dans la même pull request.

## Le contrat

Le contrat est dans [`apps/api/src/connectors/registry/models/connector.model.ts`](../../apps/api/src/connectors/registry/models/connector.model.ts).

| Champ de `ServiceConnector` | Contenu                                                                                        |
| --------------------------- | ---------------------------------------------------------------------------------------------- |
| `id`                        | Clé stable du service (`github`). C'est elle que `ServiceConnection.serviceId` stocke en base. |
| `name`                      | Nom affiché (`GitHub`)                                                                         |
| `description`               | Une phrase sur le service                                                                      |
| `actions`                   | Les actions, une `NodeDefinition` chacune                                                      |
| `reactions`                 | Les réactions, une `NodeDefinition` chacune                                                    |

Une action et une réaction se décrivent de la même façon (`NodeDefinition`) :

| Champ         | Contenu                                                         |
| ------------- | --------------------------------------------------------------- |
| `id`          | Clé stable, unique dans le service (`issue_opened`)             |
| `name`        | Nom affiché                                                     |
| `description` | Une phrase sur ce que fait le nœud                              |
| `parameters`  | Le JSON Schema des paramètres que l'utilisateur remplit         |
| `publishes`   | Les clés que le nœud publie pour les nœuds suivants du workflow |

Le contrat ne porte aujourd'hui que la description. Les méthodes qui interrogent un service ou
exécutent une réaction s'y ajouteront avec le polling et le moteur d'exécution.

### Les paramètres

`parameters` est un JSON Schema (draft 2020-12) valide tel quel, limité à ce sous-ensemble :

- un objet : `type: 'object'`, `properties`, `required`, et toujours `additionalProperties: false` ;
- chaque propriété est l'une de :
  - `{ type: 'string', description, enum? }` ;
  - `{ type: 'integer' | 'number', description, minimum?, maximum? }` ;
  - `{ type: 'boolean', description }`.

Un client peut le passer à n'importe quel validateur JSON Schema ou générateur de formulaire.

### Les clés publiées

`publishes` liste ce que le nœud met à disposition de la suite du workflow, par exemple le titre
d'une issue : `{ key: 'title', type: 'string', description: 'Issue title' }`. `type` vaut
`string`, `number` ou `boolean`.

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
2. Y écrire une classe marquée `@Connector()` et `@Injectable()` qui implémente
   `ServiceConnector`, et la déclarer dans les `providers` du module.
3. Importer ce module dans `AppModule` (et dans `WorkerModule` quand le worker en aura besoin).

Rien d'autre à toucher : ni le registre, ni les routes. Exemple complet :
[`apps/api/src/connectors/registry/specs/connector.fixture.ts`](../../apps/api/src/connectors/registry/specs/connector.fixture.ts).

```ts
@Connector()
@Injectable()
export class GithubConnector implements ServiceConnector {
  readonly id = 'github';
  readonly name = 'GitHub';
  readonly description = 'Code hosting and issues.';
  readonly actions: NodeDefinition[] = [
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
      publishes: [{ key: 'title', type: 'string', description: 'Issue title' }],
    },
  ];
  readonly reactions: NodeDefinition[] = [];
}
```

(Exemple d'illustration : aucun connecteur GitHub n'existe encore.)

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
- `services[].name` et `actions[].name` : les `id` du connecteur et du nœud.

## `GET /services`

Sans session. Donne, pour chaque service, la définition complète de ses actions et réactions :
c'est ce qu'un client lit pour construire le formulaire d'un nœud et proposer ses clés publiées.

```json
{
  "services": [
    {
      "id": "github",
      "name": "GitHub",
      "description": "Code hosting and issues.",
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
