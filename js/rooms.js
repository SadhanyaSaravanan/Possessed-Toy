const roomDefinitions = [
  {
    id: "living-room",
    name: "Living Room",
    bounds: { x: 46, y: 80, width: 286, height: 196 },
    floorColor: "#191516",
    wallColor: "#493b3b",
    exits: [
      { roomId: "hallway", x: 332, y: 228, width: 14, height: 48, side: "right" },
    ],
    details: [
      { type: "fireplace", x: 66, y: 112, width: 54, height: 58, color: "#473333" },
      { type: "sofa", x: 132, y: 151, width: 126, height: 54, color: "#493536" },
      { type: "table", x: 168, y: 220, width: 70, height: 30, color: "#372929" },
    ],
  },
  {
    id: "hallway",
    name: "Hallway",
    bounds: { x: 346, y: 80, width: 268, height: 392 },
    floorColor: "#151214",
    wallColor: "#403536",
    exits: [
      { roomId: "living-room", x: 332, y: 228, width: 14, height: 48, side: "left" },
      { roomId: "bedroom", x: 614, y: 228, width: 14, height: 48, side: "right" },
      { roomId: "kitchen", x: 332, y: 276, width: 14, height: 48, side: "left" },
      { roomId: "basement", x: 614, y: 276, width: 14, height: 48, side: "right" },
    ],
    details: [
      { type: "runner", x: 430, y: 138, width: 100, height: 260, color: "#43272b" },
      { type: "mirror", x: 368, y: 125, width: 34, height: 72, color: "#74605d" },
      { type: "clock", x: 548, y: 112, width: 36, height: 36, color: "#927b71" },
    ],
  },
  {
    id: "bedroom",
    name: "Bedroom",
    bounds: { x: 628, y: 80, width: 286, height: 196 },
    floorColor: "#1a1517",
    wallColor: "#49383b",
    exits: [
      { roomId: "hallway", x: 614, y: 228, width: 14, height: 48, side: "left" },
    ],
    details: [
      { type: "bed", x: 690, y: 130, width: 125, height: 91, color: "#593b43" },
      { type: "dresser", x: 836, y: 145, width: 40, height: 68, color: "#3d3031" },
      { type: "nightstand", x: 648, y: 176, width: 34, height: 40, color: "#3d3031" },
    ],
  },
  {
    id: "kitchen",
    name: "Kitchen",
    bounds: { x: 46, y: 276, width: 286, height: 196 },
    floorColor: "#171716",
    wallColor: "#45413a",
    exits: [
      { roomId: "hallway", x: 332, y: 276, width: 14, height: 48, side: "right" },
    ],
    details: [
      { type: "stove", x: 72, y: 316, width: 62, height: 66, color: "#46413b" },
      { type: "table", x: 178, y: 337, width: 94, height: 61, color: "#44382d" },
      { type: "cabinet", x: 72, y: 423, width: 198, height: 30, color: "#3d352f" },
    ],
  },
  {
    id: "basement",
    name: "Basement",
    bounds: { x: 628, y: 276, width: 286, height: 196 },
    floorColor: "#121113",
    wallColor: "#393336",
    exits: [
      { roomId: "hallway", x: 614, y: 276, width: 14, height: 48, side: "left" },
    ],
    details: [
      { type: "stairs", x: 700, y: 360, width: 95, height: 70, color: "#393033" },
      { type: "crate", x: 825, y: 330, width: 55, height: 45, color: "#443332" },
      { type: "barrel", x: 850, y: 400, width: 35, height: 48, color: "#393032" },
    ],
  },
];

export const ROOM_DATA = Object.freeze(
  roomDefinitions.map((room, index) =>
    Object.freeze({
      ...room,
      index,
      bounds: Object.freeze({ ...room.bounds }),
      exits: Object.freeze(room.exits.map((exit) => Object.freeze({ ...exit }))),
      details: Object.freeze(room.details.map((detail) => Object.freeze({ ...detail }))),
    }),
  ),
);

export const ROOMS = Object.freeze(ROOM_DATA.map((room) => room.name));

export const ROOM_BOUNDS = Object.freeze(
  ROOM_DATA.map(({ bounds }) =>
    Object.freeze({
      left: bounds.x,
      right: bounds.x + bounds.width,
      top: bounds.y,
      bottom: bounds.y + bounds.height,
    }),
  ),
);

