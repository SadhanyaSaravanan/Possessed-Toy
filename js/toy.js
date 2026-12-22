import {
  ROOM_DATA,
  canTravelBetweenRooms,
  getConnectedRooms,
  getExit,
  getRoomAt,
  getRoomById,
  hasClearPath,
  isPositionBlocked,
} from "./rooms.js";

const PATROL_SPEED = 54;
const CHASE_SPEED = 84;
const CHASE_DISTANCE = 235;
const CHASE_RELEASE_DISTANCE = 355;
const CHASE_MEMORY_DURATION = 2.5;
const SAFE_REAPPEAR_DISTANCE = 130;
const PATH_CELL_SIZE = 16;
const DEFAULT_TOY_RADIUS = 12;
const PATH_COLUMNS = Math.floor(960 / PATH_CELL_SIZE);
const PATH_ROWS = Math.ceil(540 / PATH_CELL_SIZE);
const PATH_CELL_COUNT = PATH_COLUMNS * PATH_ROWS;
const PATH_DIRECTIONS = Object.freeze([
  Object.freeze([-1, 0]),
  Object.freeze([1, 0]),
  Object.freeze([0, -1]),
  Object.freeze([0, 1]),
]);
// Searches are synchronous, so the pathfinder can reuse these scratch buffers.
const PATH_PREVIOUS = new Int32Array(PATH_CELL_COUNT);
const PATH_QUEUE = new Int32Array(PATH_CELL_COUNT);
const WALKABLE_CELLS = new Uint8Array(PATH_CELL_COUNT);

const STARTING_POINTS = {
  "living-room": { x: 280, y: 238 },
  hallway: { x: 575, y: 430 },
  bedroom: { x: 850, y: 245 },
  kitchen: { x: 290, y: 300 },
  basement: { x: 880, y: 300 },
};

function randomBetween(min, max) {
  return min + Math.random() * (max - min);
}

function findRoute(startRoomId, destinationRoomId) {
  if (!getRoomById(startRoomId) || !getRoomById(destinationRoomId)) {
    return [];
  }

  const queue = [[startRoomId]];
  const visited = new Set([startRoomId]);

  while (queue.length > 0) {
    const route = queue.shift();
    const currentRoomId = route[route.length - 1];
    if (currentRoomId === destinationRoomId) {
      return route;
    }

    for (const nextRoomId of getConnectedRooms(currentRoomId)) {
      if (!visited.has(nextRoomId)) {
        visited.add(nextRoomId);
        queue.push([...route, nextRoomId]);
      }
    }
  }

  return [];
}

function getPlayerRoomId(player) {
  if (!player || !Number.isFinite(player.x) || !Number.isFinite(player.y)) {
    return null;
  }

  const room = getRoomAt(player.x, player.y);
  if (room) {
    return room.id;
  }

  if (typeof player.roomId === "string" && getRoomById(player.roomId)) {
    return player.roomId;
  }

  if (Number.isInteger(player.room) && ROOM_DATA[player.room]) {
    return ROOM_DATA[player.room].id;
  }

  return null;
}

function isCircleBlocked(x, y, radius) {
  return isPositionBlocked(x, y, radius);
}

// Default-radius searches share this precomputed walkability grid.
for (let row = 0; row < PATH_ROWS; row += 1) {
  for (let column = 0; column < PATH_COLUMNS; column += 1) {
    const cellIndex = row * PATH_COLUMNS + column;
    const cellX = column * PATH_CELL_SIZE + PATH_CELL_SIZE / 2;
    const cellY = row * PATH_CELL_SIZE + PATH_CELL_SIZE / 2;
    WALKABLE_CELLS[cellIndex] = isCircleBlocked(
      cellX,
      cellY,
      DEFAULT_TOY_RADIUS,
    )
      ? 0
      : 1;
  }
}

function findNearestWalkableCell(x, y, radius) {
  let nearest = -1;
  let nearestDistance = Infinity;
  const useDefaultGrid = radius === DEFAULT_TOY_RADIUS;

  for (let row = 0; row < PATH_ROWS; row += 1) {
    for (let column = 0; column < PATH_COLUMNS; column += 1) {
      const cellX = column * PATH_CELL_SIZE + PATH_CELL_SIZE / 2;
      const cellY = row * PATH_CELL_SIZE + PATH_CELL_SIZE / 2;
      const cellIndex = row * PATH_COLUMNS + column;
      if (
        useDefaultGrid
          ? WALKABLE_CELLS[cellIndex] === 0
          : isCircleBlocked(cellX, cellY, radius)
      ) {
        continue;
      }

      const distance = (cellX - x) ** 2 + (cellY - y) ** 2;
      if (distance < nearestDistance) {
        nearest = cellIndex;
        nearestDistance = distance;
      }
    }
  }

  return nearest;
}

