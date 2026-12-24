const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const game = {
  width: 0,
  height: 0,
  lastTime: 0,
  elapsed: 0,
  state: "title", // "title" | "playing" | "gameover"
  player: {
    x: 0,
    y: 0,
    radius: 16,
    width: 28,
    height: 28,
    speed: 220,
  },
  obstacles: [],
  shelter: null,
  nearShelter: false,
  inShelter: false,
  keys: new Set(),
};

function createObstacles(width, height) {
  const cx = width / 2;
  const cy = height / 2;
  return [
    // Walls
    { type: "wall", x: Math.max(40, cx - 260), y: Math.max(40, cy - 180), width: 160, height: 28 },
    { type: "wall", x: Math.min(width - 200, cx + 100), y: Math.max(40, cy - 180), width: 160, height: 28 },
    { type: "wall", x: Math.max(40, cx - 260), y: Math.min(height - 80, cy + 120), width: 28, height: 140 },
    { type: "wall", x: Math.min(width - 80, cx + 232), y: Math.min(height - 80, cy + 120), width: 28, height: 140 },
    // Rocks
    { type: "rock", x: cx - 120, y: cy - 60, width: 48, height: 42 },
    { type: "rock", x: cx + 130, y: cy + 20, width: 54, height: 46 },
    // Trees
    { type: "tree", x: cx - 200, y: cy + 20, width: 52, height: 56 },
    { type: "tree", x: cx + 170, y: cy - 90, width: 56, height: 60 },
    // Other solid objects (crates)
    { type: "crate", x: cx - 20, y: cy - 110, width: 40, height: 40 },
    { type: "crate", x: cx + 40, y: cy + 90, width: 44, height: 44 },
  ];
}

function createShelter(width, height) {
  const w = 110;
  const h = 84;
  const x = Math.max(40, width / 2 - w / 2);
  const y = Math.max(40, height / 2 - 260);
  return {
    x,
    y,
    width: w,
    height: h,
    entrance: {
      x: x + w / 2 - 20,
      y: y + h - 8,
      width: 40,
      height: 16,
    },
  };
}

function isNearShelter() {
  if (!game.shelter) return false;
  const ent = game.shelter.entrance;
  const entCx = ent.x + ent.width / 2;
  const entCy = ent.y + ent.height / 2;
  return Math.hypot(game.player.x - entCx, game.player.y - entCy) < 64;
}

function getPlayerSpriteBox(x, y) {
  const halfW = game.player.width / 2;
  const halfH = game.player.height / 2;
  return {
    x: x - halfW,
    y: y - halfH,
    width: game.player.width,
    height: game.player.height,
  };
}

