# Scrapstorm Squadron

Fly a fighter jet through waves of scouts, bombers and tanks in this vertical arcade shooter. Your guns fire automatically. Steer between volleys, pick up wingmen and save a bomb for the next boss.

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

<p>
  <a href="https://rupertgermann.github.io/scrapstorm-squadron/"><img src="screens/title.jpg" alt="The title screen with Launch and Download HTML" width="49%"></a>
  <a href="https://rupertgermann.github.io/scrapstorm-squadron/?demo=1&amp;boss=1"><img src="screens/boss.jpg" alt="The Ironclad Ace fires a volley at the player's jet" width="49%"></a>
</p>

## How to survive

Your shield recharges over time. Once it runs out, hits damage your hull. Collect repair kits to restore it. A bomb clears enemy bullets and damages every enemy on screen.

Destroy enemies in quick succession to build a score multiplier. The zone advances as you fly. The three bosses are the Ironclad Ace, Cinder Gunship and Mule Carrier. Defeating one refills your shield and gives you another bomb, up to three.

The badges show the weapon level (`LV2` to `LV5`), rockets (`RKT`), wingmen (`WNG`) and time left on spread fire (`SPR`), lasers (`LSR`) and the pickup magnet (`MAG`). Look along the bottom of the battlefield or to its left on short, wide screens. `X2` doubles your score while the pickup lasts. A multiplier with a decimal point shows your current combo.

<details>
<summary>Zone 4 and the end of a flight</summary>

<p>
  <img src="screens/screen2.png" alt="Flying between tank rounds and collecting rockets in Zone 4" width="49%">
  <img src="screens/screen1.png" alt="The final score and Rearm button after losing a jet" width="49%">
</p>
</details>

## Build

Use Node.js 18 or newer. There are no packages to install.

```sh
npm run check
npm run build
```

`npm run check` checks JavaScript syntax and runs the [gameplay tests](test/game.test.js). The tests cover bomb kills, pausing, ace fighters, laser damage at different display rates and final scores.

Open `dist/index.html` directly in a browser. This is the same file the [Pages workflow](.github/workflows/pages.yml) publishes. Each build replaces it, so edit the files in [public/](public/) and rebuild after changes.

[`build.js`](build.js) inlines the CSS, JavaScript and two PNGs into the HTML. The build checks that both images are embedded. The game uses Web Audio to generate the music and sound effects.

### Local development

Run `npm run dev` and open [the local game](http://127.0.0.1:3500/). The server reads the source files from `public/` on each request. The **Download HTML** link only appears when a web server serves the single-file build.

- [Start a flight](http://127.0.0.1:3500/?demo=1) with `?demo=1`.
- [Start a boss fight](http://127.0.0.1:3500/?demo=1&boss=1) with `?demo=1&boss=1`.

Both options also work on the built HTML file. During play, the canvas exposes `data-state`, `data-zone`, `data-shield`, `data-boss` and `data-graphics`. Look for `data-graphics="atlas,battlefield"` after launch to confirm that both images loaded.

### Local checks before pushing

Install the [pre-push hook](.githooks/pre-push) once per clone. If you already have a pre-push hook, combine the two before installing.

```sh
install -m 755 .githooks/pre-push "$(git rev-parse --git-path hooks/pre-push)"
```

For each branch you push, the hook runs `npm run check` and `npm run build` on a temporary copy of the commit. A failure stops the push. Uncommitted changes and your local `dist/` stay untouched.

### Graphics

The art in [public/assets/](public/assets/) was generated with `gpt-image-2`. The renderer uses `generated-battlefield.png` for the scrolling background and `generated-sprite-atlas-alpha.png` for the aircraft, tanks, pickups and effects. If either image fails to load, [the renderer](public/game.js) draws a fallback. The original chroma-key atlas, `generated-sprite-atlas.png`, stays out of the build.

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