function findWalkablePath(startX, startY, targetX, targetY, radius) {
  const start = findNearestWalkableCell(startX, startY, radius);
  const goal = findNearestWalkableCell(targetX, targetY, radius);
  if (start < 0 || goal < 0) {
    return [];
  }

  const useDefaultGrid = radius === DEFAULT_TOY_RADIUS;
  PATH_PREVIOUS.fill(-2);
  let queueStart = 0;
  let queueEnd = 0;
  PATH_QUEUE[queueEnd++] = start;
  PATH_PREVIOUS[start] = -1;

  while (queueStart < queueEnd && PATH_PREVIOUS[goal] === -2) {
    const current = PATH_QUEUE[queueStart++];
    const column = current % PATH_COLUMNS;
    const row = Math.floor(current / PATH_COLUMNS);

    for (
      let directionIndex = 0;
      directionIndex < PATH_DIRECTIONS.length;
      directionIndex += 1
    ) {
      const direction = PATH_DIRECTIONS[directionIndex];
      const nextColumn = column + direction[0];
      const nextRow = row + direction[1];
      if (
        nextColumn < 0 ||
        nextColumn >= PATH_COLUMNS ||
        nextRow < 0 ||
        nextRow >= PATH_ROWS
      ) {
        continue;
      }

      const next = nextRow * PATH_COLUMNS + nextColumn;
      if (PATH_PREVIOUS[next] !== -2) {
        continue;
      }

      if (useDefaultGrid) {
        if (WALKABLE_CELLS[next] === 0) {
          continue;
        }
      } else {
        const nextX = nextColumn * PATH_CELL_SIZE + PATH_CELL_SIZE / 2;
        const nextY = nextRow * PATH_CELL_SIZE + PATH_CELL_SIZE / 2;
        if (isCircleBlocked(nextX, nextY, radius)) {
          continue;
        }
      }

      PATH_PREVIOUS[next] = current;
      PATH_QUEUE[queueEnd++] = next;
    }
  }

  if (PATH_PREVIOUS[goal] === -2) {
    return [];
  }

  const cells = [];
  for (
    let current = goal;
    current !== start;
    current = PATH_PREVIOUS[current]
  ) {
    cells.push(current);
  }
  cells.reverse();

  const path = [];
  for (const cell of cells) {
    path.push({
      x: (cell % PATH_COLUMNS) * PATH_CELL_SIZE + PATH_CELL_SIZE / 2,
      y:
        Math.floor(cell / PATH_COLUMNS) * PATH_CELL_SIZE +
        PATH_CELL_SIZE / 2,
    });
  }
  if (!isCircleBlocked(targetX, targetY, radius)) {
    path.push({ x: targetX, y: targetY });
  }
  return path;
}

