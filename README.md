# Calico helper cat

A 3D calico cat for Meta Quest 3. Open the site in the Quest's Browser and pick a mode:

- **Put her in my room**: she sits on your real floor. Point at the floor and pull the trigger (or pinch) and she walks there. Reach out to pet her.
- **Read the real cat's mind**: finds the real cat through the headset cameras and floats a thought bubble over her. Allow the camera when asked.
- **Step into her workshop**: the same cat in an inventor's garage. Point at the workbench or the couch and she jumps up.

On a phone or computer it is a 3D viewer. Drag to spin, pinch to zoom, tap to pet.

Replies are samples for now. Camera frames are processed on the headset and are not sent anywhere.

## Life-size kit hangar

`hangar/` shows scanned model kits at full size. Add a GLB, OBJ, STL or PLY scan, set its real height, then:

- **Walk the hangar**: point at the floor and pull the trigger to move. The menu lifts you to chest or head level. Squeeze the grip to bring the menu back.
- **Stand it in my room**: shelf size, your height, or life size.

Added kits are saved in that browser only and are not uploaded. `Rigger 01` is an original design.

## Files

| File | What it does |
| --- | --- |
| `index.html` | The cat, the workshop, the headset modes |
| `tracker.js` | Finds a cat in a camera frame, off the main thread |
| `hangar/index.html` | The hangar and the kit viewer |
| `yolox_nano.onnx` | The detection model |

## Credits

[three.js](https://threejs.org) r128 (MIT), [onnxruntime-web](https://github.com/microsoft/onnxruntime) 1.20.1 (MIT), [YOLOX-Nano](https://github.com/Megvii-BaseDetection/YOLOX) (Apache-2.0).
