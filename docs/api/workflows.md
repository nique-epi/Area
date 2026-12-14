# Workflows API

The routes under `/workflows` let a signed-in user manage their own workflows. Every route needs a
session (the Better Auth session cookie); without one it answers `401`. The format of a definition
is in [Workflow definition](../workflows/README.md).

## Routes

| Route                     | Body                               | Success                                         | Errors        |
| ------------------------- | ---------------------------------- | ----------------------------------------------- | ------------- |
| `POST /workflows`         | `{ name, definition, enabled? }`   | `201`, the workflow, `Location: /workflows/:id` | 400, 401      |
| `GET /workflows`          | —                                  | `200`, `{ workflows }`, newest first            | 401           |
| `GET /workflows/:id`      | —                                  | `200`, the workflow                             | 400, 401, 404 |
| `GET /workflows/:id/runs` | query `limit?`, `cursor?`          | `200`, `{ runs, nextCursor }`, newest first     | 400, 401, 404 |
| `PATCH /workflows/:id`    | `{ name?, definition?, enabled? }` | `200`, the workflow                             | 400, 401, 404 |
| `DELETE /workflows/:id`   | —                                  | `204`, the workflow and its runs are deleted    | 400, 401, 404 |

A workflow answers `{ id, name, definition, enabled, createdAt, updatedAt }`. `name` is 1 to 100
characters once trimmed. `enabled` defaults to `true` at creation. A `PATCH` changes only the fields
it sends; a body key that is not listed is refused. `updatedAt` is the last change of the name or of
the definition: turning a workflow on or off leaves it as it is. The list answers
`{ workflows: [...] }`, an object like `GET /services`, so a field can be added beside the list
later. Two workflows created at the same instant come out by descending id, so the order never
changes between two calls. A definition holds 50 nodes at most, and a text parameter or a
condition's text value 4000 characters at most.

## Run history

`GET /workflows/:id/runs` lists the runs of one of the user's workflows, newest first. A run answers
`{ id, status, startedAt, endedAt, error, failedNodeId }`:

- `status` is `RUNNING` while the worker executes it, then `SUCCEEDED` or `FAILED`. A run is written
  when the worker starts it, so a run still waiting in the queue is not listed yet and `PENDING` is
  never answered today.
- The poll also writes a run, born `FAILED`, when the service refuses to say what the trigger saw
  (service not plugged in, unknown repository, missing right, too many requests). It executes
  nothing: its `startedAt` and `endedAt` are the instant of that poll, `failedNodeId` is the id of
  the trigger node and `error` is the refusal. The poll writes none while the newest run already
  records the same refusal on the same node, so a refused trigger adds one line, not one per minute.
- `endedAt` is `null` while the run is `RUNNING`.
- `error` is the reason of a `FAILED` run, and `null` otherwise. Only a failure the executor or the
  poll reports as a `RunError`, or one of its own errors about the workflow (a missing value, a wrong
  type, an invalid definition, an unknown service or reaction), keeps its own text, cut to 1000 characters and without null characters.
  Any other error is stored as `the run stopped on an internal error`, since its message may hold a
  file path or a piece of code; the worker logs the full error.
- `failedNodeId` is the id of the node of the definition the run stopped on, and `null` otherwise:
  for a run that did not fail, and for one that failed before its first node, such as a run whose
  stored definition is no longer valid.
- A run ends once: its first outcome stays, and a job delivered again for a run that already ended
  does not execute it a second time.

The list comes in pages. `limit` is 1 to 100, 20 when absent. `nextCursor` is `null` on the last
page; otherwise, send it back as `cursor` to read the next, older runs. Treat a cursor as opaque.
The server checks its format only: a malformed cursor, or one dated before 1970, answers `400`
with `problems: [{ "path": "cursor", … }]`. A query key other than `limit` and `cursor` answers
`400` too, so a misspelled key never falls back to the first page. Runs started at the same
millisecond come out by descending id, so a page never repeats or skips one.

Known gaps:

- If the worker process dies while a run executes, BullMQ gives the job back to a worker once,
  then fails it without running our code, and the run stays `RUNNING`.
- If the database refuses to record a failure, the run stays `RUNNING` too. The worker gets both
  errors, the failure and the refused write.

## Errors

- **`404`**: no workflow with this id belongs to the signed-in user. Another user's workflow gets
  the same answer as an unknown id, so its existence is never confirmed.
- **`400` on `:id`**: the id is not a UUID (`{ "message": "Validation failed (uuid is expected)" }`).
- **`400` on a body**: every problem at once, each with its place in the body.

```json
{
  "statusCode": 400,
  "error": "Bad Request",
  "message": "the workflow definition is invalid",
  "problems": [
    {
      "path": "definition.nodes.1.parameters.text",
      "message": "\"trigger\" does not publish \"author\""
    }
  ]
}
```

`message` is `the request is invalid` when the body breaks its shape (a missing name, an unknown
key, a node of the wrong form) and `the workflow definition is invalid` when the definition breaks
a rule of its graph or of the catalogue. Both carry `problems`.

## Turning a workflow on and off

`PATCH /workflows/:id` with `{ "enabled": false }` turns it off, `true` turns it on. An enabled
workflow has one BullMQ job scheduler on the `workflow-polls` queue, whose id is the workflow id
and which adds a poll job every 60 seconds (**provisional**: the polling job will set the interval
per service). The worker consumes this queue: each job polls the trigger of its workflow.

An `enabled` that changes the state also starts the watch of the trigger over: the first poll that follows records
what the service already shows and starts no run, so a workflow never fires for what happened
before it was turned on or while it was off. That first poll does not move `updatedAt`.

Each `enabled` sent schedules or removes the scheduler, even when the workflow is already in that
state, so sending the same request again repairs a scheduler a failure left behind. The calls are ordered so that a failure never
leaves an enabled workflow without its scheduler:

| Step that fails                           | Answer | What is left                               | What the client does                                       |
| ----------------------------------------- | ------ | ------------------------------------------ | ---------------------------------------------------------- |
| scheduling at creation                    | 500    | nothing: the row just written is deleted   | sends the same `POST` again                                |
| scheduling before turning on              | 500    | the workflow, still off                    | sends the same `PATCH` again                               |
| the write after scheduling                | 500    | a scheduler for a workflow that is off     | sends the same `PATCH` again                               |
| removing the scheduler after off / delete | 500    | a scheduler for an off or deleted workflow | sends the same `PATCH` again; a `DELETE` retry answers 404 |

The polling job reads its workflow first. When the workflow is gone it removes its own scheduler, so a
failed `DELETE` cleans up within a minute. When the workflow is off it does nothing and keeps the
scheduler: removing it could cross a `PATCH` that turns the workflow on at the same instant. The
next `PATCH` or `DELETE` removes it.

## Known gap

Only GitHub and Discord are in the catalogue, so a `POST` naming another service answers `400`
(`no service "gmail" in the catalogue`). The end-to-end tests use test connectors as well. The Bruno requests are in `apps/api/bruno/workflows/`.