export class PossessedToy {
  constructor(options = {}) {
    if (!options || typeof options !== "object") {
      throw new TypeError("PossessedToy options must be an object.");
    }

    if (
      options.difficulty !== undefined &&
      options.difficulty !== "training" &&
      options.difficulty !== "hard"
    ) {
      throw new TypeError("Toy difficulty must be 'training' or 'hard'.");
    }

    let startingRoomId = "bedroom";
    if (options.roomId !== undefined) {
      if (typeof options.roomId !== "string") {
        throw new TypeError("Toy roomId must be a room ID string.");
      }
      startingRoomId = options.roomId;
    } else if (options.room !== undefined) {
      if (!Number.isInteger(options.room) || !ROOM_DATA[options.room]) {
        throw new RangeError(`Unknown starting room index: ${options.room}`);
      }
      startingRoomId = ROOM_DATA[options.room].id;
    }
    const startingRoom = getRoomById(startingRoomId);
    if (!startingRoom) {
      throw new RangeError(`Unknown starting room: ${startingRoomId}`);
    }

    const defaultPoint = STARTING_POINTS[startingRoomId];
    this.x = options.x ?? defaultPoint.x;
    this.y = options.y ?? defaultPoint.y;
    this.radius = options.radius ?? DEFAULT_TOY_RADIUS;
    if (![this.x, this.y, this.radius].every(Number.isFinite) || this.radius <= 0) {
      throw new TypeError("Toy position and radius must be finite; radius must be positive.");
    }

    if (isCircleBlocked(this.x, this.y, this.radius)) {
      throw new RangeError("The toy's starting position is inside a wall or obstacle.");
    }

    this.roomId = startingRoom.id;
    this.room = startingRoom.index;
    this.targetRoomId = startingRoom.id;
    this.targetRoom = startingRoom.index;
    this.targetX = this.x;
    this.targetY = this.y;
    this.travelling = false;
    this.stuckTime = 0;
    this.visible = true;
    this.mode = "patrol";
    this.encountered = false;
    this.elapsedTime = 0;
    this.appearFlash = 0;
    this.disappearIn = randomBetween(9, 15);
    this.hiddenFor = 0;
    this.chasing = false;
    this.chaseMemory = 0;
    this.difficulty = options.difficulty ?? "hard";
    this.detectionTime = 0;
    this.lastKnownPlayer = null;
    this.route = [];
    this.routeIndex = 0;
    this.routeDestination = null;
    this.lastRoomId = null;
    this.targetKind = "point";
    this.movementPath = [];
    this.pathRefreshTime = 0;
    this.pathGoalX = this.x;
    this.pathGoalY = this.y;
    this.waitTime = randomBetween(0.5, 1.2);
    this.velocityX = 0;
    this.velocityY = 0;
    this.chooseWanderPoint();
  }

  update(deltaTime, player = null) {
    if (!Number.isFinite(deltaTime) || deltaTime < 0) {
      throw new TypeError("Toy update deltaTime must be a non-negative number.");
    }
    if (this.encountered) {
      return this;
    }

    const step = Math.min(deltaTime, 0.05);
    this.elapsedTime += step;
    this.appearFlash = Math.max(0, this.appearFlash - step);

    if (!this.visible) {
      this.hiddenFor -= step;
      if (this.hiddenFor <= 0) {
        this.reappear(player);
      }
      return this;
    }

    this.updateChase(player, step);
    if (this.chasing) {
      this.updateChaseMovement(step, player);
    } else {
      this.disappearIn -= step;
      if (this.disappearIn <= 0) {
        this.disappear();
        return this;
      }
      this.updatePatrolMovement(step);
    }

    if (checkEncounter(this, player)) {
      this.encountered = true;
      this.mode = "caught";
    }

    return this;
  }

  updateChase(player, deltaTime) {
    const playerRoomId = getPlayerRoomId(player);
    if (!playerRoomId) {
      if (this.chasing) {
        this.endChase();
      } else if (this.mode !== "hidden") {
        this.mode = "patrol";
      }
      return;
    }

    const distance = Math.hypot(player.x - this.x, player.y - this.y);
    const chaseDistance =
      this.difficulty === "training" ? 190 : CHASE_DISTANCE;
    const detectionLimit =
      this.chasing ? CHASE_RELEASE_DISTANCE : chaseDistance;
    const playerHasOpenLine =
      hasClearPath(this.x, this.y, player.x, player.y);
    const canSeePlayer =
      distance <= detectionLimit &&
      playerHasOpenLine &&
      (this.roomId === playerRoomId ||
        canTravelBetweenRooms(this.roomId, playerRoomId));

    if (canSeePlayer) {
      this.detectionTime = Math.min(
        this.difficulty === "training" ? 0.35 : 0.22,
        this.detectionTime + deltaTime,
      );
      if (
        this.chasing ||
        this.detectionTime >=
          (this.difficulty === "training" ? 0.35 : 0.22)
      ) {
        this.chasing = true;
        this.chaseMemory =
          this.difficulty === "training"
            ? CHASE_MEMORY_DURATION * 0.8
            : CHASE_MEMORY_DURATION;
      }
      if (!this.lastKnownPlayer) {
        this.lastKnownPlayer = { x: player.x, y: player.y, roomId: playerRoomId };
      } else {
        this.lastKnownPlayer.x = player.x;
        this.lastKnownPlayer.y = player.y;
        this.lastKnownPlayer.roomId = playerRoomId;
      }
    } else if (this.chasing) {
      this.detectionTime = 0;
      this.chaseMemory = Math.max(0, this.chaseMemory - deltaTime);
      if (distance >= CHASE_RELEASE_DISTANCE || this.chaseMemory === 0) {
        this.endChase();
        return;
      }
    } else {
      this.detectionTime = Math.max(0, this.detectionTime - deltaTime * 1.5);
    }

    if (!this.chasing) {
      this.mode = "patrol";
      return;
    }

    const targetRoomId = canSeePlayer
      ? playerRoomId
      : this.lastKnownPlayer?.roomId;
    if (!targetRoomId) {
      this.endChase();
      return;
    }

    if (targetRoomId !== this.roomId) {
      if (this.routeDestination !== targetRoomId || !this.travelling) {
        this.beginRoute(targetRoomId);
      }
      this.mode = "chase";
      return;
    }

    if (canSeePlayer) {
      if (this.targetKind !== "player" || this.targetRoomId !== targetRoomId) {
        this.route = [];
        this.routeIndex = 0;
        this.routeDestination = null;
        this.movementPath = [];
        this.pathRefreshTime = 0;
      }
      this.routeDestination = targetRoomId;
      this.travelling = false;
      this.targetKind = "player";
      this.targetRoomId = targetRoomId;
      this.targetRoom = getRoomById(targetRoomId).index;
      this.targetX = player.x;
      this.targetY = player.y;
    } else if (this.targetKind !== "last-known") {
      const lastKnown = this.lastKnownPlayer;
      this.route = [];
      this.routeIndex = 0;
      this.routeDestination = targetRoomId;
      this.travelling = false;
      this.setMovementTarget(lastKnown.x, lastKnown.y, "last-known");
      this.targetRoomId = targetRoomId;
      this.targetRoom = getRoomById(targetRoomId).index;
    }

    this.mode = "chase";
  }

