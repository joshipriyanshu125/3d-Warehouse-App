interface SceneControls {
  zoomBy: (delta: number) => void;
}

let controls: SceneControls | null = null;

export function registerSceneControls(next: SceneControls | null) {
  controls = next;
}

export function zoomScene(delta: number) {
  controls?.zoomBy(delta);
}
