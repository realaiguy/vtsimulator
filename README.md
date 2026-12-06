# VT Simulator

The Virginia Tech campus in 3D, in your browser. Walk, bike, glide or fly around Blacksburg at full scale.

**[Play it now](https://vtsimulator.vercel.app)**

Created by **Syed Sadain Haider**, PhD CS @ VT.

![Flying over Burruss Hall](docs/fly.jpg)

## Run it yourself

You need Python 3 and an internet connection.

```bash
git clone https://github.com/realaiguy/vtsimulator.git
cd vtsimulator
python3 -m http.server 8000 --bind 127.0.0.1 --directory public
```

Open http://localhost:8000. On a Mac, you can double-click `play.command` instead.

There is nothing to build or install.

## Features

- 1,900+ buildings on real terrain, with heights from laser survey data
- Hand-built landmarks, including Burruss Hall, War Memorial Chapel and Lane Stadium
- Any time of day, four seasons, and live Blacksburg weather
- Walking directions, building search, a full map and a guided tour
- A landmark passport and a bike race around the Drillfield
- "Enter Sandman" as you get close to Lane Stadium

![Walking on the Drillfield](docs/walk.jpg)

## Controls

| Key | Walk and bike | Fly |
| --- | --- | --- |
| W A S D | Move | Move |
| Mouse | Drag to look | Look |
| Shift | Faster | Faster |
| Space | Jump, again to glide | Up |
| C | | Down |
| B | Bike on or off | Bike |
| V | First person | |
| F | Fly | Walk |

M opens the map, P the passport, H hides the menus, and Esc frees the mouse. On a phone, use the on-screen stick and drag to look.

## Code

Plain JavaScript modules and [three.js](https://threejs.org), loaded from a CDN.

```
public/
  index.html
  css/
  data/campus.json   buildings, roads, terrain and trees
  js/
    main.js          start-up and frame loop
    core/            renderer, shading, helpers, shared state
    world/           terrain, buildings, trees, traffic, weather
      landmarks/     hand-built landmarks
    game/            walking, flying, tour, race, passport
    ui/              menus, map, search, directions, input
```

## Contributing

Anyone can contribute, and small fixes are welcome. Some ideas:

- Make a building look more like the real one
- Add a landmark (see `public/js/world/landmarks/`)
- Fix a bug, or make the game run faster
- Improve how it plays on phones

To report a bug or suggest something, [open an issue](https://github.com/realaiguy/vtsimulator/issues). For anything big, please open an issue before you start.

To make a change:

1. [Fork the repo](https://github.com/realaiguy/vtsimulator/fork) and clone your fork:

   ```bash
   git clone https://github.com/YOUR-USERNAME/vtsimulator.git
   cd vtsimulator
   git checkout -b my-change
   ```

2. Make your change, then [run the game](#run-it-yourself) and try it. Check that the browser console shows no new errors.
3. If you have Node.js, format the code: `npx prettier@3 --write public/js public/css`
4. Commit and push:

   ```bash
   git add .
   git commit -m "Describe your change"
   git push -u origin my-change
   ```

5. [Open a pull request](https://github.com/realaiguy/vtsimulator/compare) saying what you changed and why. If it changes how something looks, add before and after screenshots.

Keep each pull request to one change, and only add images, models or sounds that you made or that are free to reuse. Contributions are shared under the project's [MIT License](LICENSE).

## Credits

- Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), under the ODbL
- Terrain, building heights and trees from [USGS 3DEP](https://www.usgs.gov/3d-elevation-program)
- Weather from [Open-Meteo](https://open-meteo.com)
- "Enter Sandman" streams from Metallica's official video and is not included here

## License

The code is under the [MIT License](LICENSE). The OpenStreetMap data in `public/data/campus.json` stays under the [ODbL](https://opendatacommons.org/licenses/odbl/).

Unofficial. Not affiliated with or endorsed by Virginia Tech.
