const KEY_DIRECTIONS = Object.freeze({
  ArrowUp: "up",
  KeyW: "up",
  arrowup: "up",
  w: "up",
  ArrowDown: "down",
  KeyS: "down",
  arrowdown: "down",
  s: "down",
  ArrowLeft: "left",
  KeyA: "left",
  arrowleft: "left",
  a: "left",
  ArrowRight: "right",
  KeyD: "right",
  arrowright: "right",
  d: "right",
});

const DIRECTIONS = new Set(["up", "down", "left", "right"]);

export class InputHandler {
  constructor(target = globalThis.window) {
    if (!target || typeof target.addEventListener !== "function") {
      throw new TypeError("InputHandler requires a keyboard event target.");
    }

    this.target = target;
    this.pressedKeys = new Set();
    this.touchDirections = new Set();
    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handleKeyUp = this.handleKeyUp.bind(this);
    this.handleBlur = this.clear.bind(this);

    this.target.addEventListener("keydown", this.handleKeyDown);
    this.target.addEventListener("keyup", this.handleKeyUp);
    this.target.addEventListener("blur", this.handleBlur);
  }

  handleKeyDown(event) {
    const key = this.getControlKey(event);
    if (!key) {
      return;
    }

    if (event.cancelable) {
      event.preventDefault();
    }
    if (!event.repeat) {
      this.pressedKeys.add(key);
    }
  }

  handleKeyUp(event) {
    const key = this.getControlKey(event);
    if (key) {
      if (event.cancelable) {
        event.preventDefault();
      }
      this.pressedKeys.delete(key);
    }
  }

  getControlKey(event) {
    if (event.code && KEY_DIRECTIONS[event.code]) {
      return event.code;
    }

    const key = event.key.toLowerCase();
    return KEY_DIRECTIONS[key] ? key : null;
  }

  isPressed(direction) {
    if (this.touchDirections.has(direction)) {
      return true;
    }

    for (const key of this.pressedKeys) {
      if (KEY_DIRECTIONS[key] === direction) {
        return true;
      }
    }
    return false;
  }

  setTouchDirection(direction, pressed) {
    if (!DIRECTIONS.has(direction)) {
      throw new RangeError(`Unknown movement direction: ${direction}`);
    }

    if (pressed) {
      this.touchDirections.add(direction);
    } else {
      this.touchDirections.delete(direction);
    }
  }

  getMovementVector(result = { x: 0, y: 0 }) {
    let x = Number(this.isPressed("right")) - Number(this.isPressed("left"));
    let y = Number(this.isPressed("down")) - Number(this.isPressed("up"));

    if (x !== 0 && y !== 0) {
      x *= Math.SQRT1_2;
      y *= Math.SQRT1_2;
    }

    result.x = x;
    result.y = y;
    return result;
  }

  clear() {
    this.pressedKeys.clear();
    this.touchDirections.clear();
  }

  destroy() {
    this.clear();
    this.target.removeEventListener("keydown", this.handleKeyDown);
    this.target.removeEventListener("keyup", this.handleKeyUp);
    this.target.removeEventListener("blur", this.handleBlur);
  }
}

export default InputHandler;