const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const keyStatusEl = document.getElementById('key-status');
const gameStateEl = document.getElementById('game-state');
const overlayEl = document.getElementById('overlay');
const overlayTitleEl = document.getElementById('overlay-title');
const overlayMessageEl = document.getElementById('overlay-message');
const restartBtn = document.getElementById('restart-btn');

const keys = {};
const mouse = { x: canvas.width / 2, y: canvas.height / 2 };

let lastTime = 0;
let gameOver = false;
let flickerTimer = 0;
let lightFlicker = 1;

const walls = [
    { x: 160, y: 110, w: 30, h: 190 },
    { x: 160, y: 380, w: 30, h: 130 },
    { x: 330, y: 200, w: 160, h: 30 },
    { x: 330, y: 380, w: 160, h: 30 },
    { x: 600, y: 110, w: 30, h: 190 },
    { x: 600, y: 380, w: 30, h: 130 }
];

const exitDoor = {
    x: canvas.width - 36,
    y: canvas.height / 2 - 40,
    w: 24,
    h: 80
};

let player;
let keyItem;
let monster;

function initGame() {
    player = {
        x: 60,
        y: canvas.height / 2,
        radius: 14,
        speed: 190,
        hasKey: false
    };

    keyItem = {
        x: 410,
        y: 295,
        radius: 9,
        collected: false
    };

    monster = {
        x: 690,
        y: 120,
        radius: 16,
        speed: 95,
        vx: 0,
        vy: 1
    };

    gameOver = false;
    keyStatusEl.textContent = 'Key: Missing';
    keyStatusEl.classList.remove('collected');
    gameStateEl.textContent = 'Find the key to unlock the exit';
    overlayEl.classList.add('hidden');
}

window.addEventListener('keydown', (e) => {
    keys[e.key.toLowerCase()] = true;
});

window.addEventListener('keyup', (e) => {
    keys[e.key.toLowerCase()] = false;
});

canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = e.clientX - rect.left;
    mouse.y = e.clientY - rect.top;
});

restartBtn.addEventListener('click', initGame);

function circleRectCollide(cx, cy, cr, rect) {
    const closestX = Math.max(rect.x, Math.min(cx, rect.x + rect.w));
    const closestY = Math.max(rect.y, Math.min(cy, rect.y + rect.h));
    const dx = cx - closestX;
    const dy = cy - closestY;
    return dx * dx + dy * dy < cr * cr;
}

function moveWithWalls(entity, dx, dy) {
    const nextX = entity.x + dx;
    const clampedX = Math.max(entity.radius + 8, Math.min(canvas.width - entity.radius - 8, nextX));
    if (!walls.some((w) => circleRectCollide(clampedX, entity.y, entity.radius, w))) {
        entity.x = clampedX;
    }

    const nextY = entity.y + dy;
    const clampedY = Math.max(entity.radius + 8, Math.min(canvas.height - entity.radius - 8, nextY));
    if (!walls.some((w) => circleRectCollide(entity.x, clampedY, entity.radius, w))) {
        entity.y = clampedY;
    }
}

function endGame(won) {
    gameOver = true;
    overlayEl.classList.remove('hidden');
    if (won) {
        overlayTitleEl.textContent = 'YOU ESCAPED';
        overlayTitleEl.style.color = '#69db7c';
        overlayMessageEl.textContent = 'You unlocked the heavy basement door and made it out alive.';
    } else {
        overlayTitleEl.textContent = 'CAUGHT IN THE DARK';
        overlayTitleEl.style.color = '#c92a2a';
        overlayMessageEl.textContent = 'Something in the basement found you before you could escape.';
    }
}

function update(dt) {
    if (gameOver) return;

    // Subtle flashlight flicker
    flickerTimer += dt;
    if (flickerTimer > 0.12) {
        flickerTimer = 0;
        lightFlicker = Math.random() < 0.08 ? 0.65 : 0.94 + Math.random() * 0.06;
    }

    // Player movement
    let moveX = 0;
    let moveY = 0;
    if (keys['w'] || keys['arrowup']) moveY -= 1;
    if (keys['s'] || keys['arrowdown']) moveY += 1;
    if (keys['a'] || keys['arrowleft']) moveX -= 1;
    if (keys['d'] || keys['arrowright']) moveX += 1;

    if (moveX !== 0 || moveY !== 0) {
        const len = Math.hypot(moveX, moveY);
        moveX = (moveX / len) * player.speed * dt;
        moveY = (moveY / len) * player.speed * dt;
        moveWithWalls(player, moveX, moveY);
    }

    // Key collection
    if (!keyItem.collected) {
        const distToKey = Math.hypot(player.x - keyItem.x, player.y - keyItem.y);
        if (distToKey < player.radius + keyItem.radius + 4) {
            keyItem.collected = true;
            player.hasKey = true;
            keyStatusEl.textContent = 'Key: Collected';
            keyStatusEl.classList.add('collected');
            gameStateEl.textContent = 'Get to the exit door on the right!';
        }
    }

    // Monster stalks player slowly
    const toPlayerX = player.x - monster.x;
    const toPlayerY = player.y - monster.y;
    const distToPlayer = Math.hypot(toPlayerX, toPlayerY);

    if (distToPlayer > 0) {
        const stepX = (toPlayerX / distToPlayer) * monster.speed * dt;
        const stepY = (toPlayerY / distToPlayer) * monster.speed * dt;
        moveWithWalls(monster, stepX, stepY);
    }

    if (distToPlayer < player.radius + monster.radius - 2) {
        endGame(false);
        return;
    }

    // Exit door check
    if (player.hasKey && circleRectCollide(player.x, player.y, player.radius, exitDoor)) {
        endGame(true);
    }
}

