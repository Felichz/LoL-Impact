# LoLImpact film

A 46-second silent film of the app in demo mode, made with [HyperFrames](https://github.com/heygen-com/hyperframes) (HTML and GSAP rendered to video, 1920×1200, 30 fps). It opens the demo, picks a game from the list, shows its verdict, the win-chance chart, the lanes at a picked minute and the win condition, then a random draft and the captured live game. One edition per theme.

Every screen is a full-page capture of the real app, so the film shows what the app renders; nothing is drawn by hand except the pointer, the captions and the closing card.

## Making it

1. Serve the app with no Riot key, so it opens on the bundled demo:

   ```bash
   cd frontend && npm run build
   cd ../backend && RIOT_API_KEY= python -m uvicorn app.main:app --port 8010
   ```

2. In `video/`: `npm install`, then `npm run capture`. It writes `assets/capture/{dark,light}/*.png` (gitignored, about 20 MB) and `assets/capture/rects.js`, the page rects of everything the film points at.
3. `npm run check`, then `npm run render:dark` and `npm run render:light` (writes `renders/`).

The compositions are in `compositions/`, one per scene (`open`, `game`, `draft`, `live`, `end`), mounted by `index.html`. The camera moves and clicks are placed from `rects.js` through the helpers in `assets/lib.js`, so a new capture keeps them on target.
