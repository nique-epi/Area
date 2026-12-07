# Mobile client design

Screens of the mobile client (`apps/mobile`), drawn for Android (Material 3) and iOS (Human
Interface Guidelines). The copy is in French; the English version follows from the `en` message
files (T18.4). Names, dates and issue numbers on the screens are sample data.

The design is a Claude design canvas: open it there to play the prototype (links between screens,
workflow switches, language choice). The files in this folder are an export of it.

## Screens

| Screen         | Android                                              | iOS                                          | Issue        |
| -------------- | ---------------------------------------------------- | -------------------------------------------- | ------------ |
| Server address | [Main.png](screens/Main.png)                         | [IosServer.png](screens/IosServer.png)       | T18.1        |
| Sign in        | [AndroidLogin.png](screens/AndroidLogin.png)         | [IosLogin.png](screens/IosLogin.png)         | T18.1, T19.4 |
| Workflows      | [AndroidWorkflows.png](screens/AndroidWorkflows.png) | [IosWorkflows.png](screens/IosWorkflows.png) | T18.2        |
| History        | [AndroidHistory.png](screens/AndroidHistory.png)     | [IosHistory.png](screens/IosHistory.png)     | T18.3        |
| Run details    | [AndroidRun.png](screens/AndroidRun.png)             | [IosRun.png](screens/IosRun.png)             | T18.3        |
| Settings       | [AndroidSettings.png](screens/AndroidSettings.png)   | [IosSettings.png](screens/IosSettings.png)   | T18.1, T18.4 |
| New workflow   | [AndroidEditor.png](screens/AndroidEditor.png)       | [IosEditor.png](screens/IosEditor.png)       | T18.7        |
| Pick an action | [AndroidPicker.png](screens/AndroidPicker.png)       | [IosPicker.png](screens/IosPicker.png)       | T18.7        |

## Files

- `screens/`: one PNG per screen, 390 × 844 at 2× scale, first state only (no dialog open).
- `source/`: the canvas files. `canvas.json` places the screens on the canvas; each `.dc.html`
  file is one screen. `support.js` is a small static renderer: open a `.dc.html` file in a
  browser to see the screen without the canvas. It draws the first state only, so switches and
  links do not react. Biome skips this folder (`biome.json`): the files keep the canvas's template
  syntax (`{{…}}` holes, `<sc-for>`, `<sc-if>`), which its HTML rules cannot read.

## Open questions

Written in T18.7: the web editor (T13.3) has a condition step that these screens do not show, and
the "Connect" button on the action picker implies an OAuth connection started from the mobile
client, which no issue plans yet.