  endChase() {
    this.chasing = false;
    this.chaseMemory = 0;
    this.detectionTime = 0;
    this.velocityX = 0;
    this.velocityY = 0;
    this.lastKnownPlayer = null;
    this.route = [];
    this.routeIndex = 0;
    this.routeDestination = null;
    this.travelling = false;
    this.targetKind = "point";
    this.mode = "patrol";
    this.chooseWanderPoint();
  }

  updateChaseMovement(deltaTime, player) {
    if (!player || this.mode === "caught") {
      return;
    }

    if (this.targetKind === "player") {
      this.targetX = player.x;
      this.targetY = player.y;
      this.pathRefreshTime -= deltaTime;
      if (this.pathRefreshTime <= 0) {
        const targetMoved =
          Math.hypot(
            this.targetX - this.pathGoalX,
            this.targetY - this.pathGoalY,
          ) > 28;
        if (targetMoved || this.movementPath.length === 0) {
          this.planMovementPath();
        }
        this.pathRefreshTime = 0.3;
      }
    }

    const chaseSpeed =
      this.difficulty === "training" ? 68 : CHASE_SPEED;
    this.moveTowardTarget(chaseSpeed, deltaTime);
  }

  updatePatrolMovement(deltaTime) {
    if (this.targetKind === "point" && !this.travelling) {
      const distance = Math.hypot(this.targetX - this.x, this.targetY - this.y);
      if (distance < 7) {
        if (this.waitTime > 0) {
          this.waitTime -= deltaTime;
          return;
        }
        this.choosePatrolDestination();
      }
    }

    this.moveTowardTarget(PATROL_SPEED, deltaTime);
  }

  choosePatrolDestination() {
    const destinations = ROOM_DATA
      .filter((room) => room.id !== this.roomId && room.id !== this.lastRoomId)
      .map((room) => room.id);
    const fallbackDestinations = ROOM_DATA
      .filter((room) => room.id !== this.roomId)
      .map((room) => room.id);
    const choices = destinations.length > 0 ? destinations : fallbackDestinations;
    const destinationRoomId = choices[Math.floor(Math.random() * choices.length)];
    this.beginRoute(destinationRoomId);
  }

  beginRoute(destinationRoomId) {
    if (!canTravelBetweenRooms(this.roomId, destinationRoomId)) {
      const route = findRoute(this.roomId, destinationRoomId);
      if (route.length < 2) {
        this.route = [];
        this.routeDestination = null;
        this.chooseWanderPoint();
        return;
      }
      this.route = route;
    } else {
      this.route = [this.roomId, destinationRoomId];
    }

    this.routeIndex = 0;
    this.routeDestination = destinationRoomId;
    this.travelling = true;
    this.mode = this.chasing ? "chase" : "patrol";
    this.setNextExitTarget();
  }

