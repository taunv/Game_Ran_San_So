const canvas = document.getElementById('snakeCanvas');
const ctx = canvas.getContext('2d');
const snakeLenEl = document.getElementById('snake-len');
const scoreEl = document.getElementById('score');
const overlay = document.getElementById('overlay');
const finalScoreEl = document.getElementById('final-score');

// Audio
const sndEat = document.getElementById('snd-eat');
const sndDie = document.getElementById('snd-die');
const sndBg = document.getElementById('snd-bg');

// Cấu hình lưới
let gridSize; 
let rows, cols;
let snake = [];
let foods = [];
let direction = 'right';
let nextDirection = 'right';
let isRunning = false;
let score = 0;
let currentLen = 10;

// --- BIẾN QUẢN LÝ TỐC ĐỘ ---
let gameTimeout; 
let baseSpeed = 250; // Tốc độ bắt đầu (chậm: 250ms/bước)

function initCanvas() {
    const area = document.getElementById('game-area');
    canvas.width = area.clientWidth;
    canvas.height = area.clientHeight;
    gridSize = 25; 
    cols = Math.floor(canvas.width / gridSize);
    rows = Math.floor(canvas.height / gridSize);
}

function toggleGame() {
    if (isRunning) stopGame();
    else startGame();
}

function startGame() {
    initCanvas();
    currentLen = 10;
    score = 0;
    direction = 'right';
    nextDirection = 'right';
    snake = [];
    foods = [];
    
    let startX = Math.floor(cols / 4);
    let startY = Math.floor(rows / 2);
    for (let i = 0; i < currentLen; i++) {
        snake.push({ x: startX - i, y: startY });
    }

    foods = [];
    spawnFood(); spawnFood(); spawnFood();

    isRunning = true;
    overlay.classList.add('hidden');
    document.getElementById('btn-start').innerText = "DỪNG";
    sndBg.play().catch(() => {});
    
    // Bắt đầu vòng lặp game
    gameStep(); 
}

// --- VÒNG LẶP GAME TỰ ĐIỀU CHỈNH TỐC ĐỘ ---
function gameStep() {
    if (!isRunning) return;

    update(); // Xử lý logic di chuyển, ăn mồi

    // Tính toán tốc độ dựa trên điểm số
    // Cứ mỗi 50 điểm thì trừ đi 30ms (nhanh hơn)
    // Tốc độ tối đa giới hạn ở 60ms để không bị quá nhanh đến mức không chơi được
    let speedBoost = Math.floor(score / 50) * 30;
    let currentSpeed = Math.max(60, baseSpeed - speedBoost);

    gameTimeout = setTimeout(gameStep, currentSpeed);
}

function stopGame() {
    isRunning = false;
    clearTimeout(gameTimeout);
    document.getElementById('btn-start').innerText = "BẮT ĐẦU";
    sndBg.pause();
}

function spawnFood() {
    const types = [
        { label: '+5', val: (l) => l + 5, color: '#2ed573' },
        { label: '-3', val: (l) => l - 3, color: '#ff4757' },
        { label: 'x2', val: (l) => l * 2, color: '#f1c40f' },
        { label: '/2', val: (l) => Math.floor(l / 2), color: '#ffa502' }
    ];
    
    const type = types[Math.floor(Math.random() * types.length)];
    let newX, newY;
    // Đảm bảo mồi không mọc đè lên thân rắn
    do {
        newX = Math.floor(Math.random() * cols);
        newY = Math.floor(Math.random() * rows);
    } while (snake.some(s => s.x === newX && s.y === newY));

    foods.push({ x: newX, y: newY, ...type });
}

function update() {
    direction = nextDirection;
    const head = { ...snake[0] };

    if (direction === 'right') head.x++;
    if (direction === 'left') head.x--;
    if (direction === 'up') head.y--;
    if (direction === 'down') head.y++;

    if (head.x < 0 || head.x >= cols || head.y < 0 || head.y >= rows || checkSelfCollision(head)) {
        gameOver();
        return;
    }

    snake.unshift(head);

    let ate = false;
    for (let i = 0; i < foods.length; i++) {
        if (head.x === foods[i].x && head.y === foods[i].y) {
            currentLen = foods[i].val(currentLen);
            foods.splice(i, 1);
            spawnFood();
            score += 10;
            ate = true;
            sndEat.currentTime = 0;
            sndEat.play().catch(()=>{});
            break;
        }
    }

    while (snake.length > currentLen) {
        snake.pop();
    }

    if (currentLen <= 0) {
        gameOver();
    }

    updateUI();
    draw();
}

function checkSelfCollision(head) {
    // Chỉ kiểm tra va chạm với thân (bỏ qua đầu)
    for (let i = 1; i < snake.length; i++) {
        if (snake[i].x === head.x && snake[i].y === head.y) return true;
    }
    return false;
}

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Vẽ mồi
    foods.forEach(f => {
        ctx.fillStyle = f.color;
        ctx.fillRect(f.x * gridSize + 2, f.y * gridSize + 2, gridSize - 4, gridSize - 4);
        ctx.fillStyle = "white";
        ctx.font = "bold 12px Arial";
        ctx.textAlign = "center";
        ctx.fillText(f.label, f.x * gridSize + gridSize/2, f.y * gridSize + gridSize/2 + 5);
    });

    // Vẽ rắn
    snake.forEach((seg, i) => {
        ctx.fillStyle = (i === 0) ? "#fff" : "#00d2ff";
        if (i > 0) ctx.globalAlpha = Math.max(0.2, 1 - (i / snake.length));
        ctx.beginPath();
        // Vẽ bo góc cho thân rắn nhìn sinh động hơn
        const r = 5;
        ctx.roundRect(seg.x * gridSize + 1, seg.y * gridSize + 1, gridSize - 2, gridSize - 2, r);
        ctx.fill();
    });
    ctx.globalAlpha = 1;
}

function updateUI() {
    snakeLenEl.innerText = Math.max(0, currentLen);
    scoreEl.innerText = score;
}

function gameOver() {
    stopGame();
    sndDie.play().catch(()=>{});
    finalScoreEl.innerText = score;
    overlay.classList.remove('hidden');
}

function changeDir(dir) {
    if (dir === 'up' && direction !== 'down') nextDirection = 'up';
    if (dir === 'down' && direction !== 'up') nextDirection = 'down';
    if (dir === 'left' && direction !== 'right') nextDirection = 'left';
    if (dir === 'right' && direction !== 'left') nextDirection = 'right';
}

window.addEventListener('keydown', e => {
    if (e.key === 'ArrowUp') changeDir('up');
    if (e.key === 'ArrowDown') changeDir('down');
    if (e.key === 'ArrowLeft') changeDir('left');
    if (e.key === 'ArrowRight') changeDir('right');
});

window.onload = () => { initCanvas(); updateUI(); };