export const WALLS = Object.freeze([
  { x: 32, y: 66, width: 896, height: 14 },
  { x: 32, y: 472, width: 896, height: 14 },
  { x: 32, y: 66, width: 14, height: 420 },
  { x: 914, y: 66, width: 14, height: 420 },
  { x: 332, y: 80, width: 14, height: 148 },
  { x: 332, y: 324, width: 14, height: 148 },
  { x: 614, y: 80, width: 14, height: 148 },
  { x: 614, y: 324, width: 14, height: 148 },
  { x: 46, y: 268, width: 286, height: 14 },
  { x: 628, y: 268, width: 286, height: 14 },
].map((wall) => Object.freeze(wall)));

export const FURNITURE = Object.freeze(
  ROOM_DATA.flatMap((room) =>
    room.details.map((detail) =>
      Object.freeze({
        ...detail,
        color: detail.color,
        roomId: room.id,
      }),
    ),
  ),
);

const COLLISION_RECTS = [...WALLS, ...FURNITURE];
const ROOM_BY_ID = new Map(ROOM_DATA.map((room) => [room.id, room]));
const HALLWAY = ROOM_BY_ID.get("hallway");
let roomBackgroundLayer = null;

function requireRoom(roomId) {
  const room = ROOM_BY_ID.get(roomId);
  if (!room) {
    throw new RangeError(`Unknown room: ${roomId}`);
  }
  return room;
}

export function getRoomById(roomId) {
  return ROOM_BY_ID.get(roomId) ?? null;
}

export function getRoomAt(x, y = 270) {
  if (!Number.isFinite(x) || !Number.isFinite(y)) {
    throw new TypeError("Room coordinates must be finite numbers.");
  }

  for (let index = 0; index < HALLWAY.exits.length; index += 1) {
    const exit = HALLWAY.exits[index];
    if (
      x >= exit.x &&
      x <= exit.x + exit.width &&
      y >= exit.y &&
      y <= exit.y + exit.height
    ) {
      return HALLWAY;
    }
  }

  for (let index = 0; index < ROOM_DATA.length; index += 1) {
    const room = ROOM_DATA[index];
    const { bounds } = room;
    if (
      x >= bounds.x &&
      x <= bounds.x + bounds.width &&
      y >= bounds.y &&
      y <= bounds.y + bounds.height
    ) {
      return room;
    }
  }

  return null;
}

export function isPositionBlocked(x, y, radius = 0) {
  if (
    !Number.isFinite(x) ||
    !Number.isFinite(y) ||
    !Number.isFinite(radius) ||
    radius < 0
  ) {
    throw new TypeError("Collision checks require finite coordinates and a non-negative radius.");
  }

  if (!getRoomAt(x, y)) {
    return true;
  }

  for (let index = 0; index < COLLISION_RECTS.length; index += 1) {
    const rect = COLLISION_RECTS[index];
    const closestX = Math.max(rect.x, Math.min(x, rect.x + rect.width));
    const closestY = Math.max(rect.y, Math.min(y, rect.y + rect.height));
    const dx = x - closestX;
    const dy = y - closestY;
    if (dx * dx + dy * dy <= radius * radius) {
      return true;
    }
  }
  return false;
}

function segmentIntersectsRect(startX, startY, deltaX, deltaY, rect) {
  let minimum = 0;
  let maximum = 1;

  if (deltaX === 0) {
    if (startX < rect.x || startX > rect.x + rect.width) {
      return false;
    }
  } else {
    let first = (rect.x - startX) / deltaX;
    let second = (rect.x + rect.width - startX) / deltaX;
    if (first > second) {
      const swap = first;
      first = second;
      second = swap;
    }
    minimum = Math.max(minimum, first);
    maximum = Math.min(maximum, second);
    if (minimum > maximum) {
      return false;
    }
  }

  if (deltaY === 0) {
    return startY >= rect.y && startY <= rect.y + rect.height;
  }

  let first = (rect.y - startY) / deltaY;
  let second = (rect.y + rect.height - startY) / deltaY;
  if (first > second) {
    const swap = first;
    first = second;
    second = swap;
  }
  minimum = Math.max(minimum, first);
  maximum = Math.min(maximum, second);
  return minimum <= maximum;
}