  setNextExitTarget() {
    const nextRoomId = this.route[this.routeIndex + 1];
    if (!nextRoomId) {
      this.finishRoute();
      return;
    }

    const exit = getExit(this.roomId, nextRoomId);
    if (!exit) {
      this.route = [];
      this.routeDestination = null;
      this.travelling = false;
      this.chooseWanderPoint();
      return;
    }

    this.targetX = exit.x + exit.width / 2;
    this.targetY = exit.y + exit.height / 2;
    this.targetRoomId = nextRoomId;
    this.targetRoom = getRoomById(nextRoomId).index;
    this.targetKind = "exit";
    this.planMovementPath();
  }

  finishRoute() {
    this.route = [];
    this.routeIndex = 0;
    this.routeDestination = null;
    this.travelling = false;
    this.targetRoomId = this.roomId;
    this.targetRoom = this.room;
    this.targetKind = "point";
    this.mode = this.chasing ? "chase" : "patrol";
    this.waitTime = randomBetween(0.4, 1.4);
    this.chooseWanderPoint();
  }

  chooseWanderPoint() {
    const room = getRoomById(this.roomId);
    const bounds = room.bounds;

    for (let attempt = 0; attempt < 50; attempt += 1) {
      const x = randomBetween(bounds.x + this.radius + 5, bounds.x + bounds.width - this.radius - 5);
      const y = randomBetween(bounds.y + 35, bounds.y + bounds.height - this.radius - 5);
      if (!isCircleBlocked(x, y, this.radius)) {
        const path = findWalkablePath(this.x, this.y, x, y, this.radius);
        if (path.length === 0 && Math.hypot(x - this.x, y - this.y) >= 7) {
          continue;
        }
        this.setMovementTarget(x, y, "point", path);
        this.targetRoomId = this.roomId;
        this.targetRoom = this.room;
        return;
      }
    }

    const fallback = STARTING_POINTS[this.roomId];
    if (isCircleBlocked(fallback.x, fallback.y, this.radius)) {
      throw new Error(`No safe toy position could be found in ${room.name}.`);
    }
    const fallbackPath = findWalkablePath(
      this.x,
      this.y,
      fallback.x,
      fallback.y,
      this.radius,
    );
    if (
      fallbackPath.length === 0 &&
      Math.hypot(fallback.x - this.x, fallback.y - this.y) >= 7
    ) {
      throw new Error(`No reachable toy position could be found in ${room.name}.`);
    }
    this.setMovementTarget(fallback.x, fallback.y, "point", fallbackPath);
    this.targetRoomId = this.roomId;
    this.targetRoom = this.room;
  }

  setMovementTarget(x, y, kind, path = null) {
    this.targetX = x;
    this.targetY = y;
    this.targetKind = kind;
    this.travelling = kind === "exit";
    this.movementPath = path ?? findWalkablePath(this.x, this.y, x, y, this.radius);
    this.pathGoalX = x;
    this.pathGoalY = y;
    this.stuckTime = 0;
  }

  planMovementPath() {
    this.movementPath = findWalkablePath(
      this.x,
      this.y,
      this.targetX,
      this.targetY,
      this.radius,
    );
    this.pathGoalX = this.targetX;
    this.pathGoalY = this.targetY;
  }