function drawBasementFloor() {
    ctx.fillStyle = '#0c0d11';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle concrete tile grid
    ctx.strokeStyle = '#15171e';
    ctx.lineWidth = 1;
    for (let x = 0; x < canvas.width; x += 40) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, canvas.height);
        ctx.stroke();
    }
    for (let y = 0; y < canvas.height; y += 40) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(canvas.width, y);
        ctx.stroke();
    }

    // Outer basement border
    ctx.strokeStyle = '#232630';
    ctx.lineWidth = 12;
    ctx.strokeRect(0, 0, canvas.width, canvas.height);
}

function drawWalls() {
    for (const w of walls) {
        ctx.fillStyle = '#1c1f26';
        ctx.fillRect(w.x, w.y, w.w, w.h);
        ctx.strokeStyle = '#2c303b';
        ctx.lineWidth = 2;
        ctx.strokeRect(w.x, w.y, w.w, w.h);
    }
}

function drawExitDoor() {
    ctx.fillStyle = player.hasKey ? '#2b8a3e' : '#4a1c1c';
    ctx.fillRect(exitDoor.x, exitDoor.y, exitDoor.w, exitDoor.h);
    ctx.strokeStyle = player.hasKey ? '#69db7c' : '#8c2f2f';
    ctx.lineWidth = 2;
    ctx.strokeRect(exitDoor.x, exitDoor.y, exitDoor.w, exitDoor.h);
}

function drawKey() {
    if (keyItem.collected) return;
    ctx.save();
    ctx.fillStyle = '#d4af37';
    ctx.beginPath();
    ctx.arc(keyItem.x, keyItem.y, keyItem.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff3bf';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
}

function drawEntities() {
    // Monster
    ctx.fillStyle = '#7a1212';
    ctx.beginPath();
    ctx.arc(monster.x, monster.y, monster.radius, 0, Math.PI * 2);
    ctx.fill();

    // Glowing monster eyes
    ctx.fillStyle = '#ff4d4d';
    ctx.beginPath();
    ctx.arc(monster.x - 5, monster.y - 3, 2.5, 0, Math.PI * 2);
    ctx.arc(monster.x + 5, monster.y - 3, 2.5, 0, Math.PI * 2);
    ctx.fill();

    // Player
    ctx.fillStyle = '#ced4da';
    ctx.beginPath();
    ctx.arc(player.x, player.y, player.radius, 0, Math.PI * 2);
    ctx.fill();
}

function drawDarkness() {
    const angle = Math.atan2(mouse.y - player.y, mouse.x - player.x);

    ctx.save();
    // Ambient darkness layer
    const darkness = ctx.createRadialGradient(
        player.x,
        player.y,
        35 * lightFlicker,
        player.x,
        player.y,
        250 * lightFlicker
    );
    darkness.addColorStop(0, 'rgba(0, 0, 0, 0.05)');
    darkness.addColorStop(0.55, 'rgba(0, 0, 0, 0.72)');
    darkness.addColorStop(1, 'rgba(0, 0, 0, 0.97)');

    ctx.fillStyle = darkness;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle directional flashlight beam
    ctx.globalCompositeOperation = 'lighter';
    const beam = ctx.createRadialGradient(player.x, player.y, 10, player.x, player.y, 260);
    beam.addColorStop(0, `rgba(255, 240, 200, ${0.14 * lightFlicker})`);
    beam.addColorStop(1, 'rgba(255, 240, 200, 0)');

    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(player.x, player.y);
    ctx.arc(player.x, player.y, 260, angle - 0.38, angle + 0.38);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
}

function draw() {
    drawBasementFloor();
    drawWalls();
    drawExitDoor();
    drawKey();
    drawEntities();
    drawDarkness();
}

function gameLoop(timestamp) {
    const dt = Math.min((timestamp - lastTime) / 1000, 0.05);
    lastTime = timestamp;

    update(dt);
    draw();

    requestAnimationFrame(gameLoop);
}

initGame();
requestAnimationFrame((timestamp) => {
    lastTime = timestamp;
    requestAnimationFrame(gameLoop);
});
