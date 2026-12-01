# Season Quarters

One garden, four seasons at once. A weather anomaly split the plot into
four quarters — Spring, Summer, Autumn, Winter — and each quarter grows
only its own season's crops. Plant each crop in its own season's quarter:
a tomato in Winter withers by dawn.

## How to play

- **WASD / arrows** — move the gardener
- **1–4** — select a seed (Tulip, Tomato, Pumpkin, Frostberry)
- **Click a bed / Space** — plant the selected seed
- **W / click a planted bed** — water (10 water a day, refills at dawn)
- **E / click a ready crop** — harvest for coins
- **Enter** — end the day; watered crops in their own season grow one stage

Four days, four seasons, one harvest. Wrong-season crops wither instead
of growing — that is the choice the game asks you to make every morning.

## Screenshots

Staged from the game's own code with `?shot=cover|plant|turn|harvest`
(`&seed=7`): the whole plot on Day 1, planting in Spring on Day 2, the
season turn on Day 3, and the full harvest on Day 4. The same 16 beds
appear in every shot, so growth is visible between them.

## Run it

Serve `game/` statically and open `index.html` in a desktop browser —
no build step, no network request:

```
node serve.ts        # serves game/ at http://localhost:8080
```

Or `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` to build the
make.fun hand-in (game/ + screenshots/ + dossier.json).

Entry for make.fun `best-gardening-game-20261201-2200`. MIT licensed.
