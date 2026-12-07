# Mobile client design

Screens of the mobile client (`apps/mobile`), drawn once for Android and iOS with the
gluestack-ui v5 components and shadcn-like tokens the app uses (`apps/mobile/src/core/ui` and
`apps/mobile/src/core/theme/global.css`). The copy is in French; the English version follows from
the `en` message files (T18.4). Names, dates and issue numbers on the screens are sample data.

The design is a Claude design canvas: open it there to play the prototype (links between screens,
workflow switches, history filters, language choice). The files in this folder are an export of
it.

## Screens

| Screen                | Capture                                  | Issue        |
| --------------------- | ---------------------------------------- | ------------ |
| Server address        | [Main.png](screens/Main.png)             | T18.1        |
| Sign in               | [Login.png](screens/Login.png)           | T18.1, T19.4 |
| Workflows             | [Workflows.png](screens/Workflows.png)   | T18.2        |
| History               | [History.png](screens/History.png)       | T18.3        |
| Run details           | [Run.png](screens/Run.png)               | T18.3        |
| Settings              | [Settings.png](screens/Settings.png)     | T18.1, T18.4 |
| New workflow          | [Editor.png](screens/Editor.png)         | T18.7        |
| Pick an action        | [Picker.png](screens/Picker.png)         | T18.7        |
| Tokens and components | [Components.png](screens/Components.png) | T18          |

## Files

- `screens/`: one PNG per screen, 390 × 844 at 2× scale, first state only (no dialog open). The
  tokens and components board is 820 × 960 at 2× scale.
- `source/`: the canvas files. `canvas.json` places the screens on the canvas; each `.dc.html`
  file is one screen. `support.js` is a small static renderer: open a `.dc.html` file in a
  browser to see the screen without the canvas. It draws the first state only, so switches and
  links do not react. Biome skips this folder (`biome.json`): the files keep the canvas's template
  syntax (`{{…}}` holes, `<sc-for>`, `<sc-if>`), which its HTML rules cannot read.

## Open questions

Written in T18.7: the web editor (T13.3) has a condition step that these screens do not show, and
the "Connect" button on the action picker implies an OAuth connection started from the mobile
client, which no issue plans yet.
