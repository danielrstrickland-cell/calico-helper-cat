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

## Files

| File | What it does |
| --- | --- |
| `index.html` | The cat, the workshop, the headset modes |
| `carmela.js` | Microphone, conversation, sounds, quick answers |
| `voice-worker.js` | Speech and hearing models |
| `ears/`, `phonemes.json` | Data for those models |
| `brain/` | Small server that asks Claude |
| `tracker.js` | Finds a cat in a camera frame, off the main thread |
| `hangar/index.html` | The hangar and the kit viewer |
| `yolox_nano.onnx` | The detection model |

## Credits

[three.js](https://threejs.org) r128 (MIT), [onnxruntime-web](https://github.com/microsoft/onnxruntime) 1.20.1 (MIT), [Piper](https://github.com/rhasspy/piper) voice trained on LibriTTS-R (CC BY 4.0), [phonemizer.js](https://github.com/xenova/phonemizer.js) with eSpeak NG, [Moonshine Tiny](https://github.com/moonshine-ai/moonshine) (MIT), [YOLOX-Nano](https://github.com/Megvii-BaseDetection/YOLOX) (Apache-2.0).
