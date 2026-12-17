# Aura Clash: Battlegrounds

An original anime-style battlegrounds fighter for the browser: pick a fighter,
chain combos, launch rivals into walls and pillars, and Awaken your aura when
the meter fills. Top-down 2.5D, against bots.

The whole game is one file, `index.html`, with nothing loaded from anywhere
else (the sound is synthesised in the browser). That is so it runs on school
Chromebooks inside a Google Sites page.

## Put it on a Google Site

1. Open `index.html` in Notepad (not a browser), press Ctrl+A, then Ctrl+C.
2. In Google Sites: **Insert -> Embed -> Embed code**, paste, **Next**, **Insert**.
3. Drag the embed box to full width and make it tall (about 650 px or more).

Click once inside the game before the keyboard works.

## Controls

| Key | Does |
| --- | --- |
| W A S D | Move |
| Mouse | Aim |
| Click (hold to chain) | 4-hit combo; the 4th hit knocks enemies flying |
| 1 2 3 4 | Special moves |
| Space | Dash (dodges hits) |
| F or right mouse | Block (from the front; too many hits break your guard) |
| G | Awaken when the meter is full: 15 s of more damage, speed and faster cooldowns |
| Esc / P | Pause (shows your move list) |
| M | Mute |

Every key can be changed in **Settings** (main menu, or the pause screen). The attack
can go on a key as well as the mouse: one-tap choices are Shift, J, Alt and Ctrl, or press
any key. Clicking always attacks and right-click always blocks; the arrow keys always
move. Settings are kept in the browser when it allows. Ctrl comes with a warning: in
Chrome and on Chromebooks, Ctrl+W closes the tab and no web page can block that.

## Fighters

| Fighter | Style | 1 | 2 | 3 | 4 | Awakening |
| --- | --- | --- | --- | --- | --- | --- |
| Kaito | Brawler, 105 HP | Rocket Punch | Rising Dragon (launcher) | Quake Stomp | Hundred Fists | Burning Soul |
| Rin | Blade, 100 HP | Flash Cut | Crescent Wave | Counter Stance | Blade Storm | Moonlit Edge |
| Vex | Caster, 92 HP | Hex Bolts | Gravity Well | Blink | Nova Beam | Void Bloom |
| Goro | Titan, 130 HP | Shoulder Charge | Grab & Toss | Boulder Toss | Titan Drop | Mountain King |

Knock someone into a wall or pillar hard enough and they take slam damage and
leave a crater.

## Modes

- **Battlegrounds**: free-for-all against 5 bots, first to 8 KOs (3 minutes).
  Bots fight each other too; at most two chase you at once.
- **Duel**: 1 v 1 against a bot, first to 3 KOs.
- **Training**: three dummies that never fight back.

Bots come in Easy, Normal and Hard.

## Tests

`npm install`, then (both use the installed Chrome, in a sandboxed
cross-origin iframe like a Sites embed):

- `npm run fight -- [kit|all] [bg|duel|train] [easy|normal|hard]` plays whole
  matches with the bot AI driving the player at 4x speed, and reports errors,
  whether the match ended, the scoreboard and which moves were used.
- `npm run input` clicks through the menu and plays with the real keyboard and
  mouse: moves, combo, dash, block, Awaken, pause and resume.
- `npm run review -- <label>` takes the art review captures (a seeded fight at
  fixed moments, an Awakening, and the four fighters in a row at 1x and 3x) into
  `tools/shots/`, to compare before and after an art change.
- `npm run settings` rebinds keys through the Settings screen (attack on Shift and
  Ctrl, a special move on Q) and checks they work in play, survive a reload and reset.
- `npm run perf -- [older.html]` reports main-thread busy time on a 4x-slowed
  CPU (a stand-in for a school Chromebook), optionally against an older build.

## Art

The look follows ideas from [art-pipeline](https://github.com/JamesIV4/art-pipeline),
translated from 3D shaders to Canvas 2D: one key light from the top-left; two-band
toon shading whose shadow side is a cool fill rather than black; ink outlines and a
cool rim light; contact shadows; a floor painted once at load (bevelled slabs,
noise-bordered worn patches, moss, pebbles, ambient occlusion along walls and
pillars, lantern pools); glow sprites standing in for bloom; shock rings, spark
streaks, ribbon trails, smoke and fire-ramp flames taken from their effect shaders;
glowing outlines instead of halos for Awakening; and a light vignette. No film
grain or full-screen blur, to keep it smooth on Chromebooks.
