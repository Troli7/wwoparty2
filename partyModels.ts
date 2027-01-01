import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

const loader = new GLTFLoader();
const cache = new Map<string, Promise<T.Group>>();

// Keep geometry and materials shared across seats. A stage may add its own
// temporary meshes to the returned anchor until the GLB is ready.
export function placeModel(parent: T.Object3D, name: string, width: number) {
  const anchor = new T.Group();
  parent.add(anchor);
  let pending = cache.get(name);
  if (!pending) {
    pending = loader.loadAsync("/models/" + name + ".glb").then(({ scene }) => {
      const bounds = new T.Box3().setFromObject(scene);
      const center = bounds.getCenter(new T.Vector3());
      const size = bounds.max.x - bounds.min.x;
      scene.scale.setScalar(1 / size);
      scene.position.set(-center.x, -bounds.min.y, -center.z).divideScalar(size);
      scene.traverse(o => {
        if (o instanceof T.Mesh) o.castShadow = o.receiveShadow = true;
      });
      return scene;
    });
    cache.set(name, pending);
  }
  pending.then(template => {
    const model = template.clone();
    model.scale.multiplyScalar(width);
    model.position.multiplyScalar(width);
    anchor.add(model);
    anchor.userData.loaded = true;
  }).catch(() => { anchor.userData.failed = true; });
  return anchor;
}