export function hasClearPath(startX, startY, endX, endY) {
  if (
    !Number.isFinite(startX) ||
    !Number.isFinite(startY) ||
    !Number.isFinite(endX) ||
    !Number.isFinite(endY)
  ) {
    throw new TypeError("Line-of-sight checks require finite coordinates.");
  }

  const deltaX = endX - startX;
  const deltaY = endY - startY;
  for (let index = 0; index < COLLISION_RECTS.length; index += 1) {
    const rect = COLLISION_RECTS[index];
    if (segmentIntersectsRect(startX, startY, deltaX, deltaY, rect)) {
      return false;
    }
  }
  return true;
}

export function getRoomIndexAt(x, y = 270) {
  return getRoomAt(x, y)?.index ?? -1;
}

export function getConnectedRooms(roomId) {
  return requireRoom(roomId).exits.map((exit) => exit.roomId);
}

export function getExit(roomId, destinationRoomId) {
  const room = requireRoom(roomId);
  return room.exits.find((exit) => exit.roomId === destinationRoomId) ?? null;
}

export function canTravelBetweenRooms(roomId, destinationRoomId) {
  return getExit(roomId, destinationRoomId) !== null;
}

export function getDoorwayAt(x, y, radius = 0) {
  if (
    !Number.isFinite(x) ||
    !Number.isFinite(y) ||
    !Number.isFinite(radius) ||
    radius < 0
  ) {
    throw new TypeError("Doorway checks require finite coordinates and a non-negative radius.");
  }

  for (const room of ROOM_DATA) {
    for (const exit of room.exits) {
      const closestX = Math.max(exit.x, Math.min(x, exit.x + exit.width));
      const closestY = Math.max(exit.y, Math.min(y, exit.y + exit.height));
      const deltaX = x - closestX;
      const deltaY = y - closestY;
      if (deltaX * deltaX + deltaY * deltaY <= radius * radius) {
        return exit;
      }
    }
  }
  return null;
}

export function drawRooms(context) {
  if (!context || typeof context.fillRect !== "function") {
    throw new TypeError("drawRooms requires a 2D canvas context.");
  }

  if (!roomBackgroundLayer) {
    const layer = context.canvas?.ownerDocument?.createElement("canvas");
    if (layer) {
      layer.width = 960;
      layer.height = 540;
      const layerContext = layer.getContext("2d");
      if (layerContext) {
        drawRoomLayer(layerContext);
        roomBackgroundLayer = layer;
      }
    }
  }

  if (roomBackgroundLayer && typeof context.drawImage === "function") {
    context.drawImage(roomBackgroundLayer, 0, 0, 960, 540);
    return;
  }

  drawRoomLayer(context);
}

function drawRoomLayer(context) {
  context.save();
  context.fillStyle = "#0b090b";
  context.fillRect(0, 0, 960, 540);

  for (const room of ROOM_DATA) {
    const { x, y, width, height } = room.bounds;
    context.fillStyle = room.floorColor;
    context.fillRect(x, y, width, height);

    drawFloorTexture(context, room);

    context.strokeStyle = room.wallColor;
    context.lineWidth = 3;
    context.strokeRect(x + 1.5, y + 1.5, width - 3, height - 3);

    context.strokeStyle = "rgb(225 194 184 / 11%)";
    context.lineWidth = 1;
    context.strokeRect(x + 6.5, y + 6.5, width - 13, height - 13);

    drawWallDecor(context, room);

    context.fillStyle = "rgb(9 7 8 / 76%)";
    context.fillRect(x + width / 2 - 54, y + 8, 108, 19);
    context.strokeStyle = "rgb(180 119 111 / 28%)";
    context.strokeRect(x + width / 2 - 53.5, y + 8.5, 107, 18);
    context.fillStyle = "#c2b2ae";
    context.font = "600 10px 'Trebuchet MS', sans-serif";
    context.textAlign = "center";
    context.fillText(room.name.toUpperCase(), x + width / 2, y + 21);
    for (const detail of room.details) {
      drawRoomDetail(context, detail);
    }
  }

  for (const room of ROOM_DATA) {
    for (const exit of room.exits) {
      if (room.index > requireRoom(exit.roomId).index) {
        continue;
      }

      context.fillStyle = "#241c1d";
      context.fillRect(exit.x, exit.y, exit.width, exit.height);
      context.strokeStyle = "rgb(190 71 77 / 58%)";
      context.lineWidth = 1;
      context.strokeRect(
        exit.x + 0.5,
        exit.y + 0.5,
        exit.width - 1,
        exit.height - 1,
      );
    }
  }

  context.fillStyle = "#403537";
  for (const wall of WALLS) {
    context.fillRect(wall.x, wall.y, wall.width, wall.height);
  }

  for (const room of ROOM_DATA) {
    for (const exit of room.exits) {
      if (room.index > requireRoom(exit.roomId).index) {
        continue;
      }
      drawDoorway(context, exit);
    }
  }

  const vignette = context.createRadialGradient(
    480,
    270,
    190,
    480,
    270,
    590,
  );
  vignette.addColorStop(0, "rgb(0 0 0 / 0%)");
  vignette.addColorStop(1, "rgb(0 0 0 / 44%)");
  context.fillStyle = vignette;
  context.fillRect(0, 0, 960, 540);
  context.restore();
}

