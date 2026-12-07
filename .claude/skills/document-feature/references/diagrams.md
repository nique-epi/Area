# Diagrams of the AREA documentation

How to draw a diagram for the site in `apps/docs`: which kind, which colors, how to make it move, and what to check. The rendered examples are on the page `apps/docs/src/content/docs/writing-documentation.mdx`.

## Contents

1. Is a diagram needed
2. Choose the kind
3. The palette
4. Mermaid: the blocks to copy
5. `Pipeline`: a path, step by step
6. `BarChart`: measured numbers
7. Movement
8. Text alternative
9. Checks before it ships
10. Sources

## 1. Is a diagram needed

Write the question the picture answers, in one sentence: "which part talks to which", "what happens between queuing a run and its end". That sentence goes just above the diagram.

- No question, or a question the text already answers in two lines: no diagram.
- Parallel facts (a thing, its state): a table.
- Questions asked in order ("is it X? then…"): a table (question, answer if yes), never a decision tree with sentences in diamonds.
- A list of steps one person follows: a numbered list.

## 2. Choose the kind

| The question is about… | Draw | With |
|---|---|---|
| What is linked to what: parts, processes, containers | a flowchart, left to right | Mermaid `flowchart LR` |
| An exchange that comes back: a request and its answer, a job and its result | a sequence diagram, five participants at most | Mermaid `sequenceDiagram` |
| What happens, in which order, along one path | a pipeline | the `Pipeline` component |
| The states of one thing and what moves it between them | a state diagram | Mermaid `stateDiagram-v2` |
| Tables and their links | an entity diagram, the tables of one module only | Mermaid `erDiagram` |
| Numbers that were measured | a bar chart | the `BarChart` component |

One level of zoom per diagram, after the C4 model: the whole system and its neighbors, or the processes and stores inside it, or the modules inside one process. A diagram that mixes a container with a class of one module is two diagrams.

Rules that hold for every kind:

- Seven boxes at most. A box holds a name of one to four words and, on a second line, its technology ("Web client", then "Next.js"), never a file path. No list, no sentence inside a box.
- Every arrow goes the same way. A flow that comes back is a sequence diagram, never a flowchart with an arrow going back up.
- Every arrow carries a label that says what crosses it: "HTTP", "SQL", "jobs", "copies the APK". Never "uses".
- No crossing arrows. If two arrows cross, remove a box from the picture and say in the text what was left out, or split the diagram.
- A part that is not written yet is drawn with the `planned` role and the word "planned". It is redrawn filled in the change that makes it exist.
- The detail goes in a table under the diagram, one row per box or per arrow: what happens, told with the roles of the page. Where to change it goes in the closing "Where to intervene" table.

## 3. The palette

A color means one role, the same on every page.

| Role | Mermaid class, component `tone` | Color | Used for |
|---|---|---|---|
| Client | `client` | `#1d4ed8` | the web client, the mobile client, their containers |
| Server | `server` | `#6d28d9` | the API process, a module of the server |
| Worker | `worker` | `#be185d` | the worker process, a job |
| Store | `store` | `#0f766e` | PostgreSQL, Redis, a volume; a cylinder in Mermaid |
| Third party | `external` | `#b45309` | a service AREA calls, a browser, anything outside the project |
| Planned | `planned` | dashed `#64748b`, no fill | a part that is not written yet |

- The same values are the variables `--area-client` to `--area-planned` in `apps/docs/src/styles/theme.css`. A new role is added there, in this table and on `writing-documentation.mdx`, in the same change.
- The text on a filled box is white: its contrast on each color is between 5.0 and 7.1 to 1, above the 4.5 to 1 of WCAG. Recompute it before changing a color.
- The fills are dark enough to read on the light and on the dark theme, so a diagram needs no second version.
- Color is never the only cue: a store is also a cylinder, a planned part is also dashed and labeled, a role is also in the name of the box.
- No color outside the palette, no gradient, no shadow, no emoji in a box.

## 4. Mermaid: the blocks to copy

A Mermaid diagram is a fenced code block with the language `mermaid`. The site renders it in the browser, in the theme the reader chose.

### Flowchart

````md
```mermaid
flowchart LR
  accTitle: The three parts of AREA
  accDescr: The web client and the mobile client send HTTP requests to the application server. The server reads and writes PostgreSQL.
  Web["Web client<br/>Next.js"]:::client -- "HTTP" --> Server["Application server<br/>NestJS"]:::server
  Mobile["Mobile client<br/>Expo"]:::client -- "HTTP" --> Server
  Server -- "SQL" --> Postgres[("PostgreSQL")]:::store
  Server -. "planned" .-> Services["Third-party<br/>services"]:::planned
  classDef client fill:#1d4ed8,stroke:#1d4ed8,color:#ffffff
  classDef server fill:#6d28d9,stroke:#6d28d9,color:#ffffff
  classDef worker fill:#be185d,stroke:#be185d,color:#ffffff
  classDef store fill:#0f766e,stroke:#0f766e,color:#ffffff
  classDef external fill:#b45309,stroke:#b45309,color:#ffffff
  classDef planned fill:transparent,stroke:#64748b,stroke-width:2px,stroke-dasharray:6 4
```
````

- `Name["Label"]:::role` gives a box its role. Keep only the `classDef` lines of the roles the diagram uses, copied as they are: Mermaid reads hexadecimal colors only.
- `[("Label")]` draws a cylinder, for a store.
- `-- "label" -->` is an arrow; `-. "label" .->` is a dotted arrow, for a planned link.
- `<br/>` starts the second line of a box.

### Sequence diagram

