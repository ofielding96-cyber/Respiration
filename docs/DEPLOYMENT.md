# Deployment — Respiratory Expedition

The app is a static site. It needs no server code, database or API keys. Every path is relative, so it works from:

* any folder;
* a GitHub Pages project site (`https://<user>.github.io/<repo>/`);
* a school web server;
* a local file server.

## Files to publish

| Path | What it is |
|---|---|
| `index.html` | The page |
| `css/style.css` | The stylesheet |
| `dist/app.js` | The built bundle, including three.js; about 1 MB, about 300 kB gzipped |

`dist/app.js.map` is optional; it is only needed for debugging. Nothing else is fetched at run time.

## GitHub Pages

1. Build the bundle:

   ```bash
   npm install
   ```

   ```bash
   npm run build
   ```

   `dist/app.js` is committed to the repository, so this step is only needed after changing `src/`.
2. On GitHub, open **Settings → Pages**.
3. Choose **Deploy from a branch**, branch `main`, folder `/ (root)`.
4. Wait for the Pages build to finish, then open `https://<user>.github.io/<repo>/`.

## Other hosting

Copy `index.html`, `css/` and `dist/` to any web server, keeping the same folder structure.

To run it locally:

```bash
npm run serve
```

Then open http://localhost:8080.

Opening `index.html` directly from the file system (`file://`) also works in Chromium-based browsers. Some browsers restrict localStorage for `file://` pages, so serving over HTTP is recommended.

## Links for teachers

Append these options to the page address:

| Option | Effect |
|---|---|
| `?mission=breathing` | Start a topic mission. The other missions are `airways`, `gasexchange`, `diffusion`, `respiration`, `anaerobic`, `exercise` and `fermentation`. |
| `?stop=al_inside` | Open a specific stop. Stop ids are listed in `src/content/stops.js`. |
| `?pathway=ks3` | Set the pathway: `ks3`, `foundation`, `higher` or `advanced`. |
| `?intro=0` | Skip the mission briefing. |
| `?quality=low` | Lighter graphics for older devices. |

Options can be combined, for example `?mission=exercise&pathway=foundation`.

## Saved data

Progress is stored in the browser's localStorage under keys beginning `respiratoryExpedition.`. These do not clash with the other apps in the series. Pupils can clear their progress in **Settings → Reset all progress**, or keep a copy by exporting the report from the journal.
