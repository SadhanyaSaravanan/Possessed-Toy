import { InputHandler } from "./input.js";
import {
  ROOMS,
  drawRooms,
  getDoorwayAt,
  getRoomAt,
  isPositionBlocked,
} from "./rooms.js";
import {
  checkEncounter,
  createToy,
  drawToy,
  updateToy,
} from "./toy.js";
import { ObjectiveManager } from "./objectives.js";
import {
  drawAtmosphericEffects,
  drawDarkness,
  drawFlashlight,
  drawFlickeringLights,
} from "./atmosphere.js";
import { AudioManager } from "./audio.js";

const WIDTH = 960;
const HEIGHT = 540;
const TRACKING_DISTANCE = 175;
const TRACKING_TIME_TO_WIN = 12;
const MAX_HEALTH = 3;
const DAMAGE_FLASH_DURATION = 0.42;
const HIT_INVULNERABILITY_DURATION = 1.5;
const HUD_UPDATE_INTERVAL = 0.1;
const FOOTSTEP_RATES = Object.freeze([0.94, 1.04, 0.98]);
const PLAYER_START = { x: 280, y: 250 };
const LEVEL_TWO_TIME_LIMIT = 75;
const LEVEL_ONE_TRACKING_TIME = 3;

export class Game {
  constructor(canvas) {
    if (!(canvas instanceof HTMLCanvasElement)) {
      throw new TypeError("Game requires a canvas element.");
    }

    const context = canvas.getContext("2d");
    if (!context) {
      throw new Error("The browser could not create a 2D canvas context.");
    }

    this.canvas = canvas;
    this.context = context;
    this.canvas.width = WIDTH;
    this.canvas.height = HEIGHT;
    this.state = "ready";
    this.onStateChange = null;
    this.onHudUpdate = null;
    this.animationFrame = null;
    this.lastFrameTime = 0;
    this.hudUpdateTimer = 0;
    this.hasDrawn = false;
    this.elapsedTime = 0;
    this.trackingTime = 0;
    this.level = 1;
    this.timeRemaining = 0;
    this.score = 0;
    this.blockers = [];
    this.health = MAX_HEALTH;
    this.damageFlashTime = 0;
    this.invulnerabilityTime = 0;
    this.stepDistance = 0;
    this.stepVariation = 0;
    this.objectives = new ObjectiveManager();
    this.objectives.setLevel(1);
    this.audio = new AudioManager();
    this.input = new InputHandler(window);
    this.movementVector = { x: 0, y: 0 };
    this.player = {
      ...PLAYER_START,
      radius: 11,
      speed: 175,
      facingX: 0,
      facingY: -1,
      walkBlend: 0,
      moving: false,
    };
    this.toy = createToy({
      roomId: "living-room",
      x: 284,
      y: 128,
      difficulty: "training",
    });

    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handleBlur = this.handleBlur.bind(this);
    this.frame = this.frame.bind(this);
    this.resizeCanvas = this.resizeCanvas.bind(this);

    window.addEventListener("keydown", this.handleKeyDown);
    window.addEventListener("blur", this.handleBlur);
    window.addEventListener("resize", this.resizeCanvas);
    if (typeof ResizeObserver === "function") {
      this.resizeObserver = new ResizeObserver(this.resizeCanvas);
      this.resizeObserver.observe(this.canvas);
    }

    this.resizeCanvas();
  }

  start() {
    if (this.state === "playing") {
      return;
    }

    const restartLevelTwo =
      (this.state === "game-over" || this.state === "won") &&
      this.level === 2;
    if (restartLevelTwo) {
      this.reset();
      this.startLevelTwo();
      return;
    }

    if (
      this.state === "game-over" ||
      this.state === "won" ||
      this.state === "level-complete"
    ) {
      this.reset();
    }

    this.lastFrameTime = 0;
    this.setState("playing");
    this.audio.start();
    if (this.animationFrame === null) {
      this.animationFrame = window.requestAnimationFrame(this.frame);
    }
  }

