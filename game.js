const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const startScreen = document.getElementById('start-screen');
const gameOverScreen = document.getElementById('game-over-screen');
const upgradeScreen = document.getElementById('upgrade-screen');
const upgradeOptionsEl = document.getElementById('upgrade-options');
const startBtn = document.getElementById('start-btn');
const restartBtn = document.getElementById('restart-btn');
const scoreEl = document.getElementById('score');
const levelValEl = document.getElementById('level-val');
const finalScoreEl = document.getElementById('final-score');
const healthFill = document.getElementById('health-fill');
const xpFill = document.getElementById('xp-fill');
const langToggle = document.getElementById('lang-toggle');

const pauseScreen = document.getElementById('pause-screen');
const pauseBtn = document.getElementById('pause-btn');
const resumeBtn = document.getElementById('resume-btn');

const i18n = {
    en: {
        title: "NEON ACE",
        controls_header: "CONTROLS",
        move_label: "MOVE",
        fire_label: "FIRE",
        pause_label: "PAUSE",
        pu_header: "POWER-UPS",
        pu_repair: "REPAIR +30 HP",
        pu_triple: "TRIPLE SHOT (10s)",
        pu_shield: "SHIELD (8s)",
        pu_bomb: "SCREEN CLEAR",
        pu_rapid: "OVERCLOCK (8s)",
        pu_homing: "HOMING (10s)",
        pu_wave: "WAVE SHOT (10s)",
        mechanics_header: "MECHANICS",
        mech_xp: "Kill enemies to gain XP",
        mech_level: "Level up to choose upgrades",
        mech_hp: "Keep HP above zero",
        launch_btn: "LAUNCH MISSION",
        failed_header: "MISSION FAILED",
        score_label: "SCORE",
        restart_btn: "REDEPLOY",
        hp_label: "HP",
        level_up_header: "LEVEL UP!",
        choose_upgrade: "CHOOSE AN ENHANCEMENT",
        paused_header: "PAUSED",
        resume_btn: "RESUME",
        upgrades: {
            fire_rate: { title: "Rapid Fire", desc: "Decrease reload time by 15%", icon: "⚡", type: "attack" },
            speed: { title: "Engine Boost", desc: "Increase movement speed by 15%", icon: "🚀", type: "speed" },
            armor: { title: "Reinforced Armor", desc: "Increase Max HP by 20 & Repair", icon: "🛡️", type: "defense" },
            bullet_size: { title: "Wide Rounds", desc: "Increase bullet size and impact", icon: "🔥", type: "attack" }
        }
    },
    zh: {
        title: "霓虹王牌",
        controls_header: "操作說明",
        move_label: "移動",
        fire_label: "射擊",
        pause_label: "暫停遊戲",
        pu_header: "強化道具",
        pu_repair: "修復 +30 HP",
        pu_triple: "三連發 (10秒)",
        pu_shield: "能量護盾 (8秒)",
        pu_bomb: "全螢幕炸彈",
        pu_rapid: "超頻模式 (8秒)",
        pu_homing: "追蹤導彈 (10秒)",
        pu_wave: "波浪射擊 (10秒)",
        mechanics_header: "戰鬥機制",
        mech_xp: "擊落敵機獲得經驗值",
        mech_level: "升級後可選擇強化項",
        mech_hp: "血量歸零則任務失敗",
        launch_btn: "啟動任務",
        failed_header: "任務失敗",
        score_label: "分數",
        restart_btn: "重新出擊",
        hp_label: "血量",
        level_up_header: "等級提升！",
        choose_upgrade: "請選擇一項強化",
        paused_header: "遊戲暫停",
        resume_btn: "繼續遊戲",
        upgrades: {
            fire_rate: { title: "快速射擊", desc: "裝填速度加快 15%", icon: "⚡", type: "attack" },
            speed: { title: "引擎強化", desc: "移動速度提升 15%", icon: "🚀", type: "speed" },
            armor: { title: "強化裝甲", desc: "血量上限 +20 並修復部分生命", icon: "🛡️", type: "defense" },
            bullet_size: { title: "擴張彈頭", desc: "子彈體積與判定範圍增加", icon: "🔥", type: "attack" }
        }
    }
};

