// Boot: load the levels, read the save and start the app on the title screen.

import { App, browserStorage } from "./ui/app";
import { bundledLevels } from "./ui/levels";

function requireElement<T extends HTMLElement>(id: string, type: { new (): T }): T {
  const node = document.getElementById(id);
  if (!(node instanceof type)) throw new Error(`#${id} is missing from index.html`);
  return node;
}

async function boot(): Promise<void> {
  const canvas = requireElement("game", HTMLCanvasElement);
  const uiRoot = requireElement("ui", HTMLDivElement);
  const { levels, errors } = bundledLevels();
  const app = new App(canvas, uiRoot, levels, browserStorage(), errors);
  if (__TEST_HOOKS__) {
    const dev = await import("./dev/hooks");
    dev.installTestHooks(app);
    dev.installDevOverlay(app);
    dev.installSpriteSheetPage();
  }
  app.start();
}

void boot();