  startLevelTwo() {
    this.level = 2;
    this.timeRemaining = LEVEL_TWO_TIME_LIMIT;
    this.trackingTime = 0;
    this.player.x = PLAYER_START.x;
    this.player.y = PLAYER_START.y;
    this.player.facingX = 0;
    this.player.facingY = -1;
    this.player.walkBlend = 0;
    this.player.moving = false;
    this.health = MAX_HEALTH;
    this.invulnerabilityTime = 0;
    this.damageFlashTime = 0;
    this.objectives.reset();
    this.objectives.setLevel(2);
    this.toy = createToy({ roomId: "bedroom", difficulty: "hard" });
    this.blockers = [
      { x: 390, y: 172, width: 28, height: 70, axis: "x", min: 375, max: 520, speed: 72, direction: 1 },
      { x: 680, y: 300, width: 72, height: 24, axis: "y", min: 298, max: 410, speed: 58, direction: 1 },
    ];
    this.lastFrameTime = 0;
    this.setState("playing");
    this.audio.start();
    if (this.animationFrame === null) {
      this.animationFrame = window.requestAnimationFrame(this.frame);
    }
  }

  pause() {
    if (this.state === "playing") {
      this.setState("paused");
      this.input.clear();
      this.player.moving = false;
      this.player.walkBlend = 0;
      this.audio.pause();
      this.draw();
    } else if (this.state === "paused") {
      this.start();
    }
  }

  returnToMenu() {
    if (
      this.state !== "paused" &&
      this.state !== "game-over" &&
      this.state !== "won"
    ) {
      return;
    }

    this.audio.pause();
    this.reset();
    this.setState("ready");
    this.draw();
  }

  setState(state) {
    if (this.state === state) {
      return;
    }

    const previousState = this.state;
    this.state = state;
    this.onStateChange?.(state, previousState);
  }

  getHudState() {
    const allCluesFound = this.objectives.allFound;
    const targetCount = this.objectives.targetCount;
    const progressMax =
      allCluesFound && this.level === 2
        ? TRACKING_TIME_TO_WIN
        : allCluesFound && this.level === 1
          ? LEVEL_ONE_TRACKING_TIME
          : targetCount;
    const progressValue =
      allCluesFound
        ? Number(this.trackingTime.toFixed(1))
        : this.objectives.foundCount;
    const timerText =
      this.level === 1
        ? "NO LIMIT"
        : `${Math.max(0, Math.ceil(this.timeRemaining))}s`;

    return {
      roomName: getRoomAt(this.player.x, this.player.y)?.name ?? "Hallway",
      toyRoomName: this.toy.visible ? ROOMS[this.toy.room] : "MISSING",
      health: this.health,
      maxHealth: MAX_HEALTH,
      level: this.level,
      score: this.score,
      timer: timerText,
      objective: this.objectives.getObjectiveText(
        this.trackingTime,
        TRACKING_DISTANCE,
        this.level === 1 ? LEVEL_ONE_TRACKING_TIME : TRACKING_TIME_TO_WIN,
      ),
      progressLabel: allCluesFound
        ? `TRACKING ${this.trackingTime.toFixed(1)}/${
            this.level === 1 ? LEVEL_ONE_TRACKING_TIME : TRACKING_TIME_TO_WIN
          }s`
        : `CLUES ${this.objectives.foundCount}/${targetCount}`,
      progressText: allCluesFound
        ? `${this.trackingTime.toFixed(1)} of ${
            this.level === 1 ? LEVEL_ONE_TRACKING_TIME : TRACKING_TIME_TO_WIN
          } seconds`
        : `${this.objectives.foundCount} of ${targetCount} clues found`,
      progressMax,
      progressValue,
      notification:
        this.objectives.notificationTime > 0
          ? this.objectives.notification
          : "",
    };
  }

