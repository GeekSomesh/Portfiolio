# Somesh Srivastava, portfolio

Nine projects stand as temples on the flooded Nile, and a tenth temple belongs to the moon. They spell SOMESH only from the first and the last camera position. The site opens on a close-up of the full Moon with the Night Traveler, a figure made for this page, dark in front of it. One click, and he leaps into the O of the name. From there scrolling follows a boat through the twelve hours of one night, he stands somewhere at every stop, and after the last one he leaps back into the O and the night begins again.

## Run it

```
npm install
npm run dev            http://localhost:5180
npm run build          the site, in dist/
npm run build:single   the whole site as one file, dist-single/index.html
```

`Open portfolio.cmd` opens that one file in a window of its own, with the music on from the first moment.

## Change it

- Every word, link and figure is in `src/content.js`. Nothing else needs touching to update a project.
- The skills in the sky come from the same file. After adding one, run `node tools/map.mjs`, which finds a place for every star.
- Camera stops are in `src/world/stops.js`, colors of the page in the first lines of `src/style.css`.
- Where the Night Traveler stands, how tall he is and where his cape blows is the list `SEATS` in `src/world/traveler.js`. His two poses are the joints `GUARD` and `KNEEL` in `tools/sculpt.mjs`; run `node tools/sculpt.mjs guard kneel` after a change.
- How a temple comes closer when it is hovered in the town view is in `src/world/closer.js`.
- SOMESH is the same size in the first and the last view; `opening()` in `src/world/opening.js` works it out (`NAME` there sets the size), and `node tools/same-size.mjs 1536x730 390x844` measures it.
- The leap: his poses and their seconds are in `src/world/bones.js`, the way through the air is `leap()` in `src/world/traveler.js`, the camera's flight is `src/world/flight.js`, and how large the Moon stands in the opening is `closeup()` in `src/world/opening.js`. `node tools/film.mjs 1536x730 0 0.5 1 2.4` photographs any second of it, `LOOP=1` in front of that the leap from the last stop back to the first.
- The Moon is painted by `python tools/moonmap.py 2048 72` (needs numpy, numba and Pillow) into `src/world/moon.webp`.
- The music is one file, `src/audio/music.mp3`. For another song run `python tools/music.py path/to/song.mp3` (needs numpy and soundfile) and build again. How loud it plays is `LEVEL` in `src/sound.js`.
- Headings are set in Cinzel, everything else in Marcellus; both names stand in the first lines of `src/style.css`. After using a new Egyptian sign in `src/content.js`, run `python tools/signs.py` (needs fontTools and brotli). It puts all three font files into `src/fonts`.
- The Milky Way is a picture, `src/world/galaxy.webp`. `node tools/galaxy.mjs` paints it again.
- `node tools/under.mjs 1536x730 1366x650` measures how bright the picture is behind every line of text and names the lines that do not lie on calm ground.
- After changing how anything looks, run `node tools/still.mjs` to take the still pictures again (`still`, `gate`, `stops` or the name of a stop takes only those). `node tools/dusk.mjs 1536x730 390x844` measures whether the still and the 3D world lie exactly on each other.
- `SOURCES.md` lists where each Egyptian fact comes from.

The files in `tools/` need the dev server running and Microsoft Edge installed.

## How it behaves

- The page is plain HTML first, so it can be read before the 3D world is there, and without it.
- The picture has exactly as many pixels as the screen shows of it, up to twice a Full HD screen (`resize()` in `src/world/stage.js`). With a single one too few the browser stretches the picture, and all of it goes soft.
- Built-in graphics draw the same picture by cheaper means. Only on the way between two stops, or where even that takes longer than a frame of a film, is it drawn smaller (`src/world/pace.js`). `node tools/fps.mjs 0 1 7` measures how smoothly it runs there.
- Without a graphics chip at work, or where a frame takes more than an eighth of a second, every stop shows a finished picture from `src/stills` instead, with the words in their usual place.
- Visitors who ask their system for less motion get cuts instead of camera moves, and there is a pause button in the top bar.
- The site waits at the Moon for a click, tap or key. Most browsers keep a page silent until then, so the music starts with it; where a browser allows sound at once, it plays from the first moment. The button at the top right mutes it, and it stays muted while the tab is open. `node tools/sound.mjs` checks all of this without a sound.
- A link into the middle of the site, such as `#skills`, opens there without the Moon.
- The scroll has no end. After Contact Me comes a copy of the first view, and while the page rests there it is set back to the real one. Both are the same picture, so nobody sees it. A new push up from the very top leads back to Contact Me. `node tools/loop.mjs` checks both ways, by wheel, finger, keys and links, and compares the two sides of the seam pixel by pixel.
