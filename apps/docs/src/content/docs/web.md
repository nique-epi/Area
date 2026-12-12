---

title: Web client
description: What the web client does, how the workflow editor turns a saved definition into a form and back, and where to change each part.
---

The web client (`apps/web`) is the part of AREA a user opens in a browser: pages in English and French, built as a static export. It talks to the application server over HTTP and holds no business rule; the server checks everything it sends. The picture of the whole project is in the [Overview](/Area/overview/).

This page tells you where to look when you need to change something. It describes what exists today and says plainly what does not exist yet.

| Part                                       | State                                                                 |
| ------------------------------------------ | --------------------------------------------------------------------- |
| Sign-up, email confirmation and sign-in    | Available                                                             |
| List of the workflows, turned on and off   | Available                                                             |
| Workflow editor                            | Available                                                             |
| Connection of the services of a user       | Not yet written                                                       |
| Insertion of a published value from a list | Not yet written; a user types `{{ trigger.title }}` in a text by hand |
| History of the runs                        | Not yet written                                                       |

## The workflow editor

The editor creates a workflow, or opens a saved one, as a list of steps: the Action that starts it, its REActions, and at most one condition with two columns, "If so" and "Otherwise". A list of native form controls works with the keyboard and a screen reader, which a free canvas makes hard.

The fields of a step come from the catalogue the server serves, so a new service appears in the editor without a change in the web client. A parameter limited to a list of values is a select, a number keeps its bounds, and a text grows with what is typed. With no service in the catalogue, the editor says so and nothing can be saved.

A static export cannot hold a route for each workflow, since their identifiers are unknown when it is built. The editor of a saved workflow is therefore one page that reads the identifier in its query: `/workflows/edit?id=<id>`.

## From a definition to a form, and back

The server stores a workflow as a flat list of nodes, each naming the next one. The editor works on a draft instead: the Action, the condition, and three ordered lists of REActions, the ones before the condition and the ones of each branch. Opening a workflow builds the draft; saving it writes the nodes again.

- A workflow opened and saved without a change keeps every value as it was saved, references included. One exception: a parameter the catalogue no longer declares is left out, since the server would refuse it.
- A step keeps its identifier when it moves, and the identifier of a removed step is not given again while the page is open, so a reference never changes its target.
- An optional parameter emptied by the user is not sent.
- A definition the editor cannot place entirely, for example one without an Action, is not opened: the editor says so and shows no form, so it never overwrites what it did not understand.

The draft lives in the page only: leaving the page, or switching its language, loses what was not saved.

## Moving a REAction

A REAction moves with the mouse or a finger, by its handle, or with its two buttons. The buttons are the path of the keyboard, of a screen reader, and of anyone who cannot drag. At the end of a list, a REAction moves on to the next one, past the condition. The focus stays on the button, and the new place is announced.

The drag and drop library is dnd-kit. Its own keyboard mode and announcements are turned off: they use the arrow keys, which a screen reader needs, and speak English only.

## A refused workflow

The browser asks for the required fields; every other rule belongs to the server. A refusal carries the place of each problem in the definition that was sent, so the editor shows it under the field or in the step it is about. A problem it cannot place is shown under the form rather than lost. The reason itself is written by the server, in English.

## Where to intervene

| You want to…                               | Look at                                                             |
| ------------------------------------------ | ------------------------------------------------------------------- |
| Add a page                                 | `src/app/[locale]/`, and its path in `src/lib/routes.ts`            |
| Add or change a text                       | `src/messages/en.json` and `fr.json`, which must hold the same keys |
| Change the header of the signed-in pages   | `src/features/auth/components/signed-in-shell.tsx`                  |
| Call the API for a signed-in user          | `src/features/auth/lib/use-signed-in-call.ts`                       |
| Show a new kind of parameter               | `src/features/editor/components/parameter-field.tsx`                |
| Follow a change of the workflow definition | `src/features/editor/lib/draft.ts`                                  |
| Offer a new operator of a condition        | `src/features/editor/lib/draft.ts`, then its name in the messages   |
| Change where a refusal is shown            | `src/features/editor/lib/problems.ts`                               |
| Change the list of the workflows           | `src/features/workflows/`                                           |
| Test a page against an HTTP server         | `src/test/`                                                         |