  reset() {
    this.player.x = PLAYER_START.x;
    this.player.y = PLAYER_START.y;
    this.player.facingX = 0;
    this.player.facingY = -1;
    this.toy = createToy({ roomId: "bedroom", difficulty: "hard" });
    this.elapsedTime = 0;
    this.trackingTime = 0;
    this.level = 1;
    this.timeRemaining = 0;
    this.score = 0;
    this.blockers = [];
    this.hudUpdateTimer = HUD_UPDATE_INTERVAL;
    this.health = MAX_HEALTH;
    this.damageFlashTime = 0;
    this.invulnerabilityTime = 0;
    this.stepDistance = 0;
    this.stepVariation = 0;
    this.objectives.reset();
    this.objectives.setLevel(1);
    this.toy = createToy({
      roomId: "living-room",
      x: 284,
      y: 128,
      difficulty: "training",
    });
    this.input.clear();
    this.onHudUpdate?.(this.getHudState());
  }

  destroy() {
    if (this.animationFrame !== null) {
      window.cancelAnimationFrame(this.animationFrame);
      this.animationFrame = null;
    }

    window.removeEventListener("keydown", this.handleKeyDown);
    window.removeEventListener("blur", this.handleBlur);
    window.removeEventListener("resize", this.resizeCanvas);
    this.resizeObserver?.disconnect();
    this.input.destroy();
    this.audio.destroy();
  }

  resizeCanvas() {
    const bounds = this.canvas.getBoundingClientRect();
    if (bounds.width <= 0 || bounds.height <= 0) {
      return;
    }

    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    const pixelWidth = Math.max(
      WIDTH,
      Math.round(bounds.width * pixelRatio),
    );
    const pixelHeight = Math.max(
      HEIGHT,
      Math.round(bounds.height * pixelRatio),
    );
    const sizeChanged =
      this.canvas.width !== pixelWidth ||
      this.canvas.height !== pixelHeight;
    if (!sizeChanged && this.hasDrawn) {
      return;
    }

    if (sizeChanged) {
      this.canvas.width = pixelWidth;
      this.canvas.height = pixelHeight;
    }

    const scaleX = pixelWidth / WIDTH;
    const scaleY = pixelHeight / HEIGHT;
    this.context.setTransform(scaleX, 0, 0, scaleY, 0, 0);
    this.context.imageSmoothingEnabled = true;
    this.context.imageSmoothingQuality = "high";
    this.draw();
  }

  toggleAudio() {
    return this.audio.toggleMute();
  }

  handleKeyDown(event) {
    const key = event.key.toLowerCase();
    if (key === "p" || key === "escape") {
      if (event.cancelable) {
        event.preventDefault();
      }
      if (!event.repeat) {
        this.pause();
      }
      return;
    }

    if (
      key === "r" &&
      (this.state === "game-over" ||
        this.state === "won" ||
        this.state === "level-complete")
    ) {
      if (event.cancelable) {
        event.preventDefault();
      }
      if (!event.repeat) {
        this.start();
      }
    }
  }

  handleBlur() {
    this.input.clear();
    if (this.state === "playing") {
      this.pause();
    }
  }

  frame(timestamp) {
    this.animationFrame = null;
    if (this.state !== "playing") {
      this.draw();
      return;
    }

    const deltaTime = this.lastFrameTime
      ? Math.min((timestamp - this.lastFrameTime) / 1000, 0.05)
      : 0;
    this.lastFrameTime = timestamp;

    this.update(deltaTime);
    this.hudUpdateTimer -= deltaTime;
    if (this.hudUpdateTimer <= 0 || this.state !== "playing") {
      this.hudUpdateTimer = HUD_UPDATE_INTERVAL;
      this.onHudUpdate?.(this.getHudState());
    }
    this.draw();

    if (this.state === "playing") {
      this.animationFrame = window.requestAnimationFrame(this.frame);
    }
  }

