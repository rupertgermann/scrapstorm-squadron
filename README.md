# Scrapstorm Squadron

A self-contained 2D up-scrolling fighter jet game for the browser. It runs with a tiny zero-dependency Node webserver and can also be deployed as a static Vercel project.

## Run Locally

```sh
npm run dev
```

Then open `http://127.0.0.1:3000`.

## Controls

- Move: arrow keys or WASD
- Bomb: space, B, X, or the bomb button
- Pause: P, Escape, or the pause button
- Touch or mouse drag: steer the jet

## Deploy

For Vercel:

```sh
vercel
vercel --prod
```

The `vercel.json` file points Vercel at `public/`, so the game deploys as static assets.

For a generic Node host:

```sh
npm start
```

Set `PORT` if the host provides one. The server reads `PORT` automatically.
