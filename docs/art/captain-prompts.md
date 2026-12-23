# Captain portraits: image prompts

Prompts for an image model (Nano Banana / Gemini image) to make the three commander portraits. They are meant for the seat buttons in step 3 ("one big button per playing seat, in their colours", `docs/features/multiplayer.md`).

## Choices
- The style is described, not named after another game: the model would copy that game's characters.
- One lineup image first, then one portrait each with the lineup attached: this keeps the three in the same style.
- Each captain has a very different silhouette (ears, bubble helmet, antenna): on a phone the button is small, so outline and colour matter more than the face.
- Colours come from the game (`--you`, `--mika`, `--noa` in the solo page), given as words and as codes.
- No text in the image: the names go on the button in HTML.
- Flat background: the model cannot make true transparency.
- Colour to creature, first guess: cat yellow (Louis), octopus alien pink (Mika), robot blue (Noa). Still to decide with Mika and Noa.

## 1. Style block (paste at the top of every prompt)

```
Style: cute, chunky 3D cartoon characters in the style of soft vinyl toys, made for a cozy co-op space game. Very stylized proportions: a big round head about half the total height, a small rounded body, short limbs with simple rounded ends. Simple faces: two small black dot eyes, a tiny expressive mouth, no detailed features. Smooth matte materials (glossy only for glass and screens), rounded shapes, very few small details, clean readable silhouettes. Soft studio lighting from the front, with a gentle mint-green rim light from behind, like light from a hologram.

Shared outfit: every captain wears a padded white space flight suit (warm off-white, like a clean space station hull), with pale grey panel seams and deep teal trim at the collar, cuffs and belt. Each captain has their own colour on the shoulder pads, headgear details and a big round badge on the chest. The badge is a plain shape, no letters. The suit is adapted to each body, so they clearly belong to the same crew.

Background: one flat, solid deep teal colour (#062a30), no floor, no scenery, no gradient, only a small soft shadow under each character. Do not add any text, letters, numbers or logos anywhere in the image.
```

## 2. Lineup (16:9, make this first)

```
[style block]

Show three space captains standing side by side, full body, facing the viewer, roughly the same height, same lighting, evenly spaced, as a character lineup sheet. They are the three commanders of one small space station: a cat, an octopus-like alien and a robot.

Left, the cat captain (sunny golden yellow, #ffd35c): a round chubby cat with soft golden-yellow fur, big triangle ears poking through holes in a short rounded helmet, small whiskers, and a fluffy tail curling out of the back of the suit. Confident and cheerful, giving a thumbs up with one paw mitten.

Middle, the octopus alien captain (soft candy pink, #ff9fb8): a round pink alien with a big soft dome head inside a clear glass bubble helmet, wearing the top half of the flight suit like a vest. Six short curly tentacles come out below instead of legs, and two tentacles act as arms. Friendly and curious, waving with one tentacle and holding a small glowing mint-green hologram tablet with another.

Right, the robot captain (pale sky blue, #8fdcf5): a small rounded robot with a capsule-shaped head made of pale blue metal and a dark glass screen for a face, its two dot eyes and smile glowing softly on the screen. One short antenna on top ending in a small glowing blue bulb, little round bolts at the sides of the head. It wears the flight suit over a stubby robot body with short rounded legs. Calm and helpful, giving a small salute.
```

If the octopus comes out too big or scary, add: "the octopus alien is as cute and small as the others, rounded, no suckers visible, no sharp shapes."

## 3. One portrait per captain (1:1, attach the lineup image)

```
Use the attached lineup as the reference. Keep exactly the same style, proportions, outfit and colours.

[style block]

Show only the [cat / octopus alien / robot] captain from the lineup. Square image, head and upper body, centred, filling about 80% of the frame, with the headgear fully visible. Same pose and expression as in the lineup. It must stay clear and recognisable when shown very small, like a 64-pixel app icon.
```

For a "seat picked" version (for example the captain cheering), use the same prompt and change only the line about the pose.

## Check
Shrink the three portraits to 64 × 64 px, side by side, also in greyscale. If two look alike, change one trait in the lineup paragraph so their outlines differ, and regenerate.