function rectsOverlap(a, b) {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

function collidesWithObstacles(x, y) {
  const playerBox = getPlayerSpriteBox(x, y);
  return game.obstacles.some((obs) => rectsOverlap(playerBox, obs));
}

function resizeCanvas() {
  const dpr = window.devicePixelRatio || 1;
  game.width = window.innerWidth;
  game.height = window.innerHeight;

  canvas.width = Math.floor(game.width * dpr);
  canvas.height = Math.floor(game.height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  game.obstacles = createObstacles(game.width, game.height);
  game.shelter = createShelter(game.width, game.height);
  if (game.shelter) {
    game.obstacles.push({
      type: "shelter",
      x: game.shelter.x,
      y: game.shelter.y,
      width: game.shelter.width,
      height: game.shelter.height,
    });
  }

  if (game.player.x === 0 && game.player.y === 0) {
    game.player.x = game.width / 2;
    game.player.y = game.height * 0.75;
  } else {
    game.player.x = Math.min(Math.max(game.player.x, game.player.radius), game.width - game.player.radius);
    game.player.y = Math.min(Math.max(game.player.y, game.player.radius), game.height - game.player.radius);
  }
}

function handleKeyDown(event) {
  game.keys.add(event.code);

  if (game.state === "title" && (event.code === "Space" || event.code === "Enter")) {
    game.state = "playing";
    return;
  }

  if (game.state === "playing" && event.code === "Space" && game.nearShelter) {
    game.inShelter = !game.inShelter;
  }
}

function handleKeyUp(event) {
  game.keys.delete(event.code);
}

function update(dt) {
  game.elapsed += dt;

  if (game.state !== "playing") {
    return;
  }

  game.nearShelter = isNearShelter();
  if (game.inShelter) {
    return;
  }

  let dx = 0;
  let dy = 0;

  if (game.keys.has("ArrowLeft") || game.keys.has("KeyA")) dx -= 1;
  if (game.keys.has("ArrowRight") || game.keys.has("KeyD")) dx += 1;
  if (game.keys.has("ArrowUp") || game.keys.has("KeyW")) dy -= 1;
  if (game.keys.has("ArrowDown") || game.keys.has("KeyS")) dy += 1;

  if (dx !== 0 && dy !== 0) {
    const inv = 1 / Math.SQRT2;
    dx *= inv;
    dy *= inv;
  }

  const stepX = dx * game.player.speed * dt;
  const stepY = dy * game.player.speed * dt;

  const nextX = Math.min(Math.max(game.player.x + stepX, game.player.radius), game.width - game.player.radius);
  if (!collidesWithObstacles(nextX, game.player.y)) {
    game.player.x = nextX;
  }

  const nextY = Math.min(Math.max(game.player.y + stepY, game.player.radius), game.height - game.player.radius);
  if (!collidesWithObstacles(game.player.x, nextY)) {
    game.player.y = nextY;
  }
}

function renderBackground() {
  const gradient = ctx.createLinearGradient(0, 0, 0, game.height);
  gradient.addColorStop(0, "#07131f");
  gradient.addColorStop(1, "#0d2840");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, game.width, game.height);
}

function renderPlayer() {
  const { x, y, radius } = game.player;

  ctx.save();
  ctx.translate(x, y);

  ctx.beginPath();
  ctx.moveTo(0, -radius);
  ctx.lineTo(radius * 0.75, radius);
  ctx.lineTo(0, radius * 0.6);
  ctx.lineTo(-radius * 0.75, radius);
  ctx.closePath();

  ctx.fillStyle = "#e2f1ff";
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = "#4fc3f7";
  ctx.stroke();

  ctx.restore();
}

function renderUI() {
  if (game.state === "title") {
    ctx.fillStyle = "rgba(7, 19, 31, 0.55)";
    ctx.fillRect(0, 0, game.width, game.height);

    ctx.textAlign = "center";
    ctx.fillStyle = "#e2f1ff";
    ctx.font = "bold 42px system-ui, sans-serif";
    ctx.fillText("Storm Navigation", game.width / 2, game.height / 2 - 20);

    ctx.fillStyle = "#90caf9";
    ctx.font = "18px system-ui, sans-serif";
    ctx.fillText("Press Space or Enter to Start", game.width / 2, game.height / 2 + 24);
  } else if (game.state === "playing" && game.nearShelter) {
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(7, 19, 31, 0.75)";
    ctx.fillRect(game.width / 2 - 150, game.height - 64, 300, 36);
    ctx.strokeStyle = "#ffb74d";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(game.width / 2 - 150, game.height - 64, 300, 36);

    ctx.fillStyle = "#ffe082";
    ctx.font = "bold 15px system-ui, sans-serif";
    const msg = game.inShelter
      ? "Inside shelter - Press Space to leave"
      : "Press Space to enter shelter";
    ctx.fillText(msg, game.width / 2, game.height - 41);
  }
}

function renderObstacles() {
  for (const obs of game.obstacles) {
    ctx.save();
    if (obs.type === "wall") {
      ctx.fillStyle = "#455a64";
      ctx.fillRect(obs.x, obs.y, obs.width, obs.height);
      ctx.strokeStyle = "#78909c";
      ctx.lineWidth = 2;
      ctx.strokeRect(obs.x, obs.y, obs.width, obs.height);
    } else if (obs.type === "rock") {
      const cx = obs.x + obs.width / 2;
      const cy = obs.y + obs.height / 2;
      ctx.beginPath();
      ctx.moveTo(cx, obs.y + 2);
      ctx.lineTo(obs.x + obs.width - 4, obs.y + obs.height * 0.35);
      ctx.lineTo(obs.x + obs.width - 6, obs.y + obs.height - 4);
      ctx.lineTo(obs.x + 6, obs.y + obs.height - 2);
      ctx.lineTo(obs.x + 4, obs.y + obs.height * 0.4);
      ctx.closePath();
      ctx.fillStyle = "#607d8b";
      ctx.fill();
      ctx.strokeStyle = "#90a4ae";
      ctx.lineWidth = 2;
      ctx.stroke();
    } else if (obs.type === "tree") {
      const cx = obs.x + obs.width / 2;
      const trunkW = obs.width * 0.28;
      const trunkH = obs.height * 0.35;
      ctx.fillStyle = "#5d4037";
      ctx.fillRect(cx - trunkW / 2, obs.y + obs.height - trunkH, trunkW, trunkH);
      ctx.beginPath();
      ctx.arc(cx, obs.y + obs.height * 0.42, obs.width * 0.45, 0, Math.PI * 2);
      ctx.fillStyle = "#2e7d32";
      ctx.fill();
      ctx.strokeStyle = "#66bb6a";
      ctx.lineWidth = 2;
      ctx.stroke();
    } else if (obs.type === "shelter") {
      // Shelter body
      ctx.fillStyle = "#37474f";
      ctx.fillRect(obs.x, obs.y, obs.width, obs.height);
      ctx.strokeStyle = "#90a4ae";
      ctx.lineWidth = 2;
      ctx.strokeRect(obs.x, obs.y, obs.width, obs.height);

      // Roof accent
      ctx.fillStyle = "#263238";
      ctx.fillRect(obs.x + 6, obs.y + 6, obs.width - 12, obs.height - 20);

      // Clearly visible entrance
      if (game.shelter) {
        const ent = game.shelter.entrance;
        ctx.fillStyle = "#ffb74d";
        ctx.fillRect(ent.x, ent.y - 6, ent.width, ent.height);
        ctx.strokeStyle = "#ffe082";
        ctx.lineWidth = 2;
        ctx.strokeRect(ent.x, ent.y - 6, ent.width, ent.height);
      }
    } else {
      ctx.fillStyle = "#8d6e63";
      ctx.fillRect(obs.x, obs.y, obs.width, obs.height);
      ctx.strokeStyle = "#bcaaa4";
      ctx.lineWidth = 2;
      ctx.strokeRect(obs.x, obs.y, obs.width, obs.height);
      ctx.beginPath();
      ctx.moveTo(obs.x, obs.y);
      ctx.lineTo(obs.x + obs.width, obs.y + obs.height);
      ctx.moveTo(obs.x + obs.width, obs.y);
      ctx.lineTo(obs.x, obs.y + obs.height);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function render() {
  renderBackground();
  renderObstacles();
  renderPlayer();
  renderUI();
}

function gameLoop(timestamp) {
  if (!game.lastTime) {
    game.lastTime = timestamp;
  }

  const dt = Math.min((timestamp - game.lastTime) / 1000, 0.1);
  game.lastTime = timestamp;

  update(dt);
  render();

  requestAnimationFrame(gameLoop);
}

window.addEventListener("resize", resizeCanvas);
window.addEventListener("keydown", handleKeyDown);
window.addEventListener("keyup", handleKeyUp);

resizeCanvas();
requestAnimationFrame(gameLoop);
