import { getRoomAt, hasClearPath } from "./rooms.js";

const CLUE_DEFINITIONS = Object.freeze([
  Object.freeze({
    id: "ribbon",
    name: "the doll's ribbon",
    roomId: "living-room",
    roomName: "Living Room",
    x: 284,
    y: 128,
    color: "#b54350",
    type: "ribbon",
    label: "RIBBON",
  }),
  Object.freeze({
    id: "note",
    name: "the torn nursery note",
    roomId: "bedroom",
    roomName: "Bedroom",
    x: 864,
    y: 239,
    color: "#c5a77e",
    type: "note",
    label: "NOTE",
  }),
  Object.freeze({
    id: "key",
    name: "the brass wind-up key",
    roomId: "basement",
    roomName: "Basement",
    x: 652,
    y: 390,
    color: "#d0ad67",
    type: "key",
    label: "KEY",
  }),
]);

export class ObjectiveManager {
  constructor() {
    this.reset();
  }

  reset() {
    this.items = CLUE_DEFINITIONS.map((clue) => ({
      ...clue,
      found: false,
      active: true,
    }));
    this.foundCount = 0;
    this.level = 1;
    this.targetCount = 1;
    this.notification = "";
    this.notificationTime = 0;
  }

  get allFound() {
    if (this.targetCount <= 0) {
      return false;
    }
    return (
      this.foundCount === this.targetCount &&
      this.items.filter((item) => item.active && item.found).length ===
        this.targetCount
    );
  }

  setLevel(level) {
    if (level !== 1 && level !== 2) {
      throw new RangeError(`Unknown objective level: ${level}`);
    }
    this.level = level;
    this.targetCount = level === 1 ? 1 : this.items.length;
    for (let index = 0; index < this.items.length; index += 1) {
      this.items[index].found = false;
      this.items[index].active = level === 2 || index === 0;
    }
    this.foundCount = 0;
    this.notification = "";
    this.notificationTime = 0;
  }

  update(player, deltaTime) {
    if (
      !player ||
      !Number.isFinite(player.x) ||
      !Number.isFinite(player.y) ||
      !Number.isFinite(deltaTime) ||
      deltaTime < 0
    ) {
      throw new TypeError("Objective updates require a player position and valid deltaTime.");
    }

    this.notificationTime = Math.max(0, this.notificationTime - deltaTime);
    if (this.notificationTime === 0) {
      this.notification = "";
    }

    const room = getRoomAt(player.x, player.y);
    for (const item of this.items) {
      if (!item.active || item.found || room?.id !== item.roomId) {
        continue;
      }

      const pickupDistance = Math.hypot(player.x - item.x, player.y - item.y);
      if (
        pickupDistance > (player.radius ?? 11) + 12 ||
        !hasClearPath(player.x, player.y, item.x, item.y)
      ) {
        continue;
      }

      item.found = true;
      this.foundCount += 1;
      this.notification = `FOUND: ${item.name.toUpperCase()}`;
      this.notificationTime = 2.8;
      if (this.allFound) {
        this.notification = `FOUND: ${item.name.toUpperCase()} - OBJECTIVE COMPLETE`;
      }
      return item;
    }

    return null;
  }

  getObjectiveText(trackingTime, trackingDistance, trackingDuration) {
    const nextClue = this.items.find((item) => item.active && !item.found);
    if (nextClue) {
      const remaining = this.targetCount - this.foundCount;
      return `Find ${nextClue.name} in the ${nextClue.roomName} — ${remaining} ${
        remaining === 1 ? "clue" : "clues"
      } remaining`;
    }

    return `Stay within ${trackingDistance} px of the toy to track it (${trackingTime.toFixed(1)}/${trackingDuration}s)`;
  }

  drawPickups(context, elapsedTime) {
    for (let index = 0; index < this.items.length; index += 1) {
      const item = this.items[index];
      if (item.active && !item.found) {
        drawPickup(context, item, elapsedTime, index);
      }
    }
  }
}

function drawPickup(context, item, elapsedTime, index) {
  const bob = Math.sin(elapsedTime * 3 + index * 1.7) * 2;
  const pulse = 0.88 + (Math.sin(elapsedTime * 4.2 + index) + 1) * 0.06;
  const x = item.x;
  const y = item.y + bob;

  context.save();
  const glow = context.createRadialGradient(x, y, 2, x, y, 24 * pulse);
  glow.addColorStop(0, `${item.color}66`);
  glow.addColorStop(1, `${item.color}00`);
  context.fillStyle = glow;
  context.beginPath();
  context.arc(x, y, 24, 0, Math.PI * 2);
  context.fill();

  context.fillStyle = "rgb(0 0 0 / 55%)";
  context.beginPath();
  context.ellipse(x, y + 10, 10, 3, 0, 0, Math.PI * 2);
  context.fill();

  if (item.type === "ribbon") {
    drawRibbon(context, x, y, item.color);
  } else if (item.type === "note") {
    drawNote(context, x, y, item.color);
  } else {
    drawKey(context, x, y, item.color);
  }

  context.fillStyle = "rgb(5 4 5 / 78%)";
  context.fillRect(x - 20, y + 12, 40, 11);
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.font = "600 7px 'Trebuchet MS', sans-serif";
  context.fillStyle = "#e7d8ce";
  context.fillText(item.label, x, y + 17.5);
  context.restore();
}

function drawRibbon(context, x, y, color) {
  context.save();
  context.shadowColor = color;
  context.shadowBlur = 10;
  context.fillStyle = color;
  context.strokeStyle = "#f0b4a8";
  context.lineWidth = 1;
  context.beginPath();
  context.moveTo(x, y - 2);
  context.lineTo(x - 10, y - 9);
  context.lineTo(x - 9, y + 1);
  context.lineTo(x - 1, y + 2);
  context.lineTo(x + 9, y - 9);
  context.lineTo(x + 10, y + 1);
  context.lineTo(x + 1, y + 2);
  context.closePath();
  context.fill();
  context.stroke();
  context.fillStyle = "#e6b3a5";
  context.beginPath();
  context.arc(x, y, 2.5, 0, Math.PI * 2);
  context.fill();
  context.restore();
}

function drawNote(context, x, y, color) {
  context.save();
  context.shadowColor = color;
  context.shadowBlur = 8;
  context.fillStyle = "#57483f";
  context.fillRect(x - 8, y - 11, 16, 21);
  context.fillStyle = "#d5c19e";
  context.fillRect(x - 7, y - 10, 14, 19);
  context.fillStyle = "#8b7662";
  context.beginPath();
  context.moveTo(x + 2, y - 10);
  context.lineTo(x + 7, y - 5);
  context.lineTo(x + 2, y - 5);
  context.closePath();
  context.fill();
  context.strokeStyle = "rgb(73 54 48 / 70%)";
  context.lineWidth = 1;
  for (const lineY of [y - 2, y + 2, y + 6]) {
    context.beginPath();
    context.moveTo(x - 4, lineY);
    context.lineTo(x + 3, lineY);
    context.stroke();
  }
  context.restore();
}

function drawKey(context, x, y, color) {
  context.save();
  context.shadowColor = color;
  context.shadowBlur = 10;
  context.strokeStyle = color;
  context.lineWidth = 3;
  context.beginPath();
  context.arc(x - 4, y - 4, 5, 0, Math.PI * 2);
  context.moveTo(x + 1, y - 1);
  context.lineTo(x + 10, y + 8);
  context.lineTo(x + 7, y + 10);
  context.moveTo(x + 5, y + 4);
  context.lineTo(x + 8, y + 1);
  context.stroke();
  context.restore();
}
