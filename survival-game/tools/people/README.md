# People builder

Builds the people in `public/models/person-*.glb` (bodies and clothes), `person-*-hair.glb` (hair and beard),
their textures in `public/models/tex/`, and `src/data/bodyfit.json` (each body's measurements, used to fit armour).

## Source and licence

The bodies, hair and the two outfits (villager and ranger) come from Quaternius (https://quaternius.com):
"Universal Base Characters" and the free part of "Modular Character Outfits - Fantasy". Both ship with
`License_Standard.txt`, which releases them under CC0 1.0 (public domain); no credit is required.
Everything else here is ours: the pose and rig to the game's 20 bones, the lighter copies for distance,
the tints, and all armour, helms, hats and shields (`src/game/armour.js`), which `src/game/bodyfit.js`
reshapes onto each body.

## Run

```
# unzip both packs into one folder, then
export QUATERNIUS=/path/to/that/folder
pip install numpy scipy pillow
npm install meshoptimizer                      # used by simplify.mjs
python3 build.py ../../public/models           # bodies, clothes, hair, textures
python3 fit.py ../../public/models ../../src/data/bodyfit.json
```

- `gl.py` reads the packs' glTF files; `glb2.py` writes ours.
- `quat.py` brings the T-pose down to the game's rest pose, curls the fingers and maps the weights onto the game's bones.
- `build.py` joins body and outfit, removes skin hidden under clothes, makes the lighter copies and writes the files.
  It uses the outfits from the pack's `Legacy/Exports` folder, which are the ones made for these bodies.
- `fit.py` measures the outline of the first sculpt (`look9a.glb`, which the armour was shaped on) and of each
  new body, so a breastplate made for one chest wraps another.
- `view.html` + `vshoot.cjs` render previews.
