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
    speed: 220,
  },
  keys: new Set(),
};

function resizeCanvas() {
  const dpr = window.devicePixelRatio || 1;
  game.width = window.innerWidth;
  game.height = window.innerHeight;

  canvas.width = Math.floor(game.width * dpr);
  canvas.height = Math.floor(game.height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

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

  game.player.x += dx * game.player.speed * dt;
  game.player.y += dy * game.player.speed * dt;

  game.player.x = Math.min(Math.max(game.player.x, game.player.radius), game.width - game.player.radius);
  game.player.y = Math.min(Math.max(game.player.y, game.player.radius), game.height - game.player.radius);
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
  }
}

function render() {
  renderBackground();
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
