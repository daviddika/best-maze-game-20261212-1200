// Keyboard and mouse input with latched per-frame presses, so fast
// taps between animation frames are never lost.

const KEYMAP = {
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  ShiftLeft: 'sprint', ShiftRight: 'sprint',
  Space: 'dash', Enter: 'confirm', NumpadEnter: 'confirm',
  KeyP: 'pause', Escape: 'pause',
  KeyM: 'mute', KeyH: 'help',
  Digit1: 'choice1', Digit2: 'choice2', Digit3: 'choice3', Digit4: 'choice4',
  Numpad1: 'choice1', Numpad2: 'choice2', Numpad3: 'choice3', Numpad4: 'choice4',
};

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.held = new Set();
    this.pressed = new Set();
    this.lastAxis = 'x';
    this.mouse = { x: 0, y: 0, down: false, clicked: false, clickX: 0, clickY: 0 };
    this.onAnyKey = null;

    window.addEventListener('keydown', (event) => {
      const action = KEYMAP[event.code];
      if (action) {
        event.preventDefault();
        if (!event.repeat) {
          this.pressed.add(action);
          if (action === 'left' || action === 'right') this.lastAxis = 'x';
          if (action === 'up' || action === 'down') this.lastAxis = 'y';
        }
        this.held.add(action);
      }
      if (this.onAnyKey) this.onAnyKey(event);
    });
    window.addEventListener('keyup', (event) => {
      const action = KEYMAP[event.code];
      if (action) this.held.delete(action);
    });
    window.addEventListener('blur', () => {
      this.held.clear();
      this.pressed.clear();
      this.mouse.down = false;
    });
    canvas.addEventListener('contextmenu', (event) => event.preventDefault());

    const toCanvas = (event) => {
      const rect = canvas.getBoundingClientRect();
      return {
        x: ((event.clientX - rect.left) / rect.width) * canvas.width,
        y: ((event.clientY - rect.top) / rect.height) * canvas.height,
      };
    };
    canvas.addEventListener('mousemove', (event) => {
      const pos = toCanvas(event);
      this.mouse.x = pos.x;
      this.mouse.y = pos.y;
    });
    canvas.addEventListener('mousedown', (event) => {
      const pos = toCanvas(event);
      this.mouse.down = true;
      this.mouse.clicked = true;
      this.mouse.clickX = pos.x;
      this.mouse.clickY = pos.y;
      this.mouse.x = pos.x;
      this.mouse.y = pos.y;
      if (this.onAnyKey) this.onAnyKey(event);
    });
    window.addEventListener('mouseup', () => {
      this.mouse.down = false;
    });
    canvas.addEventListener('touchstart', (event) => {
      const touch = event.changedTouches[0];
      if (!touch) return;
      const pos = toCanvas(touch);
      this.mouse.clicked = true;
      this.mouse.clickX = pos.x;
      this.mouse.clickY = pos.y;
      this.mouse.x = pos.x;
      this.mouse.y = pos.y;
      event.preventDefault();
    }, { passive: false });
  }

  axis() {
    const x = (this.held.has('right') ? 1 : 0) - (this.held.has('left') ? 1 : 0);
    const y = (this.held.has('down') ? 1 : 0) - (this.held.has('up') ? 1 : 0);
    return {
      x, y,
      prefer: this.lastAxis,
      sprint: this.held.has('sprint'),
      dash: this.pressed.has('dash'),
    };
  }

  wasPressed(action) {
    return this.pressed.has(action);
  }

  consumeClick() {
    if (!this.mouse.clicked) return null;
    this.mouse.clicked = false;
    return { x: this.mouse.clickX, y: this.mouse.clickY };
  }

  endFrame() {
    this.pressed.clear();
    this.mouse.clicked = false;
  }
}

export function pointInRect(x, y, rect) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}
