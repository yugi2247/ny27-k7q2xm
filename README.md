# A little New Year surprise for Chetu ❤️

A seven-part interactive animated story, built with React, Vite and Framer Motion.

## Run it on your computer
Needs Node.js 20.19+ or 22.12+.

    npm install
    npm run dev        # open the address it prints
    npm run build      # production build in dist/
    npm run preview    # check that build

To try it on your phone over the same Wi-Fi: `npm run dev -- --host`.

## Put it on GitHub Pages
1. Create an empty repository on github.com (no README).
2. In this folder:

       git init
       git add .
       git commit -m "A surprise for Chetu"
       git branch -M main
       git remote add origin https://github.com/YOUR-NAME/YOUR-REPO.git
       git push -u origin main

3. In the repository: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
4. Open the **Actions** tab. When "Deploy to GitHub Pages" turns green, the site is at
   `https://YOUR-NAME.github.io/YOUR-REPO/`. If it ran before step 3 and failed, press *Re-run all jobs*.

A Pages site is public to anyone with the link (and a free account needs a public repository).
Your photographs are not part of this project. The page asks search engines not to index it.

## Animation
Both characters play **Mixamo motion-capture clips** (`src/assets/clips.json`) on their own skeletons (`src/animations/clips.js`).
Clips used: Breathing Idle, Walking, Waving (one arm only: `Waving:L` / `Waving:R`), Reaching Out, Surprised, Victory Idle, Joyful Jump, and Praying trimmed to its first 2.4 s (`Praying@2.4`) for the kneeling proposal. Talking is included but unused.
The models are lowered every frame so their lowest foot touches the floor (see `drop()` in `clips.js`); jump clips use the lowest point of the whole clip instead.
To change or add one: download it from Mixamo (FBX Binary, *Without Skin*, 30 fps), put it in a folder and run
`node tools/convert.mjs <folder> src/assets/clips.json`, then use its name in `Stage.jsx` / `Him3D.jsx` / `Her3D.jsx`.
Eye contact and head turns are layered on top of the clips in code.

## The story
London night and packing, then a plane-window flight over the globe, landing at Chennai airport,
meeting her on the rooftop, the envelope and letter, the ring box and your question, then fireworks and the finale.
The journey is written as "how I'd get to you": it never claims you are really flying.
**The proposal wording in `story.js` is a draft** ("No distance has ever changed how I feel about you. Will you be mine?"). Replace it with your own words.

## Changing things
| What | Where |
|---|---|
| **Proposal words, answer buttons, packing list** | `src/content/story.js` |
| Letter text | `src/scenes/Letter.jsx` (`LINES`) |
| Other captions | `src/scenes/` |
| Faces | `src/components/characters/HerHead.jsx`, `HimHead.jsx` |
| Her outfit and poses | `Chetu.jsx`, `ChetuShoulder.jsx` |
| Flight route and cities | `src/components/Globe.jsx` (`FROM`, `TO`, `CITIES`) |
| Their 3D models | replace `src/assets/me.glb` / `her.glb` (Avaturn exports) |
| Her skin tone and gold jewellery | `dress()` in `components/characters/Her3D.jsx` |
| His gestures and walk | `components/characters/Him3D.jsx`, `animations/pose.js` |
| Camera moves | `CAMERA` in `src/components/Stage.jsx` |
| Music, ambience and sound effects | `src/animations/music.js` (`PLACES` = ambience per place, `FX` = effects) |
| Which clip plays when | `Stage.jsx` (`herPose` and his `pose`), clip names in `Him3D.jsx` / `Her3D.jsx` |
| Colours and layout | `src/styles/global.css` |

## Structure
    src/App.jsx           scene order and navigation
    src/scenes/           text, envelope and letter for each part
    src/components/       sky, garlands, rooftop, fireworks, hearts, controls, characters
    src/animations/       music, canvas loop, gaze and transition helpers
    src/styles/           page and character animation CSS
    src/components/Airliner.jsx   the side-view aeroplane (landing, parked)
    src/components/Places.jsx     London, airport and rooftop scenery
    src/assets/me.glb     the 3D avatar (Avaturn)
    public/assets/        favicon

