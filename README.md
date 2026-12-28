# Carmela, the calico helper cat

A 3D calico cat for Meta Quest 3. Open the site in the Quest's Browser and pick a mode:

- **Put her in my room**: she sits on your real floor. Point at the floor and pull the trigger (or pinch) and she walks there. Reach out to pet her.
- **Read the real cat's mind**: finds the real cat through the headset cameras and floats a thought bubble over her. Allow the camera when asked.
- **Step into her workshop**: the same cat in an inventor's garage. Point at the workbench or the couch and she jumps up.

On a phone or computer it is a 3D viewer. Drag to spin, pinch to zoom, tap to pet.

## Talking to her

Tap **Talk to Carmela** (or **Talk** in the headset) and speak. She keeps listening after each answer until you say bye or go quiet. **Voice** picks how she sounds: cat-like, woman, man, young or older.

Her voice (about 79 MB) and hearing (about 44 MB) download once and run on the device. Audio and camera frames are never sent anywhere.

On her own she knows the time, timers, math, jokes and moving around. For everything else she needs her brain:

1. [Deploy the brain to Cloudflare](https://deploy.workers.cloudflare.com/?url=https://github.com/danielrstrickland-cell/calico-helper-cat/tree/main/brain). It asks for a Claude API key and a passcode you make up.
2. On her page, open **Brain setup** and enter the link Cloudflare gives you and the passcode.

With the brain on, the words you said (as text) go to that server and to Claude. The key stays on the server.

## Life-size kit hangar

`hangar/` shows scanned model kits at full size. Add a GLB, OBJ, STL or PLY scan, set its real height, then:

- **Walk the hangar**: point at the floor and pull the trigger to move. The menu lifts you to chest or head level. Squeeze the grip to bring the menu back.
- **Stand it in my room**: shelf size, your height, or life size.

Added kits are saved in that browser only and are not uploaded. `Rigger 01` is an original design.

## Music visualizer

`visualizer/` is a MilkDrop-style light show with 335 presets. It follows music in the room through the microphone, a song file, or a built-in beat.

- **Surround me**: the visuals wrap around you.
- **Put it in my room**: they float over your real room, everywhere or as one orb (**Fill room**).
- **Carmela** dances to the beat, with six moves. She sits when the music stops.
- **Quality**: Auto starts at 4K and steps down only if the headset falls behind. You can also lock 4K or pick Light.
- Pull the trigger for the menu. **Soften flashes** is on by default. It reduces flashing but does not make this safe for people with photosensitive epilepsy.

## Files

| File | What it does |
| --- | --- |
| `index.html` | The cat, the workshop, the headset modes |
| `carmela.js` | Microphone, conversation, sounds, quick answers |
| `voice-worker.js` | Speech and hearing models |
| `ears/`, `phonemes.json` | Data for those models |
| `brain/` | Small server that asks Claude |
| `tracker.js` | Finds a cat in a camera frame, off the main thread |
| `visualizer/` | The visualizer, its preset list, and dancing Carmela |
| `tools/make-dancer.py` | Rebuilds the dancing Carmela after her model in `index.html` changes |
| `hangar/index.html` | The hangar and the kit viewer |
| `yolox_nano.onnx` | The detection model |

## Credits

[three.js](https://threejs.org) r128 (MIT), [onnxruntime-web](https://github.com/microsoft/onnxruntime) 1.20.1 (MIT), [Piper](https://github.com/rhasspy/piper) voice trained on LibriTTS-R (CC BY 4.0), [phonemizer.js](https://github.com/xenova/phonemizer.js) with eSpeak NG, [Moonshine Tiny](https://github.com/moonshine-ai/moonshine) (MIT), [Butterchurn](https://github.com/jberg/butterchurn) and its MilkDrop presets (MIT, presets by their named authors), [YOLOX-Nano](https://github.com/Megvii-BaseDetection/YOLOX) (Apache-2.0).

## The visualizer's listening lounge

`visualizer/lounge.js` builds the couch, coffee table, record wall and sound system around the listener, lit by the picture itself. On by default in "Surround me"; in "Put it in my room" the menu can add just the speakers; on the page, tap **Lounge** and drag to look around.

- A fast meter (separate from the one the picture uses) finds each kick. The woofers punch out, the cabinets shudder, a ring of light rolls across the floor, the cushions bounce and the drinks hop.
- Amp tubes follow the mids, tweeters the highs, the needles and platter move with the music.
- **Controllers thump** makes the Touch controllers buzz on each kick. **Quality: Light** turns off the floor reflections.
