const WIDTH = 960;
const HEIGHT = 540;

const ROOM_LIGHTS = [
  { x: 95, y: 151, radius: 126, intensity: 0.2, phase: 0.4, fixture: false },
  { x: 286, y: 160, radius: 82, intensity: 0.12, phase: 1.8, fixture: true },
  { x: 420, y: 210, radius: 106, intensity: 0.14, phase: 3.1, fixture: true },
  { x: 650, y: 149, radius: 92, intensity: 0.13, phase: 2.4, fixture: true },
  { x: 299, y: 326, radius: 94, intensity: 0.13, phase: 4.7, fixture: true },
  { x: 899, y: 310, radius: 103, intensity: 0.15, phase: 5.2, fixture: true },
];

export function drawDarkness(context, player, elapsedTime, toy) {
  const distance = toy.visible
    ? Math.hypot(player.x - toy.x, player.y - toy.y)
    : Infinity;
  const threat = toy.chasing ? Math.max(0, 1 - distance / 360) : 0;
  const pulse = Math.sin(elapsedTime * 1.25) * 0.018;
  const outerAlpha = Math.min(0.76, 0.61 + pulse + threat * 0.07);
  const darkness = context.createRadialGradient(
    player.x,
    player.y,
    34,
    player.x,
    player.y,
    630,
  );
  darkness.addColorStop(0, "rgb(2 2 6 / 0%)");
  darkness.addColorStop(0.12, "rgb(2 2 6 / 5%)");
  darkness.addColorStop(0.28, "rgb(2 2 6 / 18%)");
  darkness.addColorStop(0.52, "rgb(2 2 6 / 39%)");
  darkness.addColorStop(0.78, "rgb(2 2 6 / 57%)");
  darkness.addColorStop(1, `rgb(2 2 6 / ${outerAlpha})`);

  context.save();
  context.fillStyle = darkness;
  context.fillRect(0, 0, WIDTH, HEIGHT);
  context.restore();
}

export function drawFlickeringLights(context, elapsedTime) {
  for (const light of ROOM_LIGHTS) {
    const flicker =
      0.73 +
      Math.sin(elapsedTime * 8 + light.phase) * 0.17 +
      Math.sin(elapsedTime * 19 + light.phase * 1.7) * 0.1;
    const radius = light.radius * (0.96 + flicker * 0.04);
    const glow = context.createRadialGradient(
      light.x,
      light.y,
      2,
      light.x,
      light.y,
      radius,
    );
    glow.addColorStop(0, `rgb(255 175 105 / ${light.intensity * flicker})`);
    glow.addColorStop(0.35, `rgb(236 111 63 / ${light.intensity * flicker * 0.42})`);
    glow.addColorStop(1, "rgb(210 87 49 / 0%)");

    context.save();
    context.fillStyle = glow;
    context.fillRect(light.x - radius, light.y - radius, radius * 2, radius * 2);

    if (light.fixture) {
      context.fillStyle = "#302326";
      context.fillRect(light.x - 4, light.y - 5, 8, 12);
      context.fillStyle = `rgb(255 209 139 / ${0.5 + flicker * 0.35})`;
      context.beginPath();
      context.arc(light.x, light.y, 2.5, 0, Math.PI * 2);
      context.fill();
      context.strokeStyle = "rgb(222 164 112 / 48%)";
      context.lineWidth = 1;
      context.beginPath();
      context.moveTo(light.x - 5, light.y + 6);
      context.lineTo(light.x + 5, light.y + 6);
      context.stroke();
    }
    context.restore();
  }
}

export function drawFlashlight(context, player, elapsedTime) {
  const flicker = 0.94 + Math.sin(elapsedTime * 12) * 0.035;
  context.save();
  context.translate(player.x, player.y);
  context.rotate(Math.atan2(player.facingY, player.facingX) + Math.PI / 2);

  const beam = context.createRadialGradient(0, -26, 4, 0, -92, 178);
  beam.addColorStop(0, `rgb(255 229 184 / ${0.2 * flicker})`);
  beam.addColorStop(0.42, `rgb(244 212 157 / ${0.095 * flicker})`);
  beam.addColorStop(1, "rgb(244 212 157 / 0%)");
  context.fillStyle = beam;
  context.beginPath();
  context.moveTo(-9, -7);
  context.lineTo(-45, -169);
  context.quadraticCurveTo(0, -143, 45, -169);
  context.lineTo(9, -7);
  context.closePath();
  context.fill();
  context.restore();
}

export function drawAtmosphericEffects(context, player, toy, elapsedTime) {
  drawSuspenseVignette(context, player, toy, elapsedTime);
  drawDust(context, elapsedTime);
}

function drawSuspenseVignette(context, player, toy, elapsedTime) {
  const distance = toy.visible
    ? Math.hypot(player.x - toy.x, player.y - toy.y)
    : Infinity;
  const threat = toy.chasing ? Math.max(0, 1 - distance / 360) : 0;
  const pulse = 0.8 + Math.sin(elapsedTime * 5.5) * 0.2;
  const edgeAlpha = 0.025 + threat * 0.14 * pulse;
  const vignette = context.createRadialGradient(480, 270, 165, 480, 270, 650);
  vignette.addColorStop(0, "rgb(75 3 12 / 0%)");
  vignette.addColorStop(0.68, "rgb(75 3 12 / 0%)");
  vignette.addColorStop(0.86, `rgb(75 3 12 / ${edgeAlpha * 0.35})`);
  vignette.addColorStop(1, `rgb(75 3 12 / ${edgeAlpha})`);

  context.save();
  context.fillStyle = vignette;
  context.fillRect(0, 0, WIDTH, HEIGHT);
  context.restore();
}

function drawDust(context, elapsedTime) {
  context.save();
  for (let index = 0; index < 22; index += 1) {
    const speed = 3 + (index % 4) * 1.4;
    const x = 48 + ((index * 173 + elapsedTime * speed) % 864);
    const y =
      88 +
      ((index * 89 + Math.sin(elapsedTime * 0.45 + index) * 12) % 376);
    const shimmer = 0.08 + (Math.sin(elapsedTime * 2 + index * 1.8) + 1) * 0.045;
    context.fillStyle = `rgb(226 210 184 / ${shimmer})`;
    context.beginPath();
    context.arc(x, y, index % 5 === 0 ? 1.25 : 0.8, 0, Math.PI * 2);
    context.fill();
  }
  context.restore();
}
