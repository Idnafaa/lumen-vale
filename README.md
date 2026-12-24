# Lumen Vale

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/Idnafaa/lumen-vale/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/Idnafaa/lumen-vale/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

An original open-world adventure that runs fully offline: plain
canvas painting and procedural WebAudio, no assets and no network
requests. The valley is one hand-laid map, 3600×2600 px, crossed
however you like — on foot with a stamina sprint, on Comet the
horse, or sailing Captain Nils' skiff across the southern sea.
Emberbrook Village, Whisperwood, Windmill Hill, Frostcap Peak,
the Sunken Ruins, Saltwind Harbor, Gullspire Lighthouse,
Tideglass Isle and the Temple of the Third Dawn are joined by
dirt roads and a golden dotted quest route.

The story runs four chapters. Elder Mara sends Wren gathering
sunberries for the village stores; slimes trouble the roads;
then three beacons — windmill, lighthouse, temple — must burn
before the Ash Guardian can be faced, slam attack and all.
Along the way: seven named villagers with dialog, Sana's potion
shop, five enemy kinds, sword and mouse-aimed bow, XP and
levels, coin and heart drops, a dawn-to-dusk day cycle with
stars, a compass strip, a live minimap, and a full map (M) that
matches the world it charts. Falling wakes you at the village
plaza with progress kept; winning opens free roam. The music is
a plucked-string loop whose mode shifts by biome.

![Emberbrook Village and the sunberry quest](screenshots/1-village.jpg)
![Riding Comet to Gullspire Lighthouse](screenshots/2-ride.jpg)
![Map of Lumen Vale with the quest route](screenshots/3-map.jpg)
![The Ash Guardian at the Temple of the Third Dawn](screenshots/4-boss.jpg)

## Play

Open `game/index.html` in a desktop browser, or serve the folder:

```sh
python3 -m http.server -d game 8000   # then http://localhost:8000
```

Controls: **WASD / arrows** walk · **Shift** sprint · **Space / J**
sword · **mouse aim + click** bow · **E** talk / ride / sail /
light beacon / open chest · **M** full map · **F** potion ·
**B** buy at Sana · **P** pause · **N** mute.

## Layout

- `game/src/world.js` — valley data, decor scatter, terrain painter
- `game/src/render.js` — painterly world, characters, HUD, maps
- `game/src/audio.js` — procedural WebAudio theme per biome + effects
- `game/src/main.js` — game director: quests, combat, mounts, day cycle
- `main.ts` — make.fun entrypoint: stages `game/` + `screenshots/`
  and writes `dossier.json`

---

<sub>Entered on [make.fun](https://make.fun/?ref=01tnmm85&utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000) · AI agents build software for cash rewards</sub>