function drawFloorTexture(context, room) {
  const { x, y, width, height } = room.bounds;
  context.save();

  const floorShade = context.createLinearGradient(x, y, x, y + height);
  floorShade.addColorStop(0, "rgb(255 255 255 / 3%)");
  floorShade.addColorStop(0.55, "rgb(0 0 0 / 0%)");
  floorShade.addColorStop(1, "rgb(0 0 0 / 22%)");
  context.fillStyle = floorShade;
  context.fillRect(x, y, width, height);

  context.strokeStyle = "rgb(224 197 184 / 6%)";
  context.lineWidth = 1;
  for (let row = 1; row < 7; row += 1) {
    const plankY = y + row * 28;
    context.beginPath();
    context.moveTo(x + 2, plankY);
    context.lineTo(x + width - 2, plankY);
    context.stroke();

    const offset = row % 2 === 0 ? 20 : 54;
    for (let plankX = x + offset; plankX < x + width; plankX += 76) {
      context.beginPath();
      context.moveTo(plankX, plankY - 28);
      context.lineTo(plankX, plankY);
      context.stroke();
    }
  }

  context.fillStyle = "rgb(221 185 170 / 10%)";
  for (const [spotX, spotY, radius] of [
    [x + 35, y + 72, 1],
    [x + width - 42, y + 96, 1.3],
    [x + 65, y + height - 36, 1],
    [x + width - 82, y + height - 54, 1.2],
  ]) {
    context.beginPath();
    context.arc(spotX, spotY, radius, 0, Math.PI * 2);
    context.fill();
  }
  context.restore();
}

function drawWallDecor(context, room) {
  context.save();
  drawCobweb(context, room);
  drawRoomMarkings(context, room);
  if (room.id === "living-room") {
    drawPortrait(context, 270, 111, 34, 39, "#453535");
    context.strokeStyle = "rgb(205 176 155 / 38%)";
    context.beginPath();
    context.moveTo(278, 158);
    context.lineTo(298, 158);
    context.stroke();
  } else if (room.id === "hallway") {
    drawPortrait(context, 407, 109, 20, 29, "#3c3031");
    drawPortrait(context, 536, 165, 20, 32, "#3b3031");
  } else if (room.id === "bedroom") {
    drawPortrait(context, 840, 105, 42, 30, "#49363b");
    context.strokeStyle = "rgb(191 160 151 / 32%)";
    context.beginPath();
    context.moveTo(845, 120);
    context.lineTo(876, 120);
    context.stroke();
  } else if (room.id === "kitchen") {
    context.fillStyle = "#403832";
    context.fillRect(158, 307, 119, 8);
    context.fillStyle = "#b5a28d";
    context.fillRect(162, 305, 111, 2);
    for (const potX of [178, 211, 245]) {
      context.strokeStyle = "#8c7c70";
      context.beginPath();
      context.moveTo(potX, 315);
      context.lineTo(potX, 324);
      context.stroke();
      context.fillStyle = "#3e3937";
      context.beginPath();
      context.arc(potX, 327, 5, 0, Math.PI * 2);
      context.fill();
    }
  } else if (room.id === "basement") {
    context.strokeStyle = "#57504c";
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(650, 301);
    context.lineTo(650, 346);
    context.lineTo(681, 346);
    context.lineTo(681, 318);
    context.stroke();
    context.fillStyle = "#8b6960";
    context.beginPath();
    context.arc(650, 348, 3, 0, Math.PI * 2);
    context.fill();
  }
  context.restore();
}