  update(deltaTime) {
    this.elapsedTime += deltaTime;
    if (this.level === 2) {
      this.timeRemaining = Math.max(0, this.timeRemaining - deltaTime);
      this.updateBlockers(deltaTime);
    }
    this.damageFlashTime = Math.max(0, this.damageFlashTime - deltaTime);
    this.invulnerabilityTime = Math.max(0, this.invulnerabilityTime - deltaTime);
    this.updatePlayer(deltaTime);
    const foundClue = this.objectives.update(this.player, deltaTime);
    if (foundClue) {
      this.score += 500;
      this.audio.playEffect("collect", { volume: 0.78 });
      if (this.objectives.allFound) {
        this.audio.playEffect("toy", { volume: 0.9, rate: 0.78 });
      }
    }

    const previousToyRoom = this.toy.roomId;
    const toyWasVisible = this.toy.visible;
    updateToy(this.toy, deltaTime, this.player);
    if (this.level === 1 && this.toy.roomId !== "living-room") {
      this.toy.x = 284;
      this.toy.y = 128;
      this.toy.roomId = "living-room";
      this.toy.room = 0;
      this.toy.targetRoomId = "living-room";
      this.toy.targetRoom = 0;
      this.toy.visible = true;
      this.toy.chasing = false;
      this.toy.route = [];
      this.toy.travelling = false;
      this.toy.mode = "patrol";
    }
    if (!toyWasVisible && this.toy.visible) {
      this.audio.playEffect("toy", { volume: 0.82, rate: 0.72 });
    } else if (toyWasVisible && !this.toy.visible) {
      this.audio.playEffect("toy", { volume: 0.52, rate: 1.12 });
    } else if (previousToyRoom !== this.toy.roomId) {
      this.audio.playEffect("toy", { volume: 0.42, rate: 0.96 });
    }

    if (this.level === 2) {
      const caught = this.toy.encountered || checkEncounter(this.toy, this.player);
      if (caught && this.invulnerabilityTime === 0) {
        this.takeDamage();
      } else if (caught) {
        this.toy.encountered = false;
      }
    }

    const distance = Math.hypot(
      this.player.x - this.toy.x,
      this.player.y - this.toy.y,
    );

    if (
      this.objectives.allFound &&
      this.toy.visible &&
      distance <= TRACKING_DISTANCE
    ) {
      const requiredTime =
        this.level === 1 ? LEVEL_ONE_TRACKING_TIME : TRACKING_TIME_TO_WIN;
      this.trackingTime = Math.min(requiredTime, this.trackingTime + deltaTime);
    } else if (this.objectives.allFound) {
      this.trackingTime = Math.max(0, this.trackingTime - deltaTime * 0.55);
    } else {
      this.trackingTime = 0;
    }

    if (this.health === 0 || (this.level === 2 && this.timeRemaining === 0)) {
      this.setState("game-over");
      this.audio.pause();
    } else if (this.objectives.allFound) {
      const requiredTime =
        this.level === 1 ? LEVEL_ONE_TRACKING_TIME : TRACKING_TIME_TO_WIN;
      if (this.trackingTime >= requiredTime) {
        if (this.level === 1) {
          this.score += 1000;
          this.setState("level-complete");
        } else {
          this.score += 1000 + Math.ceil(this.timeRemaining) * 10;
          this.setState("won");
        }
        this.audio.pause();
      }
    }
  }

  takeDamage() {
    if (this.health === 0 || this.invulnerabilityTime > 0) {
      return;
    }

    this.health = Math.max(0, this.health - 1);
    this.score = Math.max(0, this.score - 250);
    this.damageFlashTime = DAMAGE_FLASH_DURATION;
    this.invulnerabilityTime = HIT_INVULNERABILITY_DURATION;
    this.audio.playEffect("toy", { volume: 0.92, rate: 1.12 });
    this.onHudUpdate?.(this.getHudState());

    if (this.health === 0) {
      this.toy.encountered = false;
      this.setState("game-over");
      this.audio.pause();
      return;
    }

    const deltaX = this.player.x - this.toy.x;
    const deltaY = this.player.y - this.toy.y;
    const distance = Math.hypot(deltaX, deltaY);
    let pushX = distance > 0 ? deltaX / distance : -this.player.facingX;
    let pushY = distance > 0 ? deltaY / distance : -this.player.facingY;
    const pushLength = Math.hypot(pushX, pushY);
    if (pushLength === 0) {
      pushY = 1;
    } else {
      pushX /= pushLength;
      pushY /= pushLength;
    }
    this.movePlayer(pushX * 28, pushY * 28);

    this.toy.encountered = false;
    this.toy.disappear();
  }

