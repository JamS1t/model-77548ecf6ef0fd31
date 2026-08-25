import '@fontsource-variable/space-grotesk';
import '@fontsource-variable/inter';
import '@fontsource/ibm-plex-mono/400.css';
import '@fontsource/ibm-plex-mono/500.css';
import './styles.css';
import { createWorld } from './scene/world';
import { initUI } from './ui';

function boot(): void {
  const canvas = document.getElementById('gl') as HTMLCanvasElement;
  const world = createWorld(canvas);
  initUI(world);

  window.addEventListener('load', () => world.invalidate());
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => world.invalidate());
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}
