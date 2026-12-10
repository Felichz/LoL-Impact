# LoLImpact

**Minute-by-minute win probability for League of Legends ranked games, with every estimate shown next to its uncertainty.**

[Live site](https://lolimpact.medanolabs.com) · [Case study](https://felix.medanolabs.com/work/lolimpact/) · [Author: Felix Andersson](https://felix.medanolabs.com/)

[![CI](https://github.com/Felichz/LoL-Impact/actions/workflows/ci.yml/badge.svg)](https://github.com/Felichz/LoL-Impact/actions/workflows/ci.yml) ![Python](https://img.shields.io/badge/python-3.12+-3776ab) ![FastAPI](https://img.shields.io/badge/FastAPI-009485?logo=fastapi&logoColor=white) ![Svelte 5](https://img.shields.io/badge/Svelte_5-ff3e00?logo=svelte&logoColor=white) ![Vercel](https://img.shields.io/badge/deploy-Vercel-000?logo=vercel&logoColor=white) ![License](https://img.shields.io/badge/license-MIT-green)

> Riot hasn't granted the public deploy a production API key yet, so it opens on a demo: 20 of the author's ranked games and one live game, captured on December 6, 2026 with a temporary development key, the other players anonymized. Draft works with any champions. Looking up other accounts needs a key.

[![A 46-second film of the app: a game from the list, its verdict, the chart, a minute picked on it, a random draft and the live game](docs/readme/film-poster.webp)](docs/lolimpact-film.mp4)

*The film above ([MP4, 46 s](docs/lolimpact-film.mp4)) walks through the demo: it is built with [HyperFrames](https://github.com/heygen-com/hyperframes) from captures of the running app, in [`video/`](video/).*

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/readme/01-match-dark.webp">
  <img src="docs/readme/01-match-light.webp" width="100%" alt="LoLImpact, screenshot in a browser window. Which lane decided your game. A win-probability model for League of Legends. Each game opens with its conclusion, then your team’s chances minute by minute. Marked: 1, Every game gets a short story, read from how its win chance moved. 2, The conclusion comes first: which lane decided it, in plain words. 3, Without a Riot key it opens on a demo: 20 real games, the other players anonymized.">
</picture>

## What it is

LoLImpact loads a player's recent ranked solo queue games and shows how their team's win probability moved at minutes 8, 10, 12, 15, 18 and 20, which lane pulled it, and where each player's gold stood against others in the same role. Before a game, Draft reads ten champions: which lane can move it the most, which team even gold favors at each minute, and which champions usually get ahead. Live does the same for a game in progress.

Every number is shown with its interval. Effects whose 95% interval covers zero are drawn dashed or hatched, without a team color, and labeled not sure. Champions have their own effects, pulled toward the average when the data holds few of their games.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/readme/02-draft-dark.webp">
  <img src="docs/readme/02-draft-light.webp" width="100%" alt="LoLImpact, screenshot in a browser window. Before the next one starts: who not to feed. What each lane can move, and which team even gold favors.">
</picture>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/readme/03-phone-dark.webp">
  <img src="docs/readme/03-phone-light.webp" width="100%" alt="LoLImpact, screenshot on a phone. The conclusion first, on a phone too. The same game: the lane that decided it, then the win chance by minute.">
</picture>

## Model quality

LAS solo queue, patches 16.1 to 16.19, games with at least eight of the ten players known to be Emerald or higher. The test set is the latest 15% of the games; the shipped model is then refit on all of them. Values are read from [`backend/app/assets/model_v4.json`](backend/app/assets/model_v4.json).

| Minute | Training games | Test games | Accuracy | Log loss |
|---:|---:|---:|---:|---:|
| 8 | 26,595 | 4,694 | 67.6% | 0.600 |
| 10 | 26,516 | 4,680 | 68.9% | 0.582 |
| 12 | 26,447 | 4,668 | 71.7% | 0.556 |
| 15 | 26,347 | 4,650 | 74.2% | 0.515 |
| 18 | 25,429 | 4,488 | 76.4% | 0.480 |
| 20 | 25,036 | 4,419 | 77.1% | 0.464 |

A coin flip scores 50% accuracy and 0.693 log loss. Fewer games reach minutes 18 and 20, so those models train on less data.

In the 1,017 test games where the teams were within 1,000 gold at minute 15, blue won 34% of the fifth where the model liked its draft least and 61% of the fifth where it liked it most.

## How it's built

```mermaid
flowchart LR
  A[(Local dataset<br/>backend/data/, not in repo)] --> B[train_final.py<br/>one hierarchical logit per minute]
  B --> C[build_assets.py<br/>tags, gold quantiles]
  C --> D[(backend/app/assets/<br/>~900 KB, committed)]
  D --> E[FastAPI<br/>NumPy-only inference]
  R[Riot API client<br/>riot.py] --> E
  E --> F[Svelte 5 SPA<br/>hand-built SVG]
```

**Features** ([`backend/app/features.py`](backend/app/features.py)). For every player at each landmark minute, gold is measured against the mean of all ten players in the game. The design is team-level, blue minus red: the gold lead of each role, which champions are on each side, and each champion's gold.

**Per-minute logistic models** ([`backend/app/train_final.py`](backend/app/train_final.py)). One hierarchical logistic regression per landmark, fit with NumPy. The five role slopes have a flat prior. Each of the 173 champions has two effects, with zero-mean normal priors: its strength at equal gold, and how much more or less its gold is worth than its role's. The prior variances are estimated from the data (empirical Bayes). Each model also keeps the Laplace covariance of every coefficient, and how far apart in gold each champion's lane usually ends up.

**Champions, not classes.** Earlier versions reported effects by class (Data Dragon tag), and named marksmen as the class whose gold converts best. With five times the games, that effect is not distinguishable from zero: it appears to come from how the old model's penalty split one slope between "bot lane" and "marksman". What does separate champions is how strong they are at equal gold. Champion slopes are small (a standard deviation of about 1.7 pp per 1,000 gold at minute 15, against 10 to 12 for the role).

**Intervals with no ML runtime** ([`backend/app/model.py`](backend/app/model.py), [`analysis.py`](backend/app/analysis.py)). Serving loads the model and computes everything with NumPy. A win chance is the draft's part plus the five lanes' parts on the logit scale, with the interval from the full covariance: `sigmoid(logit ± 1.96·√(xᵀΣx))`. A lane's effect is how far it alone would move an even game, and it is marked sure only when its interval excludes zero. Before the game, each lane's swing is its slope times the spread of that matchup's gold lead, and "the lane to watch" names a second lane unless the first is the biggest in at least 75% of draws from the model's uncertainty. Production dependencies are FastAPI, Pydantic and NumPy ([`backend/pyproject.toml`](backend/pyproject.toml)); pandas is only needed to train.

**Precomputed quantiles** ([`backend/app/build_assets.py`](backend/app/build_assets.py)). The "vs. your role" percentiles come from 201 quantiles (every 0.5 percentile) of gold advantage per role and minute, about 41,000 to 44,000 players per cell. At request time a percentile is a single `np.interp` call instead of loading the feature CSV with pandas.

**Rate-limited Riot client** ([`backend/app/riot.py`](backend/app/riot.py)). Thread-safe, with sliding windows per key (20 requests per second, 100 per two minutes) and round-robin across several keys. A 429 waits for `Retry-After`, 5xx and network errors back off exponentially (capped at 20 s), a 401 retires the key, and 400/403/404 return nothing instead of retrying. PUUIDs are encrypted per key, so each one stays pinned to the key that issued it. JSON is written atomically (temp file, then `os.replace`). Matches and timelines are fetched cache-first, and when no key is alive the profile endpoint falls back to a local player index ([`backend/app/build_index.py`](backend/app/build_index.py)) and the last cached profile, and reports that it is degraded.

**Hand-built SVG timeline** ([`frontend/src/components/Timeline.svelte`](frontend/src/components/Timeline.svelte)). No chart library. Time runs left to right, like the in-client gold graph, and each evaluated minute is a point above or below a dashed 50% line. The 95% band comes from the API and the 50% band is rebuilt from it in logit space ([`frontend/src/lib/format.ts`](frontend/src/lib/format.ts)). Dragging along it or pressing the arrow keys picks a minute, and the rest of the page follows.

**The Rift as a chart** ([`frontend/src/components/Rift.svelte`](frontend/src/components/Rift.svelte)). The map is traced from the game's minimap texture ([`frontend/tools`](frontend/tools)). Each lane is drawn in the color of the team it helped, as thick as the win chance it moved at that minute, with its margin of error around it.

**Personal pattern.** With six or more matches, the profile compares gold at minute 10 in wins versus losses, with 90% bootstrap intervals (1,000 resamples), so a small sample shows as a wide range.

## Stack

- **Backend:** Python 3.12+, FastAPI, NumPy. Training: pandas.
- **Frontend:** Svelte 5, TypeScript, Vite. Mona Sans and Geist Mono via Fontsource. No chart or component library. English and Spanish UI, light and dark themes.
- **Data:** Riot Games API (account-v1, match-v5, spectator-v5), Data Dragon for champion data and icons.
- **Hosting:** Vercel Services (static frontend plus a Python function).

API: `GET /api/health`, `GET /api/profile?riot_id=Name%23TAG&region=LAS`, `GET /api/match/{region}/{matchId}`, `POST /api/draft`, `GET /api/live?riot_id=Name%23TAG&region=LAS`.

## Running locally

The model assets are committed, so the app runs without the training dataset. Loading real profiles needs a Riot API key.

```bash
# backend (http://localhost:8000)
cd backend
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
export RIOT_API_KEY=...          # or put the key in backend/data/.key
python -m uvicorn app.main:app --port 8000

# frontend, in a second terminal (http://localhost:5173, proxies /api to :8000)
cd frontend
npm install
npm run dev
```

Alternatively, `npm run build` in `frontend/` writes `frontend/dist/`, which FastAPI serves at http://localhost:8000. Load a profile by Riot ID (for example `LP Felix#LAS`); profiles are shareable with `?rid=Name%23TAG&region=LAS`.

**Environment**

| Variable | Purpose |
|---|---|
| `RIOT_API_KEY` | One or more Riot API keys, comma-separated. Without it, the backend reads `backend/data/.key` (one `RGAPI-` key per line). Development keys expire every 24 hours. |
| `LOLIMPACT_CACHE_DIR` | Optional. Where fetched matches, timelines and profiles are cached. Defaults to `backend/data/cache`, or `/tmp/lolimpact-cache` on Vercel. |
| `VERCEL` | Set by Vercel; switches the cache to `/tmp`. |

**Retraining** needs the local dataset in `backend/data/` (gitignored, not published): `python -m app.train_final` fits the models (with pandas) and writes them to `backend/app/assets/`, `python -m app.build_assets` refreshes the tags and gold quantiles, and `python -m app.build_index` rebuilds the offline player index. All three run from `backend/`.

## Tests

The backend tests run with no network and no Riot API key, against the committed model assets: the six per-minute models load, probabilities and their intervals stay in order, more gold in a role never lowers its team's chance, and the endpoints return their documented responses when no key is alive.

```bash
cd backend
pip install -e ".[test]"
pytest
```

[GitHub Actions](.github/workflows/ci.yml) runs these tests, `npm run check` (svelte-check) and `npm run build` on every push and pull request to `main`.

## Deploy

[`vercel.json`](vercel.json) defines two [Vercel Services](https://vercel.com/docs/services): `frontend/` builds with Vite, and `backend/` runs `app.main:app` as a Python function (max duration 300 s) that excludes `data/**` and `requirements.txt`, so production installs only the `pyproject.toml` dependencies. Rewrites send `/api/*` to the backend and everything else to the frontend. Import the repo in Vercel and set `RIOT_API_KEY`. The match cache lives in `/tmp` per instance, so the first profile load on a cold instance is slower.

The public address, lolimpact.medanolabs.com, is a Cloudflare Worker (`edge/`) that forwards pages, `/api/*` and the streamed profile responses to the Vercel deployment above. It carries no app code. Its server address is the `ORIGIN` secret, so no file here names it: `npx wrangler secret put ORIGIN -c edge/wrangler.jsonc`, then `npx wrangler deploy -c edge/wrangler.jsonc`.

## Limitations

- Attributions are correlational, not causal. Gold advantage predicts winning; this is not an experiment.
- Scope is LAS, Emerald+, patches 16.1 to 16.19. Other regions and later patches are scored with the same model.
- Accuracy is about 68% at minute 8 and 77% at minute 20. Before the game, the ten champions alone predict the winner about 52% of the time: the draft view says what can decide a game, not who will win it.
- A champion's effect can include who plays it: the model doesn't separate the champion from its players. Pairs of champions are not modeled; the tests found no effect this data could pin down.
- Intervals are Laplace approximations conditional on the prior variances, and the spread of each lane's gold is taken as known.
- A kill is counted as a 600-gold swing in the lane (+300 killer, −300 victim), ignoring plates and XP. Live infers roles from champions and summoner spells.
- Matches without a timeline show no curve.

## License

[MIT](LICENSE)

## Credits

Built with an AI-assisted workflow; statistical claims were cross-checked between two LLMs (GLM and Claude), and three headline results were retracted when their intervals did not hold. Data via the Riot Games API; champion assets via Data Dragon.

*LoLImpact is not affiliated with or endorsed by Riot Games.*