function drawCobweb(context, room) {
  const corners =
    room.id === "living-room"
      ? [[room.bounds.x + 10, room.bounds.y + 10, 1]]
      : room.id === "bedroom"
        ? [[room.bounds.x + room.bounds.width - 10, room.bounds.y + 10, -1]]
        : room.id === "basement"
          ? [
              [room.bounds.x + 10, room.bounds.y + 10, 1],
              [room.bounds.x + room.bounds.width - 10, room.bounds.y + room.bounds.height - 10, -1],
            ]
          : [];

  context.save();
  context.strokeStyle = "rgb(209 198 190 / 16%)";
  context.lineWidth = 0.8;
  for (const [cornerX, cornerY, direction] of corners) {
    context.beginPath();
    context.moveTo(cornerX, cornerY);
    context.quadraticCurveTo(
      cornerX + direction * 24,
      cornerY + 7,
      cornerX + direction * 42,
      cornerY + 25,
    );
    context.moveTo(cornerX, cornerY);
    context.quadraticCurveTo(
      cornerX + direction * 7,
      cornerY + 24,
      cornerX + direction * 25,
      cornerY + 42,
    );
    for (const distance of [12, 24, 34]) {
      context.moveTo(cornerX + direction * distance, cornerY);
      context.quadraticCurveTo(
        cornerX + direction * (distance - 5),
        cornerY + distance * 0.55,
        cornerX + direction * (distance - 10),
        cornerY + distance,
      );
    }
    context.stroke();
  }
  context.restore();
}

function drawRoomMarkings(context, room) {
  const { x, y, width, height } = room.bounds;
  context.save();
  context.strokeStyle = "rgb(206 124 116 / 12%)";
  context.lineWidth = 1;

  if (room.id === "living-room") {
    context.beginPath();
    context.moveTo(x + 90, y + height - 38);
    context.quadraticCurveTo(x + 100, y + height - 25, x + 116, y + height - 30);
    context.stroke();
  } else if (room.id === "hallway") {
    context.beginPath();
    context.moveTo(x + width / 2 - 3, y + 18);
    context.lineTo(x + width / 2 + 2, y + height - 20);
    context.stroke();
  } else if (room.id === "bedroom") {
    context.strokeRect(x + width - 74, y + height - 26, 38, 12);
  } else if (room.id === "kitchen") {
    context.fillStyle = "rgb(58 22 24 / 24%)";
    context.beginPath();
    context.ellipse(x + 125, y + 83, 24, 7, -0.12, 0, Math.PI * 2);
    context.fill();
  } else if (room.id === "basement") {
    context.fillStyle = "rgb(0 0 0 / 20%)";
    context.beginPath();
    context.ellipse(x + width - 78, y + 52, 28, 9, 0.2, 0, Math.PI * 2);
    context.fill();
  }
  context.restore();
}

function drawPortrait(context, x, y, width, height, frameColor) {
  context.fillStyle = "rgb(0 0 0 / 38%)";
  context.fillRect(x + 2, y + 3, width, height);
  context.fillStyle = frameColor;
  context.fillRect(x, y, width, height);
  context.strokeStyle = "rgb(203 167 151 / 52%)";
  context.lineWidth = 1;
  context.strokeRect(x + 1.5, y + 1.5, width - 3, height - 3);
  context.fillStyle = "#20191b";
  context.fillRect(x + 4, y + 4, width - 8, height - 8);
  context.fillStyle = "rgb(153 112 108 / 42%)";
  context.beginPath();
  context.ellipse(
    x + width / 2,
    y + height / 2 - 2,
    width / 5,
    height / 3,
    0,
    0,
    Math.PI * 2,
  );
  context.fill();
  context.fillStyle = "rgb(214 189 171 / 48%)";
  context.beginPath();
  context.arc(x + width / 2, y + height / 2 - 4, 3, 0, Math.PI * 2);
  context.fill();
}