````md
```mermaid
sequenceDiagram
  accTitle: The life of a workflow run
  accDescr: A caller asks the runs service to enqueue a run. The runs service adds a job to the Redis queue and returns the run identifier at once. Later the worker takes the job and executes it.
  participant C as Caller
  participant S as Runs service
  participant Q as Redis queue
  C->>S: enqueue(workflowId)
  S->>Q: add job
  S-->>C: run id
  Note over Q: later, in the worker process
```
````

- `->>` is a call, `-->>` its answer.
- A `Note over` marks a moment ("later", "once per minute"); one or two per diagram.
- Roles do not color a sequence diagram: the names of the participants carry them.

## 5. `Pipeline`: a path, step by step

`apps/docs/src/components/Pipeline.astro`. A row of colored steps joined by arrows; a pulse travels them once when the figure scrolls into view, and again on "Replay". On a phone the steps stack.

```mdx
import Pipeline from '../../components/Pipeline.astro';

<Pipeline
  label="The path of an AREA: an Action of a service is noticed by a hook, which queues a run; a worker takes the run and executes the REAction."
  steps={[
    { title: 'Action', detail: 'an event of a service', tone: 'external', planned: true },
    { title: 'Queue', detail: 'a run waits in Redis', tone: 'store' },
    { title: 'Worker', detail: 'takes the run', tone: 'worker' },
  ]}
/>
```

| Prop | Holds |
|---|---|
| `label` | the whole path in one or two sentences; a screen reader reads it in place of the picture |
| `steps[].title` | one or two words |
| `steps[].detail` | optional, two to four words |
| `steps[].tone` | a role of the palette |
| `steps[].planned` | `true` draws the step dashed with a "planned" badge |

Six steps at most. A path that branches is a flowchart.

## 6. `BarChart`: measured numbers

`apps/docs/src/components/BarChart.astro`. Horizontal bars that grow once when the figure scrolls into view; every value is printed beside its bar.

```mdx
import BarChart from '../../components/BarChart.astro';

<BarChart
  label="Delay between queuing a run and its end, lower is better"
  unit="ms"
  bars={[
    { name: 'BullMQ on Redis', value: 22, tone: 'server' },
    { name: 'pg-boss on PostgreSQL', value: 505, note: 'approx.' },
  ]}
  source="Measured in the proof of concept recorded in ADR 0001."
/>
```

- Only numbers that were measured, each traceable to `source`: an ADR, a test, a command and its date. An estimate is not charted; it is written as an estimate in the text.
- `label` says what is measured and which way is better. `unit` is printed after every value.
- One color for the option retained (its role, in `tone`); the others take no `tone` and are drawn in neutral gray, so the eye lands on the choice. `planned` is never used for an option that was written and set aside.
- Six bars at most, all in the same unit, the scale starting at zero (the component does it).
- `note` qualifies a value in a word or two ("approx."); a longer condition goes in `source`.

A chart of another shape (a line over time, parts of a whole) needs a new component: write it beside these two, with the same props for the label and the source, and add it to `writing-documentation.mdx`.

## 7. Movement

Movement shows where to look: the one path the diagram is about. A diagram where everything moves shows nothing.

- In Mermaid, name the arrow and animate it:

  ```
  Mobile e1@-- "copies the APK" --> Volume
  e1@{ animation: slow }
  ```

  Animate the arrows of one path only, never a planned arrow. `animation` takes `slow` or `fast`.
- The site plays the animated arrows for a few seconds when the diagram scrolls into view, and again while the pointer is over it (`apps/docs/public/diagram-motion.js`, `theme.css`). `Pipeline` and `BarChart` play once. Nothing loops forever: content that moves for more than five seconds beside text must be pausable (WCAG 2.2.2).
- Everything stops under `prefers-reduced-motion: reduce`. A new component follows the same pattern: its animation sits inside `@media (prefers-reduced-motion: no-preference)`.
- The picture must say everything while still: movement adds emphasis, never information.

## 8. Text alternative

- Mermaid: `accTitle:` (one line, the title) and `accDescr:` (one line, what the diagram shows, arrow by arrow) come right after the diagram type.
- `Pipeline` and `BarChart`: the `label` prop.
- Write the alternative as the answer to the diagram's question: a reader who cannot see the picture learns the same thing.

## 9. Checks before it ships

Open the page in the browser (`bunx turbo run dev --filter=@area/docs`) and check each diagram:

1. The sentence above it asks the question it answers.
2. Seven boxes at most, short labels, readable at 100 % without zooming. Text too small means too many boxes or labels too long: cut, or split.
3. Every arrow goes the same way, carries a label, and crosses no other.
4. Every color is a role of the palette, and the planned parts are dashed and labeled.
5. It reads in the light theme and in the dark theme.
6. At the width of a phone it stacks or scrolls; it never overflows the page.
7. It has its text alternative.
8. Each box and each arrow matches the code: the names exist (`git grep -n`), the link is really made (read the call site), the planned parts are really not written.
9. If it says nothing the text does not say better, it goes.

## 10. Sources

- Diátaxis, the four kinds of documentation: <https://diataxis.fr/>
- C4 model, notation and review checklist (a title, a legend, a type on every element, a label on every arrow, consistent colors): <https://c4model.com/diagrams/notation>, <https://c4model.com/diagrams/checklist>
- Mermaid flowchart syntax, `classDef`, edge animation: <https://mermaid.js.org/syntax/flowchart.html>
- Mermaid accessibility, `accTitle` and `accDescr`: <https://mermaid.js.org/config/accessibility.html>
- WCAG 2.2, Use of Color (1.4.1) and Pause, Stop, Hide (2.2.2): <https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html>, <https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html>
- `prefers-reduced-motion`: <https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion>
- Google developer documentation style guide, highlights: <https://developers.google.com/style/highlights>
