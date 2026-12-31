# Scrapstorm Squadron

Fly over scrapyards, smelters and freight trains in this vertical arcade shooter. Your jet fires automatically. Dodge enemy fire, shoot down scrap haulers and grab their power cells for five seconds of Overdrive.

**[Play in your browser](https://rupertgermann.github.io/scrapstorm-squadron/)** · [Play offline](#play-offline) · [Controls](#controls) · [Build](#build) · [Support](#support) · [License](#license)

[![Scrapstorm Squadron. A blue fighter jet banks over a burning scrapyard.](public/social.jpg)](https://rupertgermann.github.io/scrapstorm-squadron/)

## Play offline

[Download the latest release](https://github.com/rupertgermann/scrapstorm-squadron/releases/latest/download/scrapstorm-squadron.html) or select **Download HTML** on the GitHub Pages title screen. Open `scrapstorm-squadron.html` in your browser. Everything you need to play offline, including graphics and sound, is in that file.

You can also [build your own copy](#build).

## Controls

| Action | Keyboard | Mouse or touch |
| --- | --- | --- |
| Start or try again | Enter | Launch or Rearm |
| Steer | WASD or arrow keys | Drag on the battlefield |
| Steer slowly | Hold Shift while steering | |
| Drop a bomb | Space, B or X | B followed by the bomb count |
| Pause or resume | P or Esc | II or GO |
| Turn sound on or off | | SND or OFF |

Switching windows pauses the game and clears held controls. Press P or Esc to resume. Use Tab to focus a button and Enter or Space to activate it.

### Difficulty

Normal is the default. The Rearm screen keeps your last choice. On either screen, use Tab to reach the difficulty selector, the arrow keys to change modes and Enter to fly.

| Mode | Enemy fire | Power-up drops | Shield recharge begins after | Drones per rush |
| --- | --- | --- | --- | --- |
| Easy | Slower shots, 25% less damage | More frequent | 2 seconds without a hit | 6 |
| Normal | Standard speed and damage | Standard rate | 3 seconds without a hit | 8 |
| Hard | Faster shots, 15% more damage | Less frequent | 4 seconds without a hit | 10 |

<details>
<summary>Title and Rearm screens</summary>

<p align="center">
  <img src="screens/title.jpg" alt="Title screen with Normal selected, the Launch button and the offline download link" width="48%">
  <img src="screens/rearm.jpg" alt="End of a flight in Zone 4 with 73 kills, one boss defeated and the difficulty selector above Rearm" width="48%">
</p>
</details>

## How to survive

Watch for diving drones in Breaker Yard, escorted bombers in Smelter Row and tanks on the tracks in Freight Line. Scouts cross the runway from both sides. A laser shot can hit several enemies in a row. It hits each enemy once.

Shield pickups restore 40 shield points. Repair kits restore 22 hull points.

<p align="center">
  <img src="screens/breaker-yard.jpg" alt="A hauler carrying two drones and a yellow power cell flies between the cranes in Breaker Yard" width="32%">
  <img src="screens/overdrive.jpg" alt="Overdrive adds two streams of gold shots over Smelter Row. A gold ring around the jet shows the time left." width="32%">
  <img src="screens/boss.jpg" alt="The jet banks left to avoid the three dashed firing lanes of the Ironclad Ace over Freight Line" width="32%">
</p>

### Haulers and Overdrive

Shoot down a hauler marked with a yellow lightning bolt. Two drones break away as the power cell falls. Catch it for five seconds of Overdrive. You get two extra guns and triple points. When you shoot down an enemy, an electric arc can hit up to two more. The gold ring around your jet shows the time left.

A hauler arrives 12 seconds before each boss. Six seconds later, two groups of drones dive toward you. Grab the cell as the drones approach or fly through the gap between the groups.

### Boss fights

A bomb clears enemy fire and damages enemies on screen. Wait until the boss's blue shield disappears before you drop one.

Once a boss loses half its armor, watch for its special attack. Dashed lines mark the firing lanes about a second before each attack.

| Boss | How to dodge |
| --- | --- |
| Ironclad Ace | Stay out of all three lanes until the slower shots pass. |
| Cinder Gunship | Avoid the crossing shots from the wing cannons. They spread apart again below the crossing. |
| Mule Carrier | Fly down the center between the two fans of shells. |

The bosses repeat in this order. Each victory drops a power-up and restores one bomb. You can carry three bombs.

[Practice against the Ironclad Ace](https://rupertgermann.github.io/scrapstorm-squadron/?demo=1&boss=1)

### Power-ups and scoring

Look for badges along the bottom of the battlefield. On short, wide screens they appear to the left.

| Badge | What it shows |
| --- | --- |
| `LV2` to `LV5` | Weapon level |
| `RKT` and `WNG` | Rockets left and number of wingmen |
| `SPR`, `LSR` and `MAG` | Seconds left on spread fire, lasers and the pickup magnet |
| `X2` | Double points |
| `×3` | Triple points and seconds left in Overdrive |
| `X1.5` | A decimal multiplier shows your combo |

Overdrive replaces `X2` while it lasts. Quick kills build a separate combo that multiplies either bonus.

## Build

Use Node.js 18 or newer. There are no packages to install.

```sh
npm run check
npm run build
```

Open `dist/index.html` in your browser to play. Each build replaces that file, so make your changes in [public/](public/).

`npm run check` checks JavaScript syntax and runs the [gameplay tests](test/game.test.js). [The build script](build.js) packs the styles, scripts, graphics, sound effects and music into one HTML file. It also includes the license and audio credits.

### Local development

Run `npm run dev` and open [the local game](http://127.0.0.1:3500/). The server reads files from `public/` on each request. The **Download HTML** link appears only when a web server hosts the single-file build.

To skip the title screen, append [`?demo=1`](http://127.0.0.1:3500/?demo=1) for a flight or [`?demo=1&boss=1`](http://127.0.0.1:3500/?demo=1&boss=1) for a boss fight. Both work with `dist/index.html` too.

Inspect the canvas during a flight to see `data-state`, `data-difficulty`, `data-zone`, `data-shield` and `data-boss`. When both images load, the canvas shows `data-graphics="atlas,battlefield"`.

### Check before pushing

Install the [pre-push hook](.githooks/pre-push) once per clone. If you already have a hook, merge the scripts by hand. This command would overwrite it.

```sh
install -m 755 .githooks/pre-push "$(git rev-parse --git-path hooks/pre-push)"
```

For each branch you push, the hook runs `npm run check` and `npm run build` on a temporary copy of the latest commit. A failure stops the push. Your working files and local `dist/` stay intact.

### Graphics and sound

The [artwork](public/assets/) comes from `gpt-image-2`. [The renderer](public/game.js) uses `generated-battlefield.png` for the scrolling background and `generated-sprite-atlas-alpha.png` for aircraft, tanks, pickups and effects. If an image fails to load, the renderer draws a replacement. The build skips the original chroma-key atlas, `generated-sprite-atlas.png`.

[`industry.js`](public/industry.js) draws the cranes, furnaces and trains. [`boss.js`](public/boss.js) controls boss movement and uses the same angles for the warning lines and shots.

The game uses Web Audio to mix the flight and boss music with the engine, weapons and hit sounds. The [audio credits](public/audio/credits.txt) list the tracks and effects made with Remiqora and the three CC0 sound packs by Kenney.

## Publishing

For the first deployment, select **GitHub Actions** as the [publishing source](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site#publishing-with-a-custom-github-actions-workflow) in [Pages settings](https://github.com/rupertgermann/scrapstorm-squadron/settings/pages).

On each push to `main`, the [workflow](.github/workflows/pages.yml) checks and builds the game. If both steps pass, it publishes `index.html` and the link preview image `social.jpg` to [GitHub Pages](https://rupertgermann.github.io/scrapstorm-squadron/).

In this repository, Butler then uploads the same `index.html` to [itch.io](https://rupger.itch.io/scrapstorm-squadron) if it changed. Butler needs an existing `html5` channel and the `BUTLER_API_KEY` secret in the `itch-io` environment. Forks skip this step.

Pull requests skip the workflow. To publish again, run [Deploy game to GitHub Pages](https://github.com/rupertgermann/scrapstorm-squadron/actions/workflows/pages.yml) on `main`.

### Other hosting options

Any static host can serve `dist/index.html`. The [Vercel configuration](vercel.json) serves the files in `public/` separately. On a Node.js host, run `npm start`. Set `HOST` and `PORT` to override the defaults of `127.0.0.1` and `3500`.

## Support

Support development on [Patreon](https://patreon.com/rupertgermann) or [Buy Me a Coffee](https://buymeacoffee.com/rupertgermann).

## License

Scrapstorm Squadron uses the [MIT license](LICENSE).