  moveTowardTarget(speed, deltaTime) {
    if (!Number.isFinite(speed) || speed < 0) {
      throw new TypeError("Toy movement requires a non-negative finite speed.");
    }
    if (!Number.isFinite(deltaTime) || deltaTime < 0) {
      throw new TypeError("Toy movement requires a valid deltaTime.");
    }

    const waypoint = this.movementPath[0];
    const waypointX = waypoint ? waypoint.x : this.targetX;
    const waypointY = waypoint ? waypoint.y : this.targetY;
    if (
      Math.abs(waypointX - this.x) < 1 &&
      !isCircleBlocked(waypointX, this.y, this.radius)
    ) {
      this.x = waypointX;
    }
    if (
      Math.abs(waypointY - this.y) < 1 &&
      !isCircleBlocked(this.x, waypointY, this.radius)
    ) {
      this.y = waypointY;
    }
    const beforeDistance = Math.hypot(waypointX - this.x, waypointY - this.y);
    if (beforeDistance < 7) {
      if (this.movementPath.length > 0) {
        this.movementPath.shift();
        if (
          this.movementPath.length === 0 &&
          Math.hypot(this.targetX - this.x, this.targetY - this.y) < 7
        ) {
          this.reachTarget();
        }
      } else {
        this.reachTarget();
      }
      return;
    }

    const desiredX = (waypointX - this.x) / beforeDistance;
    const desiredY = (waypointY - this.y) / beforeDistance;
    const response = 1 - Math.exp(-deltaTime * 14);
    this.velocityX +=
      (desiredX * speed - this.velocityX) * response;
    this.velocityY +=
      (desiredY * speed - this.velocityY) * response;

    const distanceToMove = Math.min(
      Math.hypot(this.velocityX, this.velocityY) * deltaTime,
      beforeDistance,
    );
    const velocityLength = Math.hypot(this.velocityX, this.velocityY);
    if (velocityLength > 0) {
      const moveX = (this.velocityX / velocityLength) * distanceToMove;
      const moveY = (this.velocityY / velocityLength) * distanceToMove;
      const substeps = Math.max(
        1,
        Math.ceil(Math.hypot(moveX, moveY) / 2.5),
      );

      for (let substep = 0; substep < substeps; substep += 1) {
        const stepX = moveX / substeps;
        const stepY = moveY / substeps;
        const nextX = this.x + stepX;
        if (!isCircleBlocked(nextX, this.y, this.radius)) {
          this.x = nextX;
        } else {
          this.velocityX *= 0.25;
        }

        const nextY = this.y + stepY;
        if (!isCircleBlocked(this.x, nextY, this.radius)) {
          this.y = nextY;
        } else {
          this.velocityY *= 0.25;
        }
      }
    }

    const afterDistance = Math.hypot(waypointX - this.x, waypointY - this.y);
    if (afterDistance < 7) {
      if (this.movementPath.length > 0) {
        this.movementPath.shift();
        if (
          this.movementPath.length === 0 &&
          Math.hypot(this.targetX - this.x, this.targetY - this.y) < 7
        ) {
          this.reachTarget();
        }
      } else {
        this.reachTarget();
      }
      return;
    }

    if (afterDistance >= beforeDistance - 0.05) {
      this.stuckTime += deltaTime;
      if (this.stuckTime > 1.5) {
        this.stuckTime = 0;
        if (this.chasing) {
          this.endChase();
        } else {
          this.route = [];
          this.routeIndex = 0;
          this.routeDestination = null;
          this.travelling = false;
          this.choosePatrolDestination();
        }
      }
    } else {
      this.stuckTime = 0;
    }
  }

  reachTarget() {
    this.x = this.targetX;
    this.y = this.targetY;
    this.stuckTime = 0;

    if (this.targetKind === "exit") {
      this.lastRoomId = this.roomId;
      this.roomId = this.targetRoomId;
      this.room = getRoomById(this.roomId).index;
      this.routeIndex += 1;
      if (this.routeIndex < this.route.length - 1) {
        this.setNextExitTarget();
      } else {
        this.finishRoute();
      }
    } else if (this.targetKind === "point") {
      this.waitTime = randomBetween(0.7, 2.2);
    } else if (this.targetKind === "last-known") {
      this.waitTime = randomBetween(0.3, 0.8);
    }
  }

  disappear() {
    this.visible = false;
    this.hiddenFor = randomBetween(1.1, 2.4);
    this.disappearIn = randomBetween(10, 17);
    this.chasing = false;
    this.velocityX = 0;
    this.velocityY = 0;
    this.detectionTime = 0;
    this.chaseMemory = 0;
    this.lastKnownPlayer = null;
    this.movementPath = [];
    this.mode = "hidden";
  }