  updatePlayer(deltaTime) {
    if (!Number.isFinite(deltaTime) || deltaTime < 0) {
      throw new TypeError("Player updates require a valid deltaTime.");
    }

    deltaTime = Math.min(deltaTime, 0.05);
    const movement = this.input.getMovementVector(this.movementVector);
    const previousRoomId = getRoomAt(this.player.x, this.player.y)?.id;
    const startX = this.player.x;
    const startY = this.player.y;
    if (movement.x !== 0 || movement.y !== 0) {
      this.player.facingX = movement.x;
      this.player.facingY = movement.y;
    }
    this.movePlayer(
      movement.x * this.player.speed * deltaTime,
      movement.y * this.player.speed * deltaTime,
    );

    const distanceMoved = Math.hypot(
      this.player.x - startX,
      this.player.y - startY,
    );
    this.player.moving = distanceMoved > 0;
    const blendTarget = this.player.moving ? 1 : 0;
    const blendRate = 1 - Math.exp(-deltaTime * 10);
    this.player.walkBlend +=
      (blendTarget - this.player.walkBlend) * blendRate;
    if (distanceMoved > 0) {
      this.stepDistance += distanceMoved;
      if (this.stepDistance >= 42) {
        this.stepDistance %= 42;
        this.audio.playEffect("footstep", {
          volume: 0.48,
          rate: FOOTSTEP_RATES[this.stepVariation % FOOTSTEP_RATES.length],
        });
        this.stepVariation += 1;
      }
    }

    const currentRoomId = getRoomAt(this.player.x, this.player.y)?.id;
    if (previousRoomId && currentRoomId && previousRoomId !== currentRoomId) {
      this.audio.playEffect("door", { volume: 0.58, rate: 0.92 });
    }
  }

  movePlayer(deltaX, deltaY) {
    if (!Number.isFinite(deltaX) || !Number.isFinite(deltaY)) {
      throw new TypeError("Player movement requires finite deltas.");
    }

    const maximumStep = Math.max(1, this.player.radius / 4);
    const steps = Math.max(
      1,
      Math.ceil(Math.hypot(deltaX, deltaY) / maximumStep),
    );
    const stepX = deltaX / steps;
    const stepY = deltaY / steps;

    for (let step = 0; step < steps; step += 1) {
      const nextX = this.player.x + stepX;
      if (!this.isBlocked(nextX, this.player.y)) {
        this.player.x = nextX;
      }

      const nextY = this.player.y + stepY;
      if (!this.isBlocked(this.player.x, nextY)) {
        this.player.y = nextY;
      }
    }
  }

  updateBlockers(deltaTime) {
    for (const blocker of this.blockers) {
      const coordinate = blocker.axis === "x" ? "x" : "y";
      blocker[coordinate] += blocker.speed * blocker.direction * deltaTime;
      if (blocker[coordinate] >= blocker.max) {
        blocker[coordinate] = blocker.max;
        blocker.direction = -1;
      } else if (blocker[coordinate] <= blocker.min) {
        blocker[coordinate] = blocker.min;
        blocker.direction = 1;
      }
    }
  }

  isBlocked(x, y) {
    if (this.level === 1) {
      const room = getRoomAt(x, y);
      if (!room || room.id !== "living-room") {
        return true;
      }
    }
    if (isPositionBlocked(x, y, this.player.radius)) {
      return true;
    }

    for (const blocker of this.blockers) {
      const closestX = Math.max(
        blocker.x,
        Math.min(x, blocker.x + blocker.width),
      );
      const closestY = Math.max(
        blocker.y,
        Math.min(y, blocker.y + blocker.height),
      );
      const dx = x - closestX;
      const dy = y - closestY;
      if (dx * dx + dy * dy <= this.player.radius * this.player.radius) {
        return true;
      }
    }
    return false;
  }