## Checklist
- [x] Invitation, London night with packing, globe flight London to Chennai, landing at the airport
- [x] Ring box that opens, your own words, and her answer
- [x] Invitation with start button
- [x] Both characters animated: her blinking, smiling, hair and earrings; his 3D head turns, breathing and gestures
- [x] She appears looking over her shoulder (her photo's pose); tap to turn her around
- [x] He waves, walks in with the envelope, and offers it
- [x] Clickable envelope with heart seal, golden burst, typed letter (tap to show all)
- [x] She holds the letter to her heart; camera moves closer
- [x] Heart-shaped and round fireworks; tap the sky for more
- [x] Final message, replay, back/next, floating hearts on tap
- [x] One song (src/assets/song2.mp3, loops) with a mixer for song volume and surrounding-sound volume plus synthesised ambience (London wind and traffic, jet cabin, airport crowd and fly-past, Chennai crickets and distant crackers) and effects (footsteps, bell, chimes, fireworks booms, ring-box sparkle). All silent until a tap; one on/off and volume control
- [x] Real motion-capture animation (Mixamo): walking, waving, reaching, surprised, jumping for joy. Chetu reacts to each moment
- [x] Gold earrings, necklace, bangles and bindi on her 3D model (her saree only in the illustrated fallback)
- [x] Richer drawn scenery: London river and traffic trails, airport with a detailed airliner (gear, lights, engine spin, touchdown smoke), a parked plane, baggage tractor and tower beacon; flight window shade and altitude/speed readout; airliner marker on the globe; rooftop fairy lights and a kolam
- [x] He pulls a wheeled suitcase behind him by its extended handle
- [x] Confetti (party poppers and a paper shower) when she says yes, continuing into the celebration
- [x] Responsive pass: floor tall enough that the buttons sit below their feet, hangars scale on wide screens, landscape and small-phone layouts
- [x] Phone-first pass: checked at 320x568, 360x640, 375x667, 390x844, 412x915 and landscape; smaller UI on narrow phones, no pull-to-refresh bounce
- [x] GitHub Pages workflow with relative asset paths

## Known limitations
- **Backgrounds are drawn in code, not photographs** (no photo can be downloaded here, and photos would need licensing). They have depth, lighting, fog and landmarks, but they are illustrations.
- The sounds are synthesised, so they are impressions of wind, engines and crowds, not recordings. Drop real recordings into the project if you want exact ones.
- **Both are 3D Avaturn models**; their bodies move with Mixamo clips, but they have no facial controls, so neither can blink or smile.
- The kneeling proposal uses Mixamo's "Praying" clip with the ring box held in his hands; it is the nearest clip to a proposal, not a made-for-purpose one.
- Avaturn only offers its own clothes, so her **polka-dot dress comes from Avaturn, with gold bangles, earrings, necklace and a bindi added in code**. It is *not* her maroon saree: there is no silver border or pallu, and her face is only a loose likeness.
- The models have no facial controls, so neither can blink or smile.
- Her illustrated version (`Chetu.jsx`, `ChetuShoulder.jsx`) is still in the project and appears if 3D fails.
- His illustrated version (`Him.jsx`) appears if 3D cannot load.
- Publishing the site makes the model file downloadable. Check Avaturn's terms on credit and use.
- The globe is a simple drawn globe, not satellite imagery. The flight time (9 hours) is only a countdown for effect.
- Only he walks. She turns, moves her head and lifts her arms to hold the letter.
- On iPhone, the silent switch may mute the music.
- Tested in headless Chromium at phone, desktop and landscape sizes, not on a physical phone or Safari.
- Phone fix (v24): SafeCanvas rebuilds a lost WebGL view; textures shrink to 512 on touch devices.
- v25: Chetu's 3D view starts at landing; failed 3D views retry up to 3 times; lighter graphics on phones.
- v26: Chetu holds the letter from below; Back before the proposal stops the cheering/jump.
- v29: Chetu's necklace hangs as a soft U with a pendant bead; white shoes.
- v32: the letter now holds the full New Year letter, with pencil sketches in both margins of every paragraph (src/scenes/Letter.jsx, src/components/Doodle.jsx).
- v33: the ring box now rests in his cupped hands while he kneels.
- v34: the letter no longer fights manual scrolling, types faster and smoother, and the margin sketches are larger and stay beside their paragraph.
- v35: the letter is taller (less empty space above and below it).
- v36: the letter is wider on wide screens.
- v37: rolling credits on the last page (text in CREDITS, src/content/story.js).
- v38: credits end with the dedication from 'your lovely mama' and more lines from the letter.
- v39: Watch Our Story Again works on short wide screens (the nav bar no longer blocks taps); credits cover the letter in more depth.
- v40: removed the marigold garlands, brass lamps and kolam from the Chennai rooftop (a plain modern night-sky rooftop).
- v41: removed Chetu's bangles.
- v42: after the yes they turn to each other and kiss (Mixamo Kiss_1 for him, Kiss for her; src/animations/kiss.js sets timing and how close they stand).
- v43: kiss fixed: he no longer steps into her (the clip's own forward step is not used); they are placed face to face instead.
- v44: the boy's kiss uses his step-in and lean again (they start further apart so he meets her in the middle).
- v45: fixed the boy playing the cheer jump during the kiss scene (the cheer pose took priority over the kiss pose), so his kiss clip now plays.
- v46: kiss refined: he is drawn in front of her so his hands on her face and back stay visible, she answers by putting her hands on his chest, her head tilts up to him.
- v47: kiss rebuilt as a held embrace like the reference photo: his arms wrap her waist, her hands go up round his neck, faces together, held until the scene ends.
- v48: he now stands flat-footed in the kiss (legs kept in the idle pose); she rises onto her tiptoes to reach him.
- v49: the kiss was rebuilt on one shared timeline (eye contact, closing in, arms round neck and waist, faces meeting with opposite head tilts, held about 4 s, gentle separation, embrace kept).
- v50: ring box rests on his flat hands (no fingers through it); her feet no longer spin or bob during the kiss; his far arm hangs out of sight so only the arm round her waist shows.
- v51: she is drawn in front of him in the kiss: her face meets his, and her hands rest on his shoulders in front.
- v52: both faces visible from the side and meeting, bodies side by side (no overlap), her arm over his shoulder and his arm round her waist both showing.
- v53: back to the v50 kiss layout with only her hands adjusted (they come round onto his shoulder); new song, played at full volume, with the surrounding sounds kept low at the start.
- v54: the song's first 17 seconds are trimmed off.
- v55: his outfit is now a brown suede jacket over a cream tee, black baggy jeans and white sneakers (texture + legs re-made by tools/outfit_him.py; sleeves, cuffs and shoes added in Him3D.jsx).
- v56: kneeling knee rests on the ground; jacket sleeves are one skinned piece (smooth elbow); jeans are an even straight baggy leg.
- v57: her far hand rests on his far shoulder (kiss); confetti papers land and stay on the floor.
- v58: the 'moment' scene (she holds the letter while they stand closer) is removed; the letter goes straight to the proposal. To bring it back, add 'moment' between 'letter' and 'proposal' in SCENES (src/App.jsx).
- v59: her outfit is a maroon block-print long kurta (anarkali) with three-quarter sleeves and a printed dupatta (dress re-made by tools/outfit_her.py; sleeves and dupatta added in Her3D.jsx). The black patch on his sleeve is fixed.
- v61: her trousers are black baggy jeans (the white salwar is replaced).
- v62: jeans reach the shoes (no bare ankle), bindi removed, her shoes are white again.
- v63: jeans fill the gap under the kurta hem and reach down over the shoes (no bare skin).
- v64: her black jeans are a regular (slim) fit that stays inside the kurta; the baggy version is gone.
- v65: the sketches beside the letter move once drawn: the family dances, rain falls from the cloud, steam rises from the cup, hearts beat, sparkles twinkle, and so on (CSS in global.css, units in Doodle.jsx).
- v66: his sleeves use the same suede colour and grain as the jacket; her jeans end cleanly at the shoes (no black specks on the shoes).
- v67: his jacket sleeve is a single piece — the added sleeve starts hidden inside the tee's own sleeve with zero thickness and thickens smoothly down the forearm, so there is no ledge.
- v68: his sleeve uses the jacket's own fabric patch with a matched shade; her necklace and earrings removed.
- v69: his forearm sleeve now samples a clean patch of the jacket's own sleeve texture with matching fuzz (no streaks/specks) and fades in from zero thickness.
- v70: airport scene enhanced: glass-front terminal, jet bridges, hangars, floodlight masts, distant runway with flashing approach lights and PAPI, plus aircraft overhead with red/green/white nav lights (cruising, landing with beam, taking off).
- v71: London snow now lands on the pavement, rests a moment, then melts into wet spots with ripples; the pavement gets a wet sheen and puddles over time.
- v72: London is now a real 3D scene (src/components/env): instanced city with emissive windows, GPU rain streaks, planar-reflection wet ground with ripples, emissive lamps with light shafts, HDR bloom, split-tone colour grade, ACES tone mapping. Falls back to the old 2D London if WebGL2 is missing.
- v73: a road behind him with lit double-decker buses and cars passing in both lanes (instanced-style emissive windows, reflected in the wet ground).
- v74: realistic vehicles: bevelled clear-coat bus and car bodies, glazed lit windows with passengers, spinning hubbed wheels, lamps with road beams, contact shadows, subtle image-based lighting.
- v75: real GLB models: London double-decker bus and Lamborghini on the road (src/assets/models, shrunk with gltf-transform), and the real hard-shell trolley case replaces the drawn one (drawn one stays as fallback).
- v76: file size cut (models quantised and simplified, song re-encoded 155 to 112 kbps) so the single HTML preview loads again; deploy zip behaviour unchanged.
- v77: the vehicle and trolley-bag models now load through the same fetch-free loader as the characters, so the single-file preview works when fetch is blocked (v75/v76 went blank after Start in such previews).
- v78: the London bus is now red (London red paint) and the wheels of both the buses and the Lamborghini turn at the speed the vehicle moves. Wheels are cut out of the models and rolled about their own axles. The car model was slightly crooked, so it is squared up now.
- v79: vehicles pass less often (two buses and one car on a long loop, so there are long empty stretches of road).
- v80: the airport scene is now real 3D: your Air India plane (nav lights, strobes) parked at a gate, a second plane taxiing, a jet landing in the distance, a lit terminal, control tower, floodlights and runway lights, with glow and reflections on the wet apron. The airport diorama model was a bird's-eye map, so the terminal is drawn in code instead.
- v81: the two characters now have image-based lighting (soft environment reflections on skin, cloth and shoes) and real soft shadows cast on the ground from a key light, instead of only the drawn blob.
- v82: three upgrades. (1) the opening page is a real 3D Chennai rooftop at night (gopuram, skyline, twinkling fairy lights, drifting lanterns, big moon); (2) the flight window shows a real 3D globe with city lights, the glowing route and the Air India plane flying it; (3) every page after he lands in Chennai uses your airport pack (terminal, control tower, hangar, jet bridge, stairs, bus, trucks) with the parked and taxiing planes.
- v83: the first three pages rebuilt around the new downloads. Page 1 is the real London Eye (scanned model, re-lit for moonlight, ring of warm and colour-shifting bulbs, mirror river, city lights, slow push-in camera). Page 2 gets lamp posts down both kerbs (instanced), pavements, a lit shop-front terrace, the London taxi (TX4) and the Mini Cooper driving the road with spinning wheels, headlights and tail lights (the Lamborghini is gone). Page 3 now opens on the gate apron (Air India plane, terminal, stairs, lights), climbs out over a night map of London (made from the London 3D map download, which covers central London only), then the globe carries the route on to Chennai. Song playback has a Web Audio fallback if the browser refuses the `<audio>` element. 3D scenes are wrapped so a model that fails to load falls back to the plain background instead of blanking the page. Credits for the models roll in the finale.

### Notes on the new assets
- `london_eye`: a photogrammetry diorama of the Eye and the South Bank (daylight texture baked in), so the wheel is part of the scan, not a separate mesh. The night look is done in a shader; the bulb ring is added on top.
- `lti_tx4_london_taxi`: exported lying on its tail (Z up); it is stood upright in code. Wheels are separate meshes and roll with the vehicle.
- `mini_london.glb`: a Mini Cooper with a Union Jack roof (not a generic "London car").
- `london_uk`: a 3D map of central London (buildings and roads), not the UK, and 85 MB, so it is baked to a night-styled image (`src/assets/london-map.jpg`). Chennai is not on it, so page 3 is a full-screen night map of London with the glowing route flying off the east edge toward Chennai (the globe and the airport window were removed from this page).
- `airport_pack_total.glb`: one catalogue of separate pieces; the pack has no people, luggage trolleys or boarding gate pieces, so none were added.
- Models: CC BY 4.0 (Sketchfab). Credits are in `src/content/story.js`.
- v84: the 3D canvas now stays invisible (plain night gradient) until its models have loaded, instead of showing black; vehicle paint uses a real clear-coat and matte rubber tyres; the Eye's ragged scan edges fade into the dark.

### Photorealism: what the downloaded models can and cannot do
- London Eye: a photogrammetry scan with one baked daylight texture and no normal/roughness maps. The wheel reads well at night distance, but the surrounding scan is rough geometry; lighting cannot fix that. A clean modelled London Eye would be the real upgrade.
- Taxi and Mini: good, detailed source models (760k and 332k vertices) but they are reduced to roughly 24k and 70k vertices so the single-file build stays near 35 MB. Full detail is possible if the file size limit is relaxed (deploy the folder build rather than a single file).
- Airport pack: a stylised low-poly kit with flat palette colours; it will not look photographic at any lighting setting. A realistic airport kit would be needed.
- London map: extruded OpenStreetMap-style blocks, rendered as a night bird's-eye image (central London only).
- v83 (photorealism pass): the Eye scan is cropped to the wheel and its frame (the scanned riverside buildings looked like rubble up close) with the city skyline behind it, cable spokes and the bulb ring added, and the whole wheel kept in frame on phones. Taxi and Mini paint now has a clear lacquer coat, tyres are matte rubber, chrome is mirror-like, and the cab windows no longer glow orange. Honest limits: the airport pack is a stylised low-poly set (flat colours), and the London Eye is a photogrammetry scan; neither can be made photoreal by lighting alone.


## v85 notes
- Page 1: capsule lights and a glowing rim on the London Eye, plus six small lit hot-air balloons drifting behind it.
- Page 2: the taxi's scanned flat rim discs are replaced by built alloy wheels (spokes, lip, hub, brake disc) on the original tyres.
- Page 3: full-screen night map with the glowing route and plane.
- Page 4 (Chennai): the airport kit is re-lit: window glazing is lit, the tower has a sweeping beacon, vehicles have head/tail lamps and strobes, stairs/tunnel/hangar have LED strips and light pools, aircraft have nose lights and window strips. The kit's models are still the stylised low-poly originals; only their lighting changed.

## v86 notes
- Page 1: only the 32 capsules light the Eye; livelier water; balloons sail across the sky and climb.
- Page 2: city windows are anti-aliased (this was the flicker); camera moved to his right; he gets wet in the rain (darker, glossy, water beads).
- Page 3: slower flight (26 s) that ends exactly on the Chennai marker.
- Page 4: the earlier hand-built airport is back (`AirportClassic.jsx`) with stars; the low-poly pack airport (`AirportNight.jsx`) is kept in the repo but unused.
- Trolley: the telescopic handle is always drawn, so his hand visibly holds it.
- Song starts with the first touch anywhere on page 1. Page backgrounds are all night colours, so no orange flash between pages.

## v87 notes
- Black flashes on page 2: fixed shader maths that could produce invalid (NaN) pixels on some graphics chips (`pow` of a tiny negative number in the lamp-shaft and pavement shaders), which the bloom effect spread into full-screen black. Laptops with integrated graphics now also get the lighter rendering settings, and a lost graphics context is allowed to recover.
- Trolley: only the case's own handle is shown (the drawn stand-in handle is for the loading fallback only); the case is sized so its handle top meets his hand.
- Balloons drift about 3x slower.
- Page 4: more aircraft facing both ways.
- Story narration on every page now uses Playfair Display italic (`--story` in `global.css`).

## v88 notes
- Poetic rewrite of the captions and the proposal lines (`src/scenes/*.jsx`, `PROPOSAL` in `src/content/story.js`). The letter and the credits are unchanged.

## v89 notes
- Story font is now Lora italic (`--story` in `src/styles/global.css`; swap the `@fontsource` imports in `src/main.jsx` to change it).
- Trolley: stands/pulls well clear of his legs and is lifted when it leans so the wheels never go under the floor.
- Page 4: two new aircraft (`assets/models/voyager.glb`, the Union Jack private jet, and `assets/models/jet.glb`, a white airliner; textures were reduced to 512/1024 px WebP to keep the size down). Every aircraft now has port/starboard/tail lights, wing strobes, a belly beacon, lit cabin windows, a landing light with beam and a light pool on the apron; positions are measured from each model automatically.

### v90
- Suitcase no longer casts a rectangular shadow under itself; its body and wheels show fully.
- Page 4: extra small planes parked side by side, each with full lights.
- Page 2 flicker hardening: post-processing multisampling off (MSAA + HDR bloom is a common cause of black frames on some laptop GPUs) and render resolution capped at 1.25x.

### v91
- Sound: the page asks the song to play on load and the button reads "Sound on" straight away; the first touch completes it where the browser blocks autoplay.
- Suitcase: forced fully opaque, no shadow casting or receiving (removes the see-through, dark-banded lower half seen on some GPUs).
- Credits: the "3D models" card is removed; the roll now scrolls fully off the top of the screen and stays gone.

### v92
- Page 1 background is now your London Eye fireworks film (`src/assets/video/eye-fireworks.mp4`, re-encoded to 1024 px wide, no audio track, muted, looping, centred on the wheel). The 3D Eye scene is kept in the repo but unused.
- Page 4: the extra small planes moved forward so they show on either side of the boy, slightly dimmed so the white ones do not vanish into the lit terminal; all still have full lights.

### v93
- Page 1 background replaced with the new fireworks film (9 s loop, 1280 px, muted, no audio track).
- Contact shadows (`Blob.jsx`) now drawn by a tiny shader that fades to a round disc, with no texture. Some GPUs drew the old texture as a hard dark rectangle under the trolley and feet.

### v94
- Trolley: the earlier `bag.glb` had been over-simplified and had lost parts of the case (wheels, trim, handle pieces), which is why it looked cut off. It is now rebuilt from the original download (all 5 parts, 125k triangles, 512 px textures, 3.5 MB).

### v95
- Trolley left side: the character canvas was narrower than the case, so the WebGL canvas edge cut off the case's left part (and left wheels). The canvases are now wider (220% of the actor, still centred), so the whole case renders in every scene.