  findReappearancePoint(player) {
    const preferredRoom = this.roomId;
    const roomIds = [
      preferredRoom,
      ...ROOM_DATA.map((room) => room.id).filter((roomId) => roomId !== preferredRoom),
    ];

    for (const roomId of roomIds) {
      const room = getRoomById(roomId);
      const { bounds } = room;
      for (let attempt = 0; attempt < 60; attempt += 1) {
        const x = randomBetween(
          bounds.x + this.radius + 5,
          bounds.x + bounds.width - this.radius - 5,
        );
        const y = randomBetween(
          bounds.y + 35,
          bounds.y + bounds.height - this.radius - 5,
        );
        if (isCircleBlocked(x, y, this.radius)) {
          continue;
        }
        if (
          player &&
          Math.hypot(player.x - x, player.y - y) < SAFE_REAPPEAR_DISTANCE
        ) {
          continue;
        }
        return { room, x, y };
      }
    }

    for (const room of ROOM_DATA) {
      if (room.id === getPlayerRoomId(player)) {
        continue;
      }
      const point = STARTING_POINTS[room.id];
      if (
        !isCircleBlocked(point.x, point.y, this.radius) &&
        (!player ||
          Math.hypot(player.x - point.x, player.y - point.y) >=
            SAFE_REAPPEAR_DISTANCE)
      ) {
        return { room, x: point.x, y: point.y };
      }
    }

    return {
      room: getRoomById(this.roomId),
      x: this.x,
      y: this.y,
    };
  }

  reappear(player = null) {
    const point = this.findReappearancePoint(player);
    this.x = point.x;
    this.y = point.y;
    this.velocityX = 0;
    this.velocityY = 0;
    this.detectionTime = 0;
    this.roomId = point.room.id;
    this.room = point.room.index;
    this.visible = true;
    this.appearFlash = 0.85;
    this.chasing = false;
    this.chaseMemory = 0;
    this.lastKnownPlayer = null;
    this.route = [];
    this.routeIndex = 0;
    this.routeDestination = null;
    this.travelling = false;
    this.targetRoomId = this.roomId;
    this.targetRoom = this.room;
    this.targetKind = "point";
    this.movementPath = [];
    this.pathRefreshTime = 0;
    this.mode = "patrol";
    this.chooseWanderPoint();
    this.waitTime = randomBetween(0.5, 1.5);
  }

  draw(context) {
    drawToy(context, this, this.elapsedTime);
  }

  checkEncounter(player) {
    return checkEncounter(this, player);
  }
}

export function createToy(options = {}) {
  return new PossessedToy(options);
}

export function updateToy(toy, deltaTime, player = null) {
  if (!(toy instanceof PossessedToy)) {
    throw new TypeError("updateToy expects a PossessedToy instance.");
  }
  return toy.update(deltaTime, player);
}

export function checkEncounter(toy, player) {
  if (!toy || !player || toy.visible === false) {
    return false;
  }

  if (
    !Number.isFinite(toy.x) ||
    !Number.isFinite(toy.y) ||
    !Number.isFinite(toy.radius) ||
    !Number.isFinite(player.x) ||
    !Number.isFinite(player.y)
  ) {
    throw new TypeError("Encounter detection requires finite toy and player positions.");
  }

  const playerRadius = Number.isFinite(player.radius) ? player.radius : 11;
  return (
    Math.hypot(toy.x - player.x, toy.y - player.y) <=
      toy.radius + playerRadius &&
    hasClearPath(toy.x, toy.y, player.x, player.y)
  );
}