let currentLang = 'zh';
function setLanguage(lang) {
    currentLang = lang;
    document.querySelectorAll('[data-t]').forEach(el => {
        const key = el.getAttribute('data-t');
        if (i18n[lang][key]) el.innerText = i18n[lang][key];
    });
}
langToggle.addEventListener('click', () => setLanguage(currentLang === 'en' ? 'zh' : 'en'));

const COLORS = {
    blue: '#00f3ff',
    pink: '#ff00ff',
    green: '#39ff14',
    yellow: '#ffff00',
    white: '#ffffff',
    red: '#ff4444',
    purple: '#a020f0'
};

let gameRunning = false;
let isPaused = false;
let score = 0;
let level = 1;
let xp = 0;
let xpToNextLevel = 1000;
let animationId;
let spawnTimer = 0;
let tripleShotTimer = 0;
let shieldTimer = 0;
let rapidFireTimer = 0;
let homingTimer = 0;
let waveTimer = 0;
let enemies = [];
let enemyBullets = [];
let obstacles = [];
let powerUps = [];
let particles = [];
let player;
let stars = [];

const keys = {};
window.addEventListener('keydown', e => {
    if(['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    keys[e.code] = true;
});
window.addEventListener('keyup', e => keys[e.code] = false);

function resize() {
    canvas.width = canvas.parentElement.clientWidth;
    canvas.height = canvas.parentElement.clientHeight;
    initStars();
}
window.addEventListener('resize', resize);

function initStars() {
    stars = [];
    for (let i = 0; i < 100; i++) {
        stars.push({
            x: Math.random() * canvas.width,
            y: Math.random() * canvas.height,
            size: Math.random() * 2,
            speed: Math.random() * 2 + 0.5
        });
    }
}

class Player {
    constructor() { this.reset(); }
    reset() {
        this.x = canvas.width / 2; this.y = canvas.height - 100;
        this.speed = 6; this.health = 100; this.maxHealth = 100;
        this.bullets = []; this.lastFired = 0; this.fireRate = 150;
        this.bulletRadius = 4;
    }
    update() {
        if (keys['ArrowLeft'] || keys['KeyA']) this.x -= this.speed;
        if (keys['ArrowRight'] || keys['KeyD']) this.x += this.speed;
        if (keys['ArrowUp'] || keys['KeyW']) this.y -= this.speed;
        if (keys['ArrowDown'] || keys['KeyS']) this.y += this.speed;
        this.x = Math.max(20, Math.min(canvas.width - 20, this.x));
        this.y = Math.max(20, Math.min(canvas.height - 20, this.y));
        const now = performance.now();
        let effectiveFireRate = this.fireRate;
        if (rapidFireTimer > 0) effectiveFireRate = Math.min(70, this.fireRate * 0.5);
        
        if (keys['Space'] && now - this.lastFired > effectiveFireRate) { this.shoot(); this.lastFired = now; }
        for (let i = this.bullets.length - 1; i >= 0; i--) {
            this.bullets[i].update();
            if (this.bullets[i].y < -50 || this.bullets[i].y > canvas.height + 50 || this.bullets[i].x < -50 || this.bullets[i].x > canvas.width + 50) {
                this.bullets.splice(i, 1);
            }
        }
    }
    shoot() {
        const r = this.bulletRadius;
        const bSpeed = rapidFireTimer > 0 ? -18 : -14;
        const color = rapidFireTimer > 0 ? COLORS.pink : COLORS.blue;
        let bType = 'normal';
        if (homingTimer > 0) bType = 'homing';
        else if (waveTimer > 0) bType = 'wave';

        if (tripleShotTimer > 0) {
            this.bullets.push(new Bullet(this.x, this.y - 20, bSpeed, color, r, bType, 0));
            this.bullets.push(new Bullet(this.x - 15, this.y - 10, bSpeed, tripleShotTimer > 0 ? COLORS.yellow : color, r, bType, -0.2));
            this.bullets.push(new Bullet(this.x + 15, this.y - 10, bSpeed, tripleShotTimer > 0 ? COLORS.yellow : color, r, bType, 0.2));
        } else {
            this.bullets.push(new Bullet(this.x, this.y - 20, bSpeed, color, r, bType, 0));
        }
    }
    draw() {
        ctx.save(); ctx.translate(this.x, this.y);
        ctx.shadowBlur = 15; ctx.shadowColor = COLORS.blue;
        ctx.beginPath(); ctx.moveTo(0, -20); ctx.lineTo(-20, 20); ctx.lineTo(20, 20); ctx.closePath();
        ctx.strokeStyle = COLORS.blue; ctx.lineWidth = 3; ctx.stroke();
        if (Math.random() > 0.3) {
            ctx.beginPath(); ctx.moveTo(-10, 20); ctx.lineTo(0, 35); ctx.lineTo(10, 20);
            ctx.strokeStyle = rapidFireTimer > 0 ? COLORS.yellow : COLORS.pink; ctx.stroke();
        }
        if (shieldTimer > 0) {
            ctx.restore(); ctx.save(); ctx.translate(this.x, this.y);
            ctx.beginPath(); ctx.arc(0, 0, 40, 0, Math.PI * 2);
            ctx.strokeStyle = COLORS.blue; ctx.lineWidth = 2; ctx.setLineDash([5, 5]); ctx.rotate(performance.now() * 0.005); ctx.stroke();
            ctx.beginPath(); ctx.arc(0, 0, 35, 0, Math.PI * 2); ctx.globalAlpha = 0.2; ctx.fillStyle = COLORS.blue; ctx.fill();
        }
        ctx.restore();
        this.bullets.forEach(bullet => bullet.draw());
    }
}

class Bullet {
    constructor(x, y, speed, color, radius, type = 'normal', angle = 0) {
        this.x = x; this.y = y; this.speed = speed; this.color = color; this.radius = radius;
        this.type = type; this.angle = angle; this.vx = Math.sin(angle) * Math.abs(speed); this.vy = Math.cos(angle) * speed;
        this.birth = performance.now();
    }
    update() {
        if (this.type === 'homing') {
            let target = null; let minDist = Infinity;
            enemies.forEach(e => { let d = Math.hypot(e.x - this.x, e.y - this.y); if (d < minDist) { minDist = d; target = e; } });
            if (target) {
                let dx = target.x - this.x; let dy = target.y - this.y; let dist = Math.hypot(dx, dy);
                this.vx = (this.vx * 0.9) + (dx / dist * 5); this.vy = (this.vy * 0.9) + (dy / dist * 5);
            }
            this.x += this.vx; this.y += this.vy;
        } else if (this.type === 'wave') {
            this.y += this.vy;
            this.x += Math.sin((performance.now() - this.birth) * 0.01) * 8 + (this.vx);
        } else {
            this.x += this.vx; this.y += this.vy;
        }
    }
    draw() {
        ctx.save(); ctx.shadowBlur = 10; ctx.shadowColor = this.color;
        ctx.fillStyle = this.color; ctx.beginPath(); ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
    }
}

class Enemy {
    constructor(type) {
        this.type = type; this.x = Math.random() * (canvas.width - 60) + 30; this.y = -50;
        this.lastShot = 0;
        switch(type) {
            case 'fast': this.speed = 5.5; this.health = 1; this.color = COLORS.pink; this.xp = 150; this.radius = 15; break;
            case 'tank': this.speed = 1.2; this.health = 7; this.color = COLORS.yellow; this.xp = 600; this.radius = 28; break;
            case 'zigzag': this.speed = 3; this.health = 2; this.color = COLORS.blue; this.xp = 250; this.radius = 15; this.offset = Math.random()*Math.PI*2; break;
            case 'striker': this.speed = 2.2; this.health = 2; this.color = COLORS.red; this.xp = 350; this.radius = 20; break;
            default: this.speed = 2.5; this.health = 2; this.color = COLORS.green; this.xp = 100; this.radius = 15;
        }
    }
    update() {
        this.y += this.speed;
        if (this.type === 'zigzag') this.x += Math.sin(this.y * 0.05 + this.offset) * 5;
        if (this.type === 'striker') {
            const now = performance.now();
            if (now - this.lastShot > 1800) {
                enemyBullets.push(new Bullet(this.x, this.y + 20, 6, COLORS.red, 5));
                this.lastShot = now;
            }
        }
    }
    draw() {
        ctx.save(); ctx.translate(this.x, this.y); ctx.shadowBlur = 10; ctx.shadowColor = this.color; ctx.beginPath();
        if (this.type === 'fast') { ctx.moveTo(0, -15); ctx.lineTo(15, 0); ctx.lineTo(0, 15); ctx.lineTo(-15, 0); }
        else if (this.type === 'tank') { ctx.rect(-25, -25, 50, 50); ctx.stroke(); ctx.beginPath(); ctx.rect(-15, -15, 30, 30); }
        else if (this.type === 'zigzag') { ctx.moveTo(0, -15); ctx.lineTo(15, 10); ctx.lineTo(-15, 10); }
        else if (this.type === 'striker') { ctx.moveTo(0, 20); ctx.lineTo(18, -10); ctx.lineTo(0, 0); ctx.lineTo(-18, -10); }
        else { for (let i = 0; i < 6; i++) { const angle = (Math.PI / 3) * i; ctx.lineTo(15 * Math.cos(angle), 15 * Math.sin(angle)); } }
        ctx.closePath(); ctx.strokeStyle = this.color; ctx.lineWidth = 3; ctx.stroke(); ctx.restore();
    }
}

class Obstacle {
    constructor() {
        this.x = Math.random() * (canvas.width - 100) + 50; this.y = -80;
        this.speed = 1 + Math.random(); this.radius = 30 + Math.random() * 20;
        this.health = 6; this.angle = 0; this.rotationSpeed = (Math.random() - 0.5) * 0.05; this.xp = 300;
        this.vertices = []; const points = 8 + Math.floor(Math.random() * 5);
        for (let i = 0; i < points; i++) {
            const ang = (i / points) * Math.PI * 2;
            const dist = this.radius * (0.8 + Math.random() * 0.4);
            this.vertices.push({ x: Math.cos(ang) * dist, y: Math.sin(ang) * dist });
        }
    }
    update() { this.y += this.speed; this.angle += this.rotationSpeed; }
    draw() {
        ctx.save(); ctx.translate(this.x, this.y); ctx.rotate(this.angle); ctx.shadowBlur = 5; ctx.shadowColor = 'white';
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(this.vertices[0].x, this.vertices[0].y);
        for (let i = 1; i < this.vertices.length; i++) ctx.lineTo(this.vertices[i].x, this.vertices[i].y);
        ctx.closePath(); ctx.stroke(); ctx.restore();
    }
}

class Particle {
    constructor(x, y, color) {
        this.x = x; this.y = y; this.color = color;
        this.vx = (Math.random() - 0.5) * 8; this.vy = (Math.random() - 0.5) * 8; this.alpha = 1;
    }
    update() { this.x += this.vx; this.y += this.vy; this.alpha -= 0.03; }
    draw() { ctx.save(); ctx.globalAlpha = this.alpha; ctx.fillStyle = this.color; ctx.beginPath(); ctx.arc(this.x, this.y, 2, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
}

class PowerUp {
    constructor(x, y, type) { 
        this.x = x; this.y = y; this.type = type; this.color = COLORS.white; this.label = '?';
        switch(type) {
            case 'health': this.color = COLORS.green; this.label = '+'; break;
            case 'triple': this.color = COLORS.yellow; this.label = '3'; break;
            case 'shield': this.color = COLORS.blue; this.label = 'S'; break;
            case 'bomb': this.color = COLORS.red; this.label = 'B'; break;
            case 'rapid': this.color = COLORS.pink; this.label = '⚡'; break;
            case 'homing': this.color = COLORS.blue; this.label = 'H'; break;
            case 'wave': this.color = COLORS.yellow; this.label = 'W'; break;
        }
    }
    update() { this.y += 2; }
    draw() {
        ctx.save(); ctx.shadowBlur = 15; ctx.shadowColor = this.color; ctx.strokeStyle = this.color; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(this.x, this.y, 14, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = this.color; ctx.textAlign = 'center'; ctx.font = 'bold 16px Arial'; ctx.fillText(this.label, this.x, this.y + 6); ctx.restore();
    }
}

player = new Player();
resize();

function createExplosion(x, y, color, count = 15) { for (let i = 0; i < count; i++) particles.push(new Particle(x, y, color)); }
function updateHealthBar() { healthFill.style.width = `${Math.max(0, (player.health / player.maxHealth) * 100)}%`; healthFill.style.backgroundColor = player.health < player.maxHealth * 0.3 ? COLORS.pink : COLORS.green; }
function updateXPBar() { xpFill.style.width = `${(xp / xpToNextLevel) * 100}%`; }
function gainXP(amount) { xp += amount; if (xp >= xpToNextLevel) { xp -= xpToNextLevel; level++; if (levelValEl) levelValEl.innerText = level; xpToNextLevel = Math.floor(xpToNextLevel * 1.2); showUpgradeScreen(); } updateXPBar(); }

function showUpgradeScreen() {
    isPaused = true; upgradeScreen.classList.remove('hidden'); upgradeOptionsEl.innerHTML = '';
    const options = ['fire_rate', 'speed', 'armor', 'bullet_size'];
    const shuffled = options.sort(() => 0.5 - Math.random()).slice(0, 3);
    shuffled.forEach(optKey => {
        const upgrade = i18n[currentLang].upgrades[optKey];
        const card = document.createElement('div'); card.className = `upgrade-card ${upgrade.type}`;
        card.innerHTML = `<div class="icon-box">${upgrade.icon}</div><h3>${upgrade.title}</h3><p>${upgrade.desc}</p>`;
        card.onclick = () => applyUpgrade(optKey); upgradeOptionsEl.appendChild(card);
    });
}

function applyUpgrade(type) {
    switch(type) {
        case 'fire_rate': player.fireRate *= 0.85; break;
        case 'speed': player.speed *= 1.15; break;
        case 'armor': player.maxHealth += 20; player.health = Math.min(player.maxHealth, player.health + 40); break;
        case 'bullet_size': player.bulletRadius += 2; break;
    }
    updateHealthBar(); upgradeScreen.classList.add('hidden'); isPaused = false; loop();
}

function useBomb() {
    createExplosion(canvas.width / 2, canvas.height / 2, COLORS.white, 100);
    enemies.forEach(e => { gainXP(e.xp); createExplosion(e.x, e.y, e.color); score += 100; });
    obstacles.forEach(o => { gainXP(o.xp); createExplosion(o.x, o.y, 'white'); score += 200; });
    enemies = []; obstacles = []; enemyBullets = []; scoreEl.innerText = score;
    ctx.save(); ctx.fillStyle = 'rgba(255, 255, 255, 0.5)'; ctx.fillRect(0, 0, canvas.width, canvas.height); ctx.restore();
}

function checkCollisions() {
    for (let i = player.bullets.length - 1; i >= 0; i--) {
        const b = player.bullets[i]; let bulletRemoved = false;
        for (let j = enemies.length - 1; j >= 0; j--) {
            const e = enemies[j];
            if (Math.hypot(b.x - e.x, b.y - e.y) < e.radius + b.radius + 5) {
                e.health--; if (!bulletRemoved) { player.bullets.splice(i, 1); bulletRemoved = true; }
                if (e.health <= 0) {
                    createExplosion(e.x, e.y, e.color);
                    if (Math.random() > 0.8) {
                        const types = ['health', 'triple', 'shield', 'bomb', 'rapid', 'homing', 'wave'];
                        const t = types[Math.floor(Math.random() * types.length)]; powerUps.push(new PowerUp(e.x, e.y, t));
                    }
                    gainXP(e.xp); enemies.splice(j, 1); score += 100; scoreEl.innerText = score;
                }
                break;
            }
        }
        if (bulletRemoved) continue;
        for (let j = obstacles.length - 1; j >= 0; j--) {
            const o = obstacles[j];
            if (Math.hypot(b.x - o.x, b.y - o.y) < o.radius + b.radius) {
                o.health--; if (!bulletRemoved) { player.bullets.splice(i, 1); bulletRemoved = true; }
                if (o.health <= 0) { createExplosion(o.x, o.y, 'white', 25); gainXP(o.xp); obstacles.splice(j, 1); score += 200; scoreEl.innerText = score; }
                break;
            }
        }
    }
    for (let i = enemyBullets.length - 1; i >= 0; i--) {
        const eb = enemyBullets[i];
        if (Math.hypot(eb.x - player.x, eb.y - player.y) < 25) {
            enemyBullets.splice(i, 1); if (shieldTimer <= 0) { player.health -= 15; updateHealthBar(); if (player.health <= 0) endGame(); }
            else createExplosion(eb.x, eb.y, COLORS.blue, 5);
        }
    }
    for (let i = enemies.length - 1; i >= 0; i--) {
        const e = enemies[i];
        if (Math.hypot(player.x - e.x, player.y - e.y) < e.radius + 20) {
            createExplosion(e.x, e.y, e.color); enemies.splice(i, 1);
            if (shieldTimer <= 0) { player.health -= 20; updateHealthBar(); if (player.health <= 0) endGame(); }
        }
    }
    for (let i = obstacles.length - 1; i >= 0; i--) {
        const o = obstacles[i];
        if (Math.hypot(player.x - o.x, player.y - o.y) < o.radius + 15) {
            createExplosion(o.x, o.y, 'white', 20); obstacles.splice(i, 1);
            if (shieldTimer <= 0) { player.health -= 40; updateHealthBar(); if (player.health <= 0) endGame(); }
        }
    }
    for (let i = powerUps.length - 1; i >= 0; i--) {
        const p = powerUps[i];
        if (Math.hypot(player.x - p.x, player.y - p.y) < 30) {
            switch(p.type) {
                case 'health': player.health = Math.min(player.maxHealth, player.health + 30); updateHealthBar(); break;
                case 'triple': tripleShotTimer = 600; break;
                case 'shield': shieldTimer = 480; break;
                case 'bomb': useBomb(); break;
                case 'rapid': rapidFireTimer = 480; break;
                case 'homing': homingTimer = 600; waveTimer = 0; break;
                case 'wave': waveTimer = 600; homingTimer = 0; break;
            }
            powerUps.splice(i, 1);
        }
    }
}

function spawnLogic() {
    spawnTimer++;
    if (spawnTimer % Math.max(15, 50 - level * 2) === 0) {
        const r = Math.random(); let type = 'normal';
        if (level >= 2 && r > 0.8) type = 'zigzag'; if (level >= 3 && r > 0.85) type = 'fast';
        if (level >= 4 && r > 0.9) type = 'striker'; if (level >= 5 && r > 0.95) type = 'tank';
        enemies.push(new Enemy(type));
    }
    if (spawnTimer % 180 === 0) obstacles.push(new Obstacle());
}

function togglePause() {
    if (!gameRunning) return; isPaused = !isPaused;
    if (isPaused) { pauseScreen.classList.remove('hidden'); } else { pauseScreen.classList.add('hidden'); loop(); }
}
pauseBtn.addEventListener('click', togglePause); resumeBtn.addEventListener('click', togglePause);
window.addEventListener('keydown', e => { if (e.code === 'KeyP') togglePause(); });

function drawBackground() {
    ctx.fillStyle = '#0b0e14'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = 'white';
    stars.forEach(star => {
        ctx.beginPath(); ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2); ctx.fill(); star.y += star.speed;
        if (star.y > canvas.height) { star.y = 0; star.x = Math.random() * canvas.width; }
    });
    ctx.strokeStyle = 'rgba(0, 243, 255, 0.05)'; ctx.lineWidth = 1;
    for (let i = 0; i < canvas.width; i += 50) { ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, canvas.height); ctx.stroke(); }
    for (let i = 0; i < canvas.height; i += 50) { ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(canvas.width, i); ctx.stroke(); }
}

function loop() {
    if (!gameRunning || isPaused) return; drawBackground(); player.update(); player.draw();
    for (let i = enemies.length - 1; i >= 0; i--) { enemies[i].update(); enemies[i].draw(); if (enemies[i].y > canvas.height + 50) enemies.splice(i, 1); }
    for (let i = enemyBullets.length - 1; i >= 0; i--) { enemyBullets[i].update(); enemyBullets[i].draw(); if (enemyBullets[i].y > canvas.height + 50) enemyBullets.splice(i, 1); }
    for (let i = obstacles.length - 1; i >= 0; i--) { obstacles[i].update(); obstacles[i].draw(); if (obstacles[i].y > canvas.height + 100) obstacles.splice(i, 1); }
    for (let i = powerUps.length - 1; i >= 0; i--) { powerUps[i].update(); powerUps[i].draw(); if (powerUps[i].y > canvas.height + 50) powerUps.splice(i, 1); }
    for (let i = particles.length - 1; i >= 0; i--) { particles[i].update(); particles[i].draw(); if (particles[i].alpha <= 0) particles.splice(i, 1); }
    checkCollisions(); spawnLogic();
    if (tripleShotTimer > 0) tripleShotTimer--; if (shieldTimer > 0) shieldTimer--;
    if (rapidFireTimer > 0) rapidFireTimer--; if (homingTimer > 0) homingTimer--; if (waveTimer > 0) waveTimer--;
    animationId = requestAnimationFrame(loop);
}

function startGame() {
    gameRunning = true; isPaused = false; score = 0; level = 1; xp = 0; xpToNextLevel = 1000;
    scoreEl.innerText = '0'; if (levelValEl) levelValEl.innerText = '1';
    player.reset(); enemies = []; enemyBullets = []; obstacles = []; powerUps = []; particles = [];
    tripleShotTimer = 0; shieldTimer = 0; rapidFireTimer = 0; homingTimer = 0; waveTimer = 0; spawnTimer = 0;
    updateHealthBar(); updateXPBar();
    startScreen.classList.add('hidden'); gameOverScreen.classList.add('hidden'); upgradeScreen.classList.add('hidden'); pauseScreen.classList.add('hidden');
    langToggle.style.display = 'none'; loop();
}

function endGame() { gameRunning = false; cancelAnimationFrame(animationId); finalScoreEl.innerText = score; gameOverScreen.classList.remove('hidden'); langToggle.style.display = 'block'; }
startBtn.addEventListener('click', startGame); restartBtn.addEventListener('click', startGame);
setLanguage('zh');
