# Scrapstorm Squadron

Fly a fighter jet over scrapyards, smelters and freight trains in this vertical arcade shooter. Your guns fire automatically. Dodge incoming fire, shoot the power cells off scrap haulers and save a bomb for the next boss.

**[Play Scrapstorm Squadron on GitHub Pages](https://rupertgermann.github.io/scrapstorm-squadron/)** · [Play offline](#play-offline) · [Controls](#controls) · [Build](#build) · [Support](#support) · [License](#license)

[![Scrapstorm Squadron. A blue fighter jet banks over a burning scrapyard.](public/social.jpg)](https://rupertgermann.github.io/scrapstorm-squadron/)

## Play offline

[Download the latest release](https://github.com/rupertgermann/scrapstorm-squadron/releases/latest/download/scrapstorm-squadron.html) or choose **Download HTML** on the GitHub Pages title screen. Open `scrapstorm-squadron.html` in your browser to play offline. The file includes the game, graphics and sound. You can move it to another computer without copying any folders.

To make your own copy from this repository, follow the [build instructions](#build).

## Controls

| Action | Keyboard | Mouse or touch |
| --- | --- | --- |
| Start or try again | Enter | Launch or Rearm |
| Steer | WASD or arrow keys | Drag on the battlefield |
| Steer slowly | Hold Shift while steering | |
| Drop a bomb | Space, B or X | B followed by the number of bombs left |
| Pause or resume | P or Esc | II or GO |
| Toggle music and sound effects | | SND or OFF |

The game pauses and clears held controls when the window loses focus. Press P or Esc to resume. When a button has keyboard focus, Enter and Space activate that button.

### Choose a difficulty

Pick a difficulty before launch. The Rearm screen keeps your selection and lets you change it for the next flight. With the difficulty selector focused, use the arrow keys to switch modes and Enter to fly.

| Mode | Incoming fire | Power-ups | Shield recharges after |
| --- | --- | --- | --- |
| Easy | Slower shots, 25% less damage | More frequent | 2 seconds without a hit |
| Normal (default) | Standard speed and damage | Standard drops | 3 seconds without a hit |
| Hard | Faster shots, 15% more damage | Less frequent | 4 seconds without a hit |

<details>
<summary>Choose a difficulty before launch or after a flight</summary>

<p align="center">
  <img src="screens/title.jpg" alt="Title screen with Normal selected, the Launch button and the offline download link" width="48%">
  <img src="screens/rearm.jpg" alt="End of a flight in Zone 4 with 73 kills, one boss defeated and the difficulty selector above Rearm" width="48%">
</p>
</details>

## How to survive

Avoid hits to give your shield time to recharge. Shield pickups restore 40 points and repair kits restore 22 hull points. A bomb clears incoming fire and damages enemies in play. Wait for the boss's blue shield to disappear before bombing it.

Watch for diving drones over **Breaker Yard**, escorted bombers over **Smelter Row** and tanks on the tracks along **Freight Line**. Keep an eye on both flanks when scouts cross the runway. A laser bolt can pierce several enemies and hits each one once.

<p align="center">
  <img src="screens/breaker-yard.jpg" alt="A hauler carrying two drones and a yellow power cell flies between the cranes in Breaker Yard" width="32%">
  <img src="screens/overdrive.jpg" alt="Overdrive adds two streams of gold shots over Smelter Row. A gold ring around the jet shows the time left." width="32%">
  <img src="screens/boss.jpg" alt="The jet banks left to avoid the three dashed firing lanes of the Ironclad Ace over Freight Line" width="32%">
</p>

Shoot down a hauler with a yellow lightning bolt to release its power cell. Two attack drones break away from the wreck. Grab the cell for five seconds of **Overdrive**. You get two extra guns, and a kill can send an electric arc through two nearby enemies. The gold ring around your jet counts down the remaining time. Overdrive triples points in place of `X2`. Quick kills build a separate combo.

Another hauler arrives before each boss. Catch its cell on the way down to clear the drone rush, or slip through the gap between the two flights. Easy sends six drones, Normal sends eight and Hard sends ten.

The bosses take turns. At half armor, each boss marks its next special attack with dashed lines. You have about a second to move. Each victory drops one power-up and restores one bomb, up to three. [Try the first boss fight](https://rupertgermann.github.io/scrapstorm-squadron/?demo=1&boss=1).

| Boss | How to dodge the special attack |
| --- | --- |
| Ironclad Ace | Move out of the three parallel lanes and wait for the slower second volley. |
| Cinder Gunship | Watch where the wing cannons cross. The shots spread apart again below the crossing. |
| Mule Carrier | Fly down the center between the two fans of shells. |

The badges show the weapon level (`LV2` to `LV5`), rockets (`RKT`), wingmen (`WNG`) and time left on spread fire (`SPR`), lasers (`LSR`) and the pickup magnet (`MAG`). Look along the bottom of the battlefield or to its left on short, wide screens. `X2` doubles your score while the pickup lasts. A multiplier with a decimal point shows your current combo.

## Build

Use Node.js 18 or newer. There are no packages to install.

```sh
npm run check
npm run build
```

`npm run check` checks JavaScript syntax and runs the [gameplay tests](test/game.test.js). They cover combat, hauler splits, Overdrive, drone rushes, boss attacks and rewards, difficulty, shield recharge, sound cues, pausing and final scores.

Open `dist/index.html` directly in a browser. This is the same file the [Pages workflow](.github/workflows/pages.yml) publishes. Each build replaces it, so edit the files in [public/](public/) and rebuild after changes.

[`build.js`](build.js) embeds the CSS, JavaScript, two PNGs, sound effects, music and audio credits in the HTML. The game uses Web Audio to mix the flight and boss tracks with the engine, weapons and hit sounds. The recordings come from Remiqora and three CC0 sound packs by Kenney. See the [audio credits](public/audio/credits.txt) for individual sources.

### Local development

Run `npm run dev` and open [the local game](http://127.0.0.1:3500/). The server reads the source files from `public/` on each request. The **Download HTML** link only appears when a web server serves the single-file build.

- [Start a flight](http://127.0.0.1:3500/?demo=1) with `?demo=1`.
- [Start a boss fight](http://127.0.0.1:3500/?demo=1&boss=1) with `?demo=1&boss=1`.

Both options also work on the built HTML file. During play, the canvas exposes `data-state`, `data-difficulty`, `data-zone`, `data-shield`, `data-boss` and `data-graphics`. Look for `data-graphics="atlas,battlefield"` after launch to confirm that both images loaded.

### Local checks before pushing

Install the [pre-push hook](.githooks/pre-push) once per clone. If you already have a pre-push hook, combine the two before installing.

```sh
install -m 755 .githooks/pre-push "$(git rev-parse --git-path hooks/pre-push)"
```

For each branch you push, the hook runs `npm run check` and `npm run build` on a temporary copy of the commit. A failure stops the push. Uncommitted changes and your local `dist/` stay untouched.

### Graphics

The art in [public/assets/](public/assets/) was generated with `gpt-image-2`. The renderer uses `generated-battlefield.png` for the scrolling background and `generated-sprite-atlas-alpha.png` for the aircraft, tanks, pickups and effects. If either image fails to load, [the renderer](public/game.js) draws a fallback. The original chroma-key atlas, `generated-sprite-atlas.png`, stays out of the build.

[`industry.js`](public/industry.js) draws the cranes, furnaces and trains on the canvas. [`boss.js`](public/boss.js) controls boss movement and uses the same firing angles for the warning lines and the actual shots.

## Publish to GitHub Pages

For the first deployment, open [Settings → Pages](https://github.com/rupertgermann/scrapstorm-squadron/settings/pages) and select **GitHub Actions** as the [publishing source](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site#publishing-with-a-custom-github-actions-workflow).

Pull requests skip GitHub Actions. Each push to `main` runs the checks, builds the game and deploys it to [GitHub Pages](https://rupertgermann.github.io/scrapstorm-squadron/) in one job. A failed check or build stops publication. Pages serves `index.html` and `social.jpg` for link previews. Only the HTML file is needed to play.

To publish again, run **Deploy game to GitHub Pages** on `main` in [Actions](https://github.com/rupertgermann/scrapstorm-squadron/actions/workflows/pages.yml).

### Other hosting options

Any static host can serve `dist/index.html`. The existing [Vercel configuration](vercel.json) serves `public/` as separate files. For a Node.js host, use `npm start` and set `HOST` and `PORT` as needed. They default to `127.0.0.1` and `3500`.

## Support

Support development on [Patreon](https://patreon.com/rupertgermann) or [Buy Me a Coffee](https://buymeacoffee.com/rupertgermann).

## License

Scrapstorm Squadron is available under the [MIT license](LICENSE). The build includes the full license text in the standalone HTML file.