  draw() {
    this.context.clearRect(0, 0, WIDTH, HEIGHT);
    drawRooms(this.context);
    this.drawBlockers();
    this.drawDoorwayFeedback();
    drawDarkness(this.context, this.player, this.elapsedTime, this.toy);
    drawFlickeringLights(this.context, this.elapsedTime);
    drawAtmosphericEffects(
      this.context,
      this.player,
      this.toy,
      this.elapsedTime,
    );
    this.objectives.drawPickups(this.context, this.elapsedTime);
    drawFlashlight(this.context, this.player, this.elapsedTime);
    this.drawPlayer();
    drawToy(this.context, this.toy, this.elapsedTime);
    this.drawDamageFlash();

    if (this.state !== "playing") {
      this.drawStateOverlay();
    }
    this.hasDrawn = true;
  }

  drawPlayer() {
    const context = this.context;
    context.save();
    if (
      this.invulnerabilityTime > 0 &&
      Math.floor(this.elapsedTime * 12) % 2 === 0
    ) {
      context.globalAlpha = 0.5;
    }
    context.translate(this.player.x, this.player.y);
    context.rotate(Math.atan2(this.player.facingY, this.player.facingX) + Math.PI / 2);

    const walkBlend = this.player.walkBlend ?? 0;
    const walkPhase =
      this.elapsedTime * (this.player.moving ? 9.5 : 2.15) +
      this.stepDistance * 0.08;
    const idleBob = Math.sin(walkPhase) * 0.35 * (1 - walkBlend);
    const walkingBob = Math.abs(Math.sin(walkPhase)) * 1.15 * walkBlend;
    const bodyBob = idleBob - walkingBob;
    const stride =
      Math.sin(walkPhase) * 3.2 * walkBlend;
    const armSwing =
      Math.sin(walkPhase) * 2.5 * walkBlend;
    const breathing =
      1 + Math.sin(this.elapsedTime * 2.1) * 0.012 * (1 - walkBlend);

    context.translate(0, bodyBob);
    context.scale(1.22 * breathing, 1.22);
    context.fillStyle = "rgb(0 0 0 / 46%)";
    context.beginPath();
    context.ellipse(0, 10 - bodyBob / 1.22, 8 - walkBlend * 0.4, 3, 0, 0, Math.PI * 2);
    context.fill();

    context.shadowColor = "rgb(222 190 139 / 55%)";
    context.shadowBlur = 12;
    context.fillStyle = "#76505a";
    context.beginPath();
    context.ellipse(0, 2, 6, 8, 0, 0, Math.PI * 2);
    context.fill();
    context.shadowBlur = 0;
    context.strokeStyle = "#c29a8c";
    context.lineWidth = 1.25;
    context.stroke();

    context.strokeStyle = "#171214";
    context.lineWidth = 3.5;
    context.lineCap = "round";
    context.beginPath();
    context.moveTo(-3, 6);
    context.lineTo(-4 - stride * 0.35, 11);
    context.moveTo(3, 6);
    context.lineTo(4 + stride * 0.35, 11);
    context.stroke();

    context.strokeStyle = "#c08b78";
    context.lineWidth = 2.5;
    context.beginPath();
    context.moveTo(-5, -1);
    context.lineTo(-9 - armSwing, 3);
    context.moveTo(5, -1);
    context.lineTo(9 + armSwing, 3);
    context.stroke();

    context.fillStyle = "#e0c3ad";
    context.beginPath();
    context.arc(0, -7, 5.5, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = "#f0d7bc";
    context.lineWidth = 1;
    context.stroke();
    context.fillStyle = "#24191b";
    context.beginPath();
    context.arc(0, -10, 5.5, Math.PI, Math.PI * 2);
    context.lineTo(5.5, -6);
    context.quadraticCurveTo(0, -9, -5.5, -6);
    context.fill();

    context.fillStyle = "#24191b";
    context.beginPath();
    context.arc(-2, -7, 0.8, 0, Math.PI * 2);
    context.arc(2, -7, 0.8, 0, Math.PI * 2);
    context.fill();

    context.fillStyle = "#f0ca82";
    context.beginPath();
    context.arc(0, -2, 1.6, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }

  drawDamageFlash() {
    if (this.damageFlashTime <= 0) {
      return;
    }

    const strength = this.damageFlashTime / DAMAGE_FLASH_DURATION;
    const context = this.context;
    context.save();
    context.globalAlpha = strength * 0.18;
    context.fillStyle = "#b51f2b";
    context.fillRect(0, 0, WIDTH, HEIGHT);
    context.globalAlpha = strength * 0.65;
    context.strokeStyle = "#ef4b55";
    context.lineWidth = 8;
    context.strokeRect(4, 4, WIDTH - 8, HEIGHT - 8);
    context.restore();
  }

  drawDoorwayFeedback() {
    if (this.level !== 2) {
      return;
    }

    const doorway = getDoorwayAt(
      this.player.x,
      this.player.y,
      this.player.radius + 16,
    );
    if (!doorway) {
      return;
    }

    const context = this.context;
    const pulse = 0.6 + (Math.sin(this.elapsedTime * 5) + 1) * 0.2;
    context.save();
    context.globalAlpha = pulse;
    context.shadowColor = "rgb(225 92 101 / 80%)";
    context.shadowBlur = 14;
    context.strokeStyle = "rgb(242 178 167 / 82%)";
    context.lineWidth = 2;
    context.strokeRect(
      doorway.x - 2,
      doorway.y - 2,
      doorway.width + 4,
      doorway.height + 4,
    );
    context.restore();
  }

  drawBlockers() {
    if (this.level !== 2) {
      return;
    }

    const context = this.context;
    for (const blocker of this.blockers) {
      context.save();
      context.shadowColor = "rgb(173 41 49 / 55%)";
      context.shadowBlur = 12;
      context.fillStyle = "#5a3034";
      context.fillRect(blocker.x, blocker.y, blocker.width, blocker.height);
      context.strokeStyle = "#a85a60";
      context.lineWidth = 2;
      context.strokeRect(
        blocker.x + 1,
        blocker.y + 1,
        blocker.width - 2,
        blocker.height - 2,
      );
      context.fillStyle = "rgb(231 190 178 / 55%)";
      for (
        let stripe = blocker.x + 8;
        stripe < blocker.x + blocker.width;
        stripe += 16
      ) {
        context.fillRect(stripe, blocker.y + 5, 3, blocker.height - 10);
      }
      context.restore();
    }
  }

  drawStateOverlay() {
    const context = this.context;
    context.save();
    context.fillStyle = "rgb(5 4 5 / 76%)";
    context.fillRect(46, 80, 868, 392);

    let heading = "";
    let message = "";
    if (this.state === "ready") {
      heading = "THE HOUSE IS WATCHING";
      message = "Find all three clues, then stay close to the toy to track it.";
    } else if (this.state === "paused") {
      heading = "PAUSED";
      message = "Choose Resume to continue or Main Menu to start over.";
    } else if (this.state === "game-over") {
      heading = "GAME OVER";
      message = "The possessed toy caught you. Choose Restart Game to try again.";
    } else if (this.state === "won") {
      heading = "VICTORY";
      message = "You tracked the possessed toy. Choose Restart Game to play again.";
    } else if (this.state === "level-complete") {
      heading = "LEVEL 1 COMPLETE";
      message = "You are ready. Continue to the timed Level 2 challenge.";
    }

    context.textAlign = "center";
    context.shadowColor = "rgb(193 43 53 / 55%)";
    context.shadowBlur = 24;
    context.fillStyle = "#eee2df";
    context.font = "700 30px Georgia, 'Times New Roman', serif";
    context.fillText(heading, WIDTH / 2, 258);
    context.shadowBlur = 0;
    context.fillStyle = "#c2b3b0";
    context.font = "14px 'Trebuchet MS', sans-serif";
    context.fillText(message, WIDTH / 2, 292);
    context.restore();
  }
}