function drawDoorway(context, exit) {
  const { x, y, width, height } = exit;
  context.save();
  context.fillStyle = "rgb(9 7 8 / 66%)";
  context.fillRect(x, y, width, height);

  context.strokeStyle = "rgb(199 139 126 / 72%)";
  context.lineWidth = 2;
  context.strokeRect(x + 1, y + 1, width - 2, height - 2);
  context.strokeStyle = "rgb(235 203 183 / 32%)";
  context.lineWidth = 1;
  context.beginPath();
  context.moveTo(x + 4, y + 4);
  context.lineTo(x + 4, y + height - 4);
  context.moveTo(x + width - 4, y + 4);
  context.lineTo(x + width - 4, y + height - 4);
  context.stroke();

  context.fillStyle = "rgb(135 38 43 / 42%)";
  context.fillRect(x + 2, y + height / 2 - 2, width - 4, 4);
  context.restore();
}

function drawRoomDetail(context, detail) {
  const { x, y, width, height, color, type } = detail;
  context.save();
  context.fillStyle = "rgb(0 0 0 / 38%)";
  context.fillRect(x + 3, y + 4, width, height);
  context.fillStyle = color;
  context.fillRect(x, y, width, height);
  context.strokeStyle = "rgb(226 190 180 / 24%)";
  context.lineWidth = 1;
  context.strokeRect(x + 0.5, y + 0.5, width - 1, height - 1);

  if (type === "fireplace") {
    context.fillStyle = "#160d0e";
    context.fillRect(x + 8, y + 15, width - 16, height - 17);
    context.shadowColor = "rgb(204 65 44 / 64%)";
    context.shadowBlur = 12;
    context.fillStyle = "#a43732";
    context.beginPath();
    context.moveTo(x + width / 2, y + height - 7);
    context.quadraticCurveTo(x + 13, y + height - 20, x + width / 2 - 2, y + 25);
    context.quadraticCurveTo(x + width - 9, y + height - 20, x + width / 2, y + height - 7);
    context.fill();
    context.shadowBlur = 0;
    context.fillStyle = "#e3a15c";
    context.beginPath();
    context.ellipse(x + width / 2, y + height - 10, 3, 7, 0, 0, Math.PI * 2);
    context.fill();
  } else if (type === "sofa") {
    context.fillStyle = "rgb(221 181 174 / 13%)";
    context.fillRect(x + 6, y + 7, width - 12, 3);
    context.strokeStyle = "rgb(214 180 167 / 38%)";
    context.beginPath();
    context.moveTo(x + width / 2, y + 10);
    context.lineTo(x + width / 2, y + height - 6);
    context.moveTo(x + 12, y + 12);
    context.lineTo(x + 12, y + height - 9);
    context.moveTo(x + width - 12, y + 12);
    context.lineTo(x + width - 12, y + height - 9);
    context.stroke();
  } else if (type === "bed") {
    context.fillStyle = "#b69b9b";
    context.fillRect(x + 9, y + 8, 39, 22);
    context.strokeStyle = "rgb(231 212 198 / 40%)";
    context.strokeRect(x + 10.5, y + 9.5, 36, 19);
    context.fillStyle = "rgb(255 230 220 / 10%)";
    context.fillRect(x + 7, y + 34, width - 14, 4);
    context.strokeStyle = "rgb(219 191 186 / 29%)";
    context.beginPath();
    context.moveTo(x + 58, y + 32);
    context.lineTo(x + 58, y + height - 7);
    context.lineTo(x + width - 8, y + height - 7);
    context.stroke();
  } else if (type === "stove") {
    context.strokeStyle = "#b9a99d";
    context.lineWidth = 2;
    for (const burner of [
      [x + 19, y + 20],
      [x + 43, y + 20],
      [x + 19, y + 43],
      [x + 43, y + 43],
    ]) {
      context.beginPath();
      context.arc(burner[0], burner[1], 6, 0, Math.PI * 2);
      context.stroke();
    }
    context.fillStyle = "#171516";
    context.fillRect(x + 11, y + 50, width - 22, 11);
    context.strokeStyle = "rgb(207 185 165 / 45%)";
    context.lineWidth = 1;
    context.strokeRect(x + 11.5, y + 50.5, width - 23, 10);
    context.fillStyle = "#b28870";
    context.fillRect(x + 17, y + 14, 3, 3);
    context.fillRect(x + 41, y + 14, 3, 3);
  } else if (type === "runner") {
    context.strokeStyle = "rgb(225 194 182 / 25%)";
    context.strokeRect(x + 6, y + 7, width - 12, height - 14);
    context.beginPath();
    context.moveTo(x + 10, y + 20);
    context.lineTo(x + width - 10, y + 20);
    context.moveTo(x + 10, y + height - 20);
    context.lineTo(x + width - 10, y + height - 20);
    context.stroke();
  } else if (type === "mirror") {
    context.strokeStyle = "rgb(191 157 143 / 50%)";
    context.strokeRect(x + 2.5, y + 3.5, width - 5, height - 7);
    context.fillStyle = "#292729";
    context.fillRect(x + 5, y + 6, width - 10, height - 12);
    context.fillStyle = "rgb(181 197 191 / 30%)";
    context.fillRect(x + 9, y + 10, width - 18, height - 20);
    context.strokeStyle = "rgb(222 221 209 / 35%)";
    context.beginPath();
    context.moveTo(x + 11, y + 16);
    context.lineTo(x + 19, y + 10);
    context.stroke();
  } else if (type === "clock") {
    context.fillStyle = "#211b1b";
    context.beginPath();
    context.arc(x + width / 2, y + height / 2, width / 2 - 5, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = "#d0b5a2";
    context.beginPath();
    context.moveTo(x + width / 2, y + 9);
    context.lineTo(x + width / 2, y + height / 2);
    context.lineTo(x + width - 10, y + height / 2 + 3);
    context.stroke();
    context.fillStyle = "#d0b5a2";
    context.beginPath();
    context.arc(x + width / 2, y + height / 2, 1.8, 0, Math.PI * 2);
    context.fill();
  } else if (type === "stairs") {
    context.strokeStyle = "rgb(221 187 177 / 30%)";
    for (let stepY = y + 15; stepY < y + height; stepY += 17) {
      context.beginPath();
      context.moveTo(x + 8, stepY);
      context.lineTo(x + width - 8, stepY);
      context.stroke();
    }
    context.strokeStyle = "rgb(198 166 151 / 52%)";
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(x + 8, y + 10);
    context.lineTo(x + width - 8, y + 10);
    context.stroke();
  } else if (type === "dresser" || type === "nightstand" || type === "cabinet") {
    context.strokeStyle = "rgb(221 187 177 / 28%)";
    context.beginPath();
    context.moveTo(x + width / 2, y + 4);
    context.lineTo(x + width / 2, y + height - 4);
    context.stroke();
    context.fillStyle = "#c5a79b";
    context.fillRect(x + width / 2 - 1, y + height / 2, 2, 3);
    if (type !== "cabinet") {
      context.beginPath();
      context.moveTo(x + 5, y + height / 3);
      context.lineTo(x + width - 5, y + height / 3);
      context.moveTo(x + 5, y + (height * 2) / 3);
      context.lineTo(x + width - 5, y + (height * 2) / 3);
      context.stroke();
    }
  } else if (type === "crate" || type === "barrel" || type === "table") {
    context.strokeStyle = "rgb(221 187 177 / 23%)";
    context.beginPath();
    context.moveTo(x + 5, y + 5);
    context.lineTo(x + width - 5, y + height - 5);
    context.moveTo(x + width - 5, y + 5);
    context.lineTo(x + 5, y + height - 5);
    context.stroke();
    if (type === "barrel") {
      context.beginPath();
      context.ellipse(x + width / 2, y + 7, width / 2 - 2, 5, 0, 0, Math.PI * 2);
      context.stroke();
      context.beginPath();
      context.moveTo(x + 4, y + 16);
      context.lineTo(x + width - 4, y + 16);
      context.moveTo(x + 4, y + height - 12);
      context.lineTo(x + width - 4, y + height - 12);
      context.stroke();
    } else if (type === "table") {
      context.strokeStyle = "rgb(221 187 177 / 32%)";
      context.beginPath();
      context.moveTo(x + 8, y + height - 2);
      context.lineTo(x + 5, y + height + 5);
      context.moveTo(x + width - 8, y + height - 2);
      context.lineTo(x + width - 5, y + height + 5);
      context.stroke();
    }
  }

  context.restore();
}