export function drawToy(context, toy, elapsedTime = 0) {
  if (!context || typeof context.arc !== "function") {
    throw new TypeError("drawToy requires a 2D canvas context.");
  }
  if (!toy || toy.visible === false) {
    return;
  }

  const pulse = 0.84 + Math.sin(elapsedTime * 4.5) * 0.16;
  const glowColor = toy.mode === "chase" ? "#ff4149" : "#c7333d";
  context.save();
  context.globalAlpha = pulse;
  const aura = context.createRadialGradient(toy.x, toy.y, 3, toy.x, toy.y, 34);
  aura.addColorStop(0, "rgb(174 37 46 / 25%)");
  aura.addColorStop(1, "rgb(174 37 46 / 0%)");
  context.fillStyle = aura;
  context.beginPath();
  context.arc(toy.x, toy.y, 34, 0, Math.PI * 2);
  context.fill();

  if (toy.appearFlash > 0) {
    const progress = 1 - toy.appearFlash / 0.85;
    context.globalAlpha = pulse * (toy.appearFlash / 0.85);
    context.strokeStyle = "#f06469";
    context.lineWidth = 1.5;
    context.beginPath();
    context.arc(toy.x, toy.y, 13 + progress * 31, 0, Math.PI * 2);
    context.stroke();
    context.globalAlpha = pulse;
  }

  if (toy.chasing) {
    const echoOffset = 5 + Math.sin(elapsedTime * 17) * 2;
    context.globalAlpha = pulse * 0.2;
    context.fillStyle = "#d01f32";
    context.beginPath();
    context.ellipse(
      toy.x - echoOffset,
      toy.y + 3,
      8,
      12,
      -0.15,
      0,
      Math.PI * 2,
    );
    context.arc(toy.x - echoOffset, toy.y - 8, 8, 0, Math.PI * 2);
    context.fill();
    context.globalAlpha = pulse;
  }

  context.fillStyle = "rgb(0 0 0 / 58%)";
  context.beginPath();
  context.ellipse(toy.x, toy.y + 17, 13, 4, 0, 0, Math.PI * 2);
  context.fill();

  context.lineCap = "round";
  context.strokeStyle = "#352328";
  context.lineWidth = 4;
  context.beginPath();
  context.moveTo(toy.x - 5, toy.y + 9);
  context.lineTo(toy.x - 7, toy.y + 16);
  context.moveTo(toy.x + 5, toy.y + 9);
  context.lineTo(toy.x + 7, toy.y + 16);
  context.moveTo(toy.x - 6, toy.y - 1);
  context.lineTo(toy.x - 13, toy.y + 4);
  context.moveTo(toy.x + 6, toy.y - 1);
  context.lineTo(toy.x + 13, toy.y + 4);
  context.stroke();

  context.fillStyle = "#56353d";
  context.beginPath();
  context.arc(toy.x - 8, toy.y - 14, 5, 0, Math.PI * 2);
  context.arc(toy.x + 8, toy.y - 14, 5, 0, Math.PI * 2);
  context.fill();

  context.shadowColor = glowColor;
  context.shadowBlur = toy.mode === "chase" ? 22 : 14;
  context.fillStyle = "#784650";
  context.beginPath();
  context.ellipse(toy.x, toy.y + 4, 9, 12, 0, 0, Math.PI * 2);
  context.fill();
  context.shadowBlur = 0;
  context.strokeStyle = "rgb(218 168 155 / 50%)";
  context.lineWidth = 1;
  context.stroke();

  context.fillStyle = "#a87a75";
  context.beginPath();
  context.ellipse(toy.x, toy.y - 8, 11, 12, 0, 0, Math.PI * 2);
  context.fill();
  context.strokeStyle = "#382329";
  context.lineWidth = 1.5;
  context.stroke();

  context.fillStyle = "#493139";
  context.beginPath();
  context.arc(toy.x - 8, toy.y - 13, 3, 0, Math.PI * 2);
  context.arc(toy.x + 8, toy.y - 13, 3, 0, Math.PI * 2);
  context.fill();

  context.strokeStyle = "rgb(57 33 39 / 75%)";
  context.lineWidth = 1;
  context.beginPath();
  context.moveTo(toy.x, toy.y - 18);
  context.lineTo(toy.x - 1, toy.y - 12);
  context.lineTo(toy.x + 1, toy.y - 10);
  context.stroke();

  context.shadowColor = glowColor;
  context.shadowBlur = 9;
  context.fillStyle = "#ed3540";
  context.beginPath();
  context.arc(toy.x - 4, toy.y - 9, 2.2, 0, Math.PI * 2);
  context.arc(toy.x + 4, toy.y - 9, 2.2, 0, Math.PI * 2);
  context.fill();
  context.shadowBlur = 0;

  context.strokeStyle = "#3e2027";
  context.lineWidth = 1.5;
  context.beginPath();
  context.moveTo(toy.x - 4, toy.y - 2);
  context.lineTo(toy.x - 1, toy.y);
  context.lineTo(toy.x + 2, toy.y - 2);
  context.lineTo(toy.x + 5, toy.y);
  context.stroke();
  context.beginPath();
  context.moveTo(toy.x - 5, toy.y - 2);
  context.lineTo(toy.x - 3, toy.y - 1);
  context.moveTo(toy.x + 1, toy.y - 2);
  context.lineTo(toy.x + 3, toy.y - 1);
  context.stroke();

  context.fillStyle = "#cfaaa0";
  context.beginPath();
  context.arc(toy.x, toy.y + 3, 1.4, 0, Math.PI * 2);
  context.arc(toy.x, toy.y + 9, 1.2, 0, Math.PI * 2);
  context.fill();
  context.restore();
}

export default PossessedToy;