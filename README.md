# Midtown Swing

![Swinging through Midtown](preview.gif)

A phone version of the swinging from **Manhattan** by Blendi: Midtown only, from Times Square up to the south edge of Central Park. three.js, no build step.

## Play it on a phone

Hold anywhere to catch a building and swing. Let go to fly. Drag while you hold or fly to look and steer. It works upright and turned.

As a widget on your Home Screen: connect NotesMosAIc at notesmosaic.com/connect, then paste this into Claude:

> Bring in github.com/starrandy123/midtown-swing with NotesMosAIc, play it here, and make it a widget on my phone.

It lands as your own private copy.

On a computer:

```
git clone https://github.com/starrandy123/midtown-swing
cd midtown-swing
python3 -m http.server 8070
```

Open http://localhost:8070 and hold Space to swing (arrow keys turn).

## What was changed from the original

- Only Midtown. The full city is the original, on a computer.
- A small renderer of its own (`world.js`, `main.js`) over the maker's city data: painted building fronts, streets, taxis, people, billboards with made-up names, sky.
- Touch controls for a phone.
- The maker's code-drawn body, recoloured near-black with yellow gloves and boots. The maker's optional suit model is not here.
- The maker's swing solver, anchor picking, collision and poses are used as they are (`swing/`).
- No sound.

## Credit

**Manhattan** by **Blendi**: [patch.gg/games/blendi/manhattan](https://patch.gg/games/blendi/manhattan) · [git.patch.gg/blendi/manhattan.git](https://git.patch.gg/blendi/manhattan.git) · MIT. The full game is theirs; go play it.

A fan-made game, not connected with any film, comic or game studio.

Licence: MIT ([LICENSE](LICENSE)). City data and library credits: [CREDITS.md](CREDITS.md), [NOTICES.md](NOTICES.md).
