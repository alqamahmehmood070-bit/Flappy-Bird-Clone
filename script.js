let canvas, ctx, bird, backgroundSystem, ground;
let obstacles = [], coins = [];
let lastTime = 0, frames = 0, score = 0, highScore = 0;
let runCoins = 0, totalCoins = 0; 
let gameState = 'splash'; 
let splashScreen, mainMenu, settingsScreen, storeScreen, difficultyScreen, countdownScreen, gameOverScreen, pauseScreen, creditsScreen;

// --- AUDIO SYSTEM ---
const audioFiles = {
    click: 'click.mp3',
    death: 'death.wav', 
    score: 'score.wav',
    flap: 'flap.wav' // --- UPDATE: Flap sound added here
};

const sfx = {};
function initAudio() {
    for (const key in audioFiles) {
        sfx[key] = new Audio();
        sfx[key].src = audioFiles[key];
        sfx[key].preload = 'auto'; 
        sfx[key].volume = 0.5;
    }
    if(sfx.death) sfx.death.volume = 1.0;
}

function playSound(soundObj) { 
    if (!gameSettings.sfx || !soundObj) return; 
    try { 
        soundObj.currentTime = 0; 
        if(soundObj.src.includes('2018-preview')) soundObj.volume = 1.0; 
        else soundObj.volume = (gameSettings.volume/100);
        let promise = soundObj.play();
        if (promise !== undefined) { promise.catch(error => { }); }
    } catch (e) { } 
}

// --- STORE DATA ---
let gameSettings = { 
    countdown: true, volume: 50, sfx: true, 
    birdColor: 'yellow', unlockedSkins: ['yellow'],
    theme: 'classic', unlockedThemes: ['classic']
};

const birdColors = {
    yellow: { body: '#FDD835', wing: '#FFF59D', belly: '#FFF9C4', name: 'CLASSIC' },
    red:    { body: '#E53935', wing: '#EF9A9A', belly: '#FFCDD2', name: 'RED RAGE' },
    blue:   { body: '#039BE5', wing: '#81D4FA', belly: '#E1F5FE', name: 'COOL BLUE' },
    green:  { body: '#7CB342', wing: '#DCEDC8', belly: '#F1F8E9', name: 'ALIEN' },
    purple: { body: '#8E24AA', wing: '#E1BEE7', belly: '#F3E5F5', name: 'WIZARD' },
    ninja:  { body: '#424242', wing: '#BDBDBD', belly: '#9E9E9E', name: 'NINJA' },
    gold:   { body: '#FFB300', wing: '#FFECB3', belly: '#FFF8E1', name: 'KING' }
};

const birdShopData = [
    { id: 'yellow', price: 0 }, { id: 'red', price: 50 }, { id: 'blue', price: 100 },
    { id: 'green', price: 150 }, { id: 'purple', price: 200 }, { id: 'ninja', price: 500 },
    { id: 'gold', price: 1000 }
];

const themeShopData = [
    { id: 'classic', name: 'CITY DAY', price: 0, type: 'city', colors: {skyStart:'#4ec0ca', skyEnd:'#96e6a1', nightStart:'#0f2027', nightEnd:'#203a43', bush:'#2ecc71', build:'#81d4fa'} },
    { id: 'neon', name: 'NEON CITY', price: 200, type: 'neon', colors: {skyStart:'#1a0033', skyEnd:'#330066', nightStart:'#000000', nightEnd:'#1a0033', bush:'#00e5ff', build:'#2a2a2a'} },
    { id: 'egypt', name: 'DESERT', price: 300, type: 'egypt', colors: {skyStart:'#FF9800', skyEnd:'#FFE0B2', nightStart:'#3E2723', nightEnd:'#5D4037', bush:'#4CAF50', build:'#FFCC80'} },
    { id: 'candy', name: 'CANDY LAND', price: 400, type: 'candy', colors: {skyStart:'#f8bbd0', skyEnd:'#f48fb1', nightStart:'#4a148c', nightEnd:'#880e4f', bush:'#ff80ab', build:'#ba68c8'} },
    { id: 'snow', name: 'ARCTIC', price: 500, type: 'snow', colors: {skyStart:'#B3E5FC', skyEnd:'#E1F5FE', nightStart:'#1A237E', nightEnd:'#304FFE', bush:'#81D4FA', build:'#FFFFFF'} },
    { id: 'ocean', name: 'ATLANTIS', price: 600, type: 'ocean', colors: {skyStart:'#00695C', skyEnd:'#004D40', nightStart:'#00251a', nightEnd:'#004d40', bush:'#00E676', build:'#4DB6AC'} },
    { id: 'space', name: 'DEEP SPACE', price: 800, type: 'space', colors: {skyStart:'#000000', skyEnd:'#1a237e', nightStart:'#000', nightEnd:'#000', bush:'#3f51b5', build:'#9fa8da'} },
    { id: 'lava', name: 'INFERNO', price: 1000, type: 'lava', colors: {skyStart:'#BF360C', skyEnd:'#FF5722', nightStart:'#212121', nightEnd:'#3e2723', bush:'#3E2723', build:'#5D4037'} }
];

let currentStoreTab = 'birds';

// --- BACKGROUND SYSTEM ---
class ParallaxBackground {
    constructor() {
        this.clouds = []; this.buildings = []; this.bushes = []; this.stars = []; this.isNight = false;
        this.init();
    }
    init() {
        for(let i=0; i<5; i++) this.clouds.push({x: Math.random()*480, y: Math.random()*200, s: Math.random()*0.5 + 0.2});
        for(let i=0; i<20; i++) this.stars.push({x: Math.random()*480, y: Math.random()*300, s: Math.random()*2});
        let bx = 0;
        let safeWidth = canvas && canvas.width ? canvas.width : 480;
        while(bx < safeWidth + 100) {
            let bw = 30 + Math.random()*50; let bh = 80 + Math.random()*150;
            this.buildings.push({x: bx, w: bw, h: bh, win: Math.random()>0.5, type: Math.floor(Math.random()*3)}); 
            bx += bw;
        }
        for(let i=0; i<6; i++) this.bushes.push({x: Math.random()*480, r: 10 + Math.random()*10});
    }
    update(speed) {
        this.isNight = (score > 0 && Math.floor(score / 10) % 2 !== 0) || gameSettings.theme === 'space' || gameSettings.theme === 'neon' || gameSettings.theme === 'ocean';
        this.clouds.forEach(c => { c.x -= speed * 0.2; if(c.x < -50) { c.x = canvas.width + 50; c.y = Math.random()*200; } });
        this.buildings.forEach(b => { b.x -= speed * 0.5; });
        if(this.buildings.length > 0 && this.buildings[0].x + this.buildings[0].w < 0) {
            let first = this.buildings.shift(); 
            first.x = this.buildings[this.buildings.length-1].x + this.buildings[this.buildings.length-1].w; 
            first.h = 80 + Math.random()*150; 
            this.buildings.push(first);
        }
        this.bushes.forEach(b => { b.x -= speed; if(b.x < -20) b.x = canvas.width + Math.random()*50; });
    }
    draw() {
        let activeTheme = themeShopData.find(t => t.id === gameSettings.theme) || themeShopData[0];
        let c = activeTheme.colors;

        let grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
        if(this.isNight) { grad.addColorStop(0, c.nightStart); grad.addColorStop(1, c.nightEnd); } 
        else { grad.addColorStop(0, c.skyStart); grad.addColorStop(1, c.skyEnd); }
        ctx.fillStyle = grad; 
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        if(this.isNight || activeTheme.type === 'ocean') { 
            ctx.fillStyle = (activeTheme.type === 'ocean') ? "rgba(255,255,255,0.3)" : "#fff"; 
            this.stars.forEach(s => { 
                ctx.beginPath(); 
                if(activeTheme.type === 'ocean') { s.y -= 0.2; if(s.y<0) s.y = canvas.height; }
                ctx.arc(s.x, s.y, s.s, 0, Math.PI*2); ctx.fill(); 
            }); 
        }
        
        if(activeTheme.type !== 'space' && activeTheme.type !== 'ocean') { 
            ctx.beginPath(); 
            ctx.fillStyle = this.isNight ? '#fdfbf7' : '#fdb813'; 
            if(activeTheme.type === 'neon') {
                ctx.fillStyle = '#ff00ff'; 
                ctx.shadowBlur = 20; ctx.shadowColor = 'magenta';
            }
            ctx.arc(canvas.width - 50, 50, 25, 0, Math.PI*2); ctx.fill(); 
            ctx.shadowBlur = 0;
        }

        ctx.fillStyle = (activeTheme.type === 'candy') ? 'rgba(255, 230, 240, 0.7)' : (this.isNight ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.6)');
        if(activeTheme.type === 'neon') ctx.fillStyle = 'rgba(0, 229, 255, 0.1)'; 
        
        this.clouds.forEach(cl => { 
            if(activeTheme.type !== 'ocean') { 
                ctx.beginPath(); 
                ctx.arc(cl.x, cl.y, 20, 0, Math.PI*2); 
                ctx.arc(cl.x+15, cl.y-10, 25, 0, Math.PI*2); 
                ctx.arc(cl.x+30, cl.y, 20, 0, Math.PI*2); 
                ctx.fill(); 
            }
        });

        this.buildings.forEach(b => {
            let by = canvas.height - 112 - b.h + 20;
            if(activeTheme.type === 'egypt') {
                ctx.fillStyle = c.build;
                ctx.beginPath(); ctx.moveTo(b.x, canvas.height - 112); 
                ctx.lineTo(b.x + b.w/2, by); 
                ctx.lineTo(b.x + b.w, canvas.height - 112); ctx.fill();
                ctx.fillStyle = 'rgba(0,0,0,0.1)';
                ctx.beginPath(); ctx.moveTo(b.x + b.w/2, by); ctx.lineTo(b.x + b.w/2, canvas.height - 112); ctx.lineTo(b.x + b.w, canvas.height - 112); ctx.fill();
            } else if(activeTheme.type === 'snow') {
                ctx.fillStyle = '#fff';
                ctx.beginPath(); ctx.arc(b.x + b.w/2, canvas.height - 112, b.w/1.2, Math.PI, 0); ctx.fill();
                ctx.strokeStyle = '#B3E5FC'; ctx.lineWidth = 2; ctx.stroke();
                ctx.fillStyle = '#444'; ctx.beginPath(); ctx.arc(b.x + b.w/2, canvas.height - 112, b.w/4, Math.PI, 0); ctx.fill();
            } else if(activeTheme.type === 'ocean') {
                ctx.fillStyle = c.build;
                ctx.fillRect(b.x, by, b.w, b.h);
                ctx.fillStyle = '#004d40'; ctx.fillRect(b.x + 5, by + 10, b.w - 10, 5); ctx.fillRect(b.x + 10, by + 30, 5, 20);
            } else if(activeTheme.type === 'lava') {
                ctx.fillStyle = '#3E2723';
                ctx.beginPath(); ctx.moveTo(b.x, canvas.height - 112); ctx.lineTo(b.x + b.w/2 - 5, by); ctx.lineTo(b.x + b.w/2 + 5, by); ctx.lineTo(b.x + b.w, canvas.height - 112); ctx.fill();
                ctx.strokeStyle = '#FF5722'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(b.x + b.w/2, by); ctx.lineTo(b.x + b.w/2, by + 30); ctx.stroke();
            } else if(activeTheme.type === 'neon') {
                ctx.fillStyle = '#000'; ctx.strokeStyle = '#d500f9'; ctx.lineWidth = 2;
                ctx.fillRect(b.x, by, b.w, b.h); ctx.strokeRect(b.x, by, b.w, b.h);
                ctx.fillStyle = '#00e5ff';
                if(b.win) { ctx.fillRect(b.x + 5, by + 10, 2, b.h - 20); ctx.fillRect(b.x + b.w - 7, by + 10, 2, b.h - 20); }
            } else if(activeTheme.type === 'space') {
                ctx.fillStyle = c.build;
                ctx.beginPath(); ctx.moveTo(b.x, canvas.height - 112); ctx.lineTo(b.x + b.w/2, by - 20); ctx.lineTo(b.x + b.w, canvas.height - 112); ctx.fill();
                ctx.strokeStyle = 'rgba(255,255,255,0.3)'; ctx.beginPath(); ctx.moveTo(b.x + b.w/2, canvas.height - 112); ctx.lineTo(b.x + b.w/2, by - 20); ctx.stroke();
            } else if(activeTheme.type === 'candy') {
                ctx.fillStyle = b.win ? '#ffecb3' : '#f8bbd0'; 
                ctx.beginPath(); ctx.moveTo(b.x, canvas.height - 112); ctx.lineTo(b.x + b.w/2, by); ctx.lineTo(b.x + b.w, canvas.height - 112); ctx.fill(); 
                ctx.fillStyle = c.build; ctx.beginPath(); ctx.arc(b.x + b.w/2, by, b.w/1.5, 0, Math.PI*2, false); ctx.fill();
                if(b.win) { ctx.fillStyle = 'red'; ctx.beginPath(); ctx.arc(b.x + b.w/2, by - 10, 5, 0, Math.PI*2); ctx.fill(); }
            } else {
                ctx.fillStyle = this.isNight ? '#1a1a1a' : c.build; 
                ctx.fillRect(b.x, by, b.w, b.h);
                if(b.win) { 
                    ctx.fillStyle = this.isNight ? '#f9ca24' : '#fff'; 
                    for(let wy = by + 10; wy < canvas.height-112; wy+=20) { if(Math.random()>0.3) ctx.fillRect(b.x + 5, wy, b.w - 10, 10); } 
                }
            }
        });

        ctx.fillStyle = this.isNight ? '#003300' : c.bush;
        this.bushes.forEach(b => { 
            ctx.beginPath(); 
            if(activeTheme.type === 'space' || activeTheme.type === 'lava') { ctx.fillRect(b.x, canvas.height - 112 + 10, b.r, b.r); } 
            else if (activeTheme.type === 'ocean') { ctx.moveTo(b.x, canvas.height-112); ctx.lineTo(b.x, canvas.height-112-20); ctx.lineWidth=3; ctx.strokeStyle="green"; ctx.stroke(); } 
            else { ctx.arc(b.x, canvas.height - 112 + 10, b.r, 0, Math.PI*2); ctx.fill(); } 
        });
    }
}

// --- STORE & UI LOGIC ---
function loadSettings() {
    const saved = localStorage.getItem('proRushSettings'); const savedCoins = localStorage.getItem('proRushCoins');
    if(saved) { try { gameSettings = { ...gameSettings, ...JSON.parse(saved) }; } catch(e){} }
    if(!gameSettings.unlockedSkins) gameSettings.unlockedSkins = ['yellow'];
    if(!gameSettings.unlockedThemes) gameSettings.unlockedThemes = ['classic'];
    totalCoins = savedCoins ? parseInt(savedCoins) : 0;
    applySettingsToUI();
}
function saveSettings() { localStorage.setItem('proRushSettings', JSON.stringify(gameSettings)); localStorage.setItem('proRushCoins', totalCoins); }
function resetSaveData() {
    if(confirm("Are you sure? All coins and scores will be deleted!")) {
        playSound(sfx.click); localStorage.clear(); location.reload(); 
    }
}
function openStore() { playSound(sfx.click); mainMenu.classList.add('hidden'); storeScreen.classList.remove('hidden'); switchTab('birds'); }
function closeStore() { playSound(sfx.click); saveSettings(); storeScreen.classList.add('hidden'); mainMenu.classList.remove('hidden'); }
function switchTab(tab) {
    if(tab === 'trails') return; 
    playSound(sfx.click); currentStoreTab = tab;
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active-tab'));
    event.target.classList.add('active-tab');
    renderStoreGrid();
}
function renderStoreGrid() {
    const grid = document.getElementById('storeGrid'); grid.innerHTML = '';
    document.getElementById('storeCoinDisplay').innerText = totalCoins;
    let items = [], unlockedList = [], currentEquipped = '';

    if(currentStoreTab === 'birds') { items = birdShopData; unlockedList = gameSettings.unlockedSkins; currentEquipped = gameSettings.birdColor; }
    else if(currentStoreTab === 'themes') { items = themeShopData; unlockedList = gameSettings.unlockedThemes; currentEquipped = gameSettings.theme; }
    
    items.forEach(item => {
        const isOwned = unlockedList.includes(item.id); const isEquipped = currentEquipped === item.id;
        const card = document.createElement('div');
        card.className = `store-item-card ${isEquipped ? 'selected' : ''} ${!isOwned ? 'locked' : ''}`;
        
        let previewHtml = '';
        if(currentStoreTab === 'birds') {
            const c = birdColors[item.id];
            previewHtml = `<div style="width:40px; height:40px; background:${c.body}; border-radius:12px; border:3px solid #000; display:flex; justify-content:center; align-items:center;">
                            <div style="width:15px; height:15px; background:white; border-radius:50%; border:2px solid black;">
                                <div style="width:5px; height:5px; background:black; border-radius:50%; margin-left:8px; margin-top:4px;"></div>
                            </div>
                           </div>`;
        } else if(currentStoreTab === 'themes') {
            const c = item.colors;
            previewHtml = `<div style="width:50px; height:30px; background:linear-gradient(${c.skyStart}, ${c.skyEnd}); border:2px solid #333;"></div>`;
        }

        let nameDisplay = currentStoreTab === 'birds' ? birdColors[item.id].name : item.name;
        card.innerHTML = `<div class="item-preview-box">${previewHtml}</div><div class="item-name">${nameDisplay}</div><div class="item-price">${isOwned ? (isEquipped ? '<span class="owned-text">EQUIPPED</span>' : '<span class="owned-text">OWNED</span>') : `<div class="coin-icon" style="width:15px;height:15px;font-size:10px;"></div>${item.price}`}</div>${!isOwned ? '<div class="lock-icon">🔒</div>' : ''}`;
        card.onclick = () => handleItemClick(item, isOwned);
        grid.appendChild(card);
    });
}
function handleItemClick(item, isOwned) {
    if(isOwned) {
        playSound(sfx.click);
        if(currentStoreTab === 'birds') gameSettings.birdColor = item.id;
        else if(currentStoreTab === 'themes') gameSettings.theme = item.id;
    } else {
        if(totalCoins >= item.price) {
            totalCoins -= item.price;
            if(currentStoreTab === 'birds') { gameSettings.unlockedSkins.push(item.id); gameSettings.birdColor = item.id; }
            else if(currentStoreTab === 'themes') { gameSettings.unlockedThemes.push(item.id); gameSettings.theme = item.id; }
            saveSettings();
        } else { playSound(sfx.click); alert("Not enough coins!"); }
    }
    renderStoreGrid();
}

function applySettingsToUI() { 
    updateToggleUI('sfxToggle', gameSettings.sfx); 
    updateToggleUI('timerToggle', gameSettings.countdown); 
    const vol = gameSettings.volume/100; 
    Object.values(sfx).forEach(s => { 
        if(s.src.includes('2018-preview')) s.volume = 1.0;
        else s.volume = vol; 
    }); 
}
function updateToggleUI(id, state) { const el = document.getElementById(id); if(el) { if(state) { el.innerText = "ON"; el.className = "toggle-btn toggle-on"; } else { el.innerText = "OFF"; el.className = "toggle-btn"; } } }
function toggleSetting(key) { playSound(sfx.click); gameSettings[key] = !gameSettings[key]; applySettingsToUI(); }
function closeSettings(){ playSound(sfx.click); saveSettings(); settingsScreen.classList.add('hidden'); mainMenu.classList.remove('hidden'); }
function openSettings(){ playSound(sfx.click); mainMenu.classList.add('hidden'); settingsScreen.classList.remove('hidden'); applySettingsToUI(); }

// --- CREDITS LOGIC ---
function openCredits() { playSound(sfx.click); mainMenu.classList.add('hidden'); creditsScreen.classList.remove('hidden'); }
function closeCredits() { playSound(sfx.click); creditsScreen.classList.add('hidden'); mainMenu.classList.remove('hidden'); }

// --- GAME OBJECTS ---
let config = { easy: {speed:2.5, gap:170, gravity:0.2, jump:4.5}, medium: {speed:3.5, gap:150, gravity:0.3, jump:5.5}, hard: {speed:5, gap:130, gravity:0.4, jump:6.5} };
let currentConfig = config.medium;
let difficultyName = 'medium';

class Ground {
    constructor() { 
        this.x = 0; this.h = 112; 
        this.patternCanvas = document.createElement('canvas');
        this.patternCtx = this.patternCanvas.getContext('2d');
        this.pattern = null;
        this.generateTexture();
    }
    generateTexture() {
        const tileW = 40; const tileH = this.h;
        this.patternCanvas.width = tileW; this.patternCanvas.height = tileH;
        const pCtx = this.patternCtx;
        
        let activeTheme = themeShopData.find(t => t.id === gameSettings.theme) || themeShopData[0];
        
        if(activeTheme.type === 'space') {
             pCtx.fillStyle = "#333"; pCtx.fillRect(0, 0, tileW, tileH);
             pCtx.fillStyle = "#555"; pCtx.beginPath(); pCtx.arc(20, 20, 10, 0, Math.PI*2); pCtx.fill(); 
             pCtx.strokeStyle = "#777"; pCtx.lineWidth = 4; pCtx.beginPath(); pCtx.moveTo(0, 2); pCtx.lineTo(tileW, 2); pCtx.stroke();
        } else if(activeTheme.type === 'neon') {
             pCtx.fillStyle = "#000"; pCtx.fillRect(0, 0, tileW, tileH);
             pCtx.strokeStyle = "#d500f9"; pCtx.lineWidth = 2; 
             pCtx.beginPath(); pCtx.moveTo(0, 2); pCtx.lineTo(tileW, 2); pCtx.stroke();
             pCtx.beginPath(); pCtx.moveTo(0, 0); pCtx.lineTo(0, tileH); pCtx.stroke();
        } else if(activeTheme.type === 'egypt') {
             pCtx.fillStyle = "#FBC02D"; pCtx.fillRect(0, 0, tileW, tileH); 
             pCtx.fillStyle = "#F57F17"; pCtx.fillRect(Math.random()*20, Math.random()*20, 5, 5); 
             pCtx.strokeStyle = "#F57F17"; pCtx.lineWidth = 4; pCtx.beginPath(); pCtx.moveTo(0, 2); pCtx.lineTo(tileW, 2); pCtx.stroke();
        } else if(activeTheme.type === 'snow') {
             pCtx.fillStyle = "#ECEFF1"; pCtx.fillRect(0, 0, tileW, tileH); 
             pCtx.fillStyle = "#fff"; pCtx.fillRect(0, 0, tileW, 10);
             pCtx.strokeStyle = "#B0BEC5"; pCtx.lineWidth = 4; pCtx.beginPath(); pCtx.moveTo(0, 2); pCtx.lineTo(tileW, 2); pCtx.stroke();
        } else if(activeTheme.type === 'lava') {
             pCtx.fillStyle = "#263238"; pCtx.fillRect(0, 0, tileW, tileH); 
             pCtx.fillStyle = "#D84315"; pCtx.fillRect(0, 10, tileW, 5); 
             pCtx.strokeStyle = "#BF360C"; pCtx.lineWidth = 4; pCtx.beginPath(); pCtx.moveTo(0, 2); pCtx.lineTo(tileW, 2); pCtx.stroke();
        } else if (activeTheme.type === 'candy') {
             pCtx.fillStyle = "#f8bbd0"; pCtx.fillRect(0, 0, tileW, tileH); 
             pCtx.fillStyle = "#f48fb1"; pCtx.fillRect(0, 0, tileW, 20);
             pCtx.fillStyle = "#fff"; pCtx.fillRect(0, 20, tileW, 5); 
             pCtx.strokeStyle = "#880e4f"; pCtx.lineWidth = 4; pCtx.beginPath(); pCtx.moveTo(0, 2); pCtx.lineTo(tileW, 2); pCtx.stroke();
        } else {
             pCtx.fillStyle = "#ded895"; pCtx.fillRect(0, 0, tileW, tileH);
             pCtx.fillStyle = "#d0c874";
             pCtx.beginPath(); pCtx.moveTo(0, tileH); pCtx.lineTo(tileW, tileH - 20); pCtx.lineTo(tileW, tileH); pCtx.fill();
             const grassH = 24;
             pCtx.fillStyle = "#73bf2e"; pCtx.fillRect(0, 0, tileW, grassH);
             pCtx.fillStyle = "#9ce659"; pCtx.fillRect(0, 0, tileW, 4);
             pCtx.fillStyle = "#558c22"; pCtx.fillRect(0, grassH - 4, tileW, 4);
             pCtx.strokeStyle = "#543847"; pCtx.lineWidth = 4; pCtx.beginPath(); pCtx.moveTo(0, 2); pCtx.lineTo(tileW, 2); pCtx.stroke();
        }
        
        this.pattern = ctx.createPattern(this.patternCanvas, 'repeat');
    }
    draw() {
        if(this.currentTheme !== gameSettings.theme) {
            this.generateTexture();
            this.currentTheme = gameSettings.theme;
        }

        if(gameState === 'playing') this.x -= currentConfig.speed; 
        if(this.x <= -40) this.x = 0;
        if(this.pattern) {
            ctx.fillStyle = this.pattern;
            ctx.save();
            ctx.translate(this.x, canvas.height - this.h);
            ctx.fillRect(-this.x, 0, canvas.width + 40, this.h);
            ctx.restore();
        }
        
        let lineCol = "#543847";
        if(gameSettings.theme === 'space') lineCol = "#777";
        if(gameSettings.theme === 'neon') lineCol = "#d500f9";
        if(gameSettings.theme === 'snow') lineCol = "#90A4AE";
        if(gameSettings.theme === 'candy') lineCol = "#880e4f";
        
        ctx.strokeStyle = lineCol;
        ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(0, canvas.height - this.h); ctx.lineTo(canvas.width, canvas.height - this.h); ctx.stroke();
    }
}

function drawCanvasPipe(ctx, x, y, width, height) {
    let activeTheme = themeShopData.find(t => t.id === gameSettings.theme) || themeShopData[0];
    let main = '#d95763'; let light = '#ff8c96'; let dark = '#ab5236'; let border = '#543847';

    if(activeTheme.type === 'space') { main = '#3f51b5'; light = '#7986cb'; dark = '#1a237e'; border = '#000'; }
    if(activeTheme.type === 'candy') { main = '#ff80ab'; light = '#ff4081'; dark = '#c51162'; border = '#880e4f'; }
    if(activeTheme.type === 'neon') { main = '#000'; light = '#333'; dark = '#111'; border = '#00e5ff'; }
    if(activeTheme.type === 'egypt') { main = '#FBC02D'; light = '#FFF176'; dark = '#F57F17'; border = '#3E2723'; } 
    if(activeTheme.type === 'snow') { main = '#B3E5FC'; light = '#E1F5FE'; dark = '#81D4FA'; border = '#0277BD'; } 
    if(activeTheme.type === 'ocean') { main = '#00897B'; light = '#4DB6AC'; dark = '#004D40'; border = '#00251a'; } 
    if(activeTheme.type === 'lava') { main = '#4E342E'; light = '#795548'; dark = '#3E2723'; border = '#BF360C'; } 

    ctx.lineWidth = 3; ctx.strokeStyle = border; ctx.fillStyle = main;
    ctx.fillRect(x, y, width, height); ctx.strokeRect(x, y, width, height);
    
    ctx.fillStyle = light; ctx.fillRect(x+4, y, 4, height);
    ctx.fillStyle = dark; ctx.fillRect(x+width-10, y, 4, height);
    
    if(activeTheme.type === 'candy') {
        ctx.fillStyle = 'rgba(255,255,255,0.3)';
        for(let i=y; i<y+height; i+=40) { ctx.fillRect(x, i, width, 10); }
    }
    if(activeTheme.type === 'lava') {
        ctx.fillStyle = '#FF5722'; 
        for(let i=y; i<y+height; i+=60) { ctx.fillRect(x + 10, i, width-20, 2); }
    }
}

function drawCanvasBird(ctx, radius) {
    const type = gameSettings.birdColor;
    const c = birdColors[type] || birdColors.yellow;
    
    const size = radius + 4; 

    // 1. Tail
    ctx.fillStyle = c.wing; 
    ctx.beginPath();
    ctx.moveTo(-size, 0); ctx.lineTo(-size - 8, -6); ctx.lineTo(-size - 8, 6);
    ctx.fill(); ctx.stroke();

    // 2. Main Body
    ctx.beginPath();
    ctx.ellipse(0, 0, size + 2, size - 2, 0, 0, Math.PI * 2);
    ctx.fillStyle = c.body; ctx.fill(); 
    ctx.lineWidth = 2.5; ctx.strokeStyle = '#000'; ctx.stroke();

    // 3. Belly
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, size - 8, size - 4, size / 2, 0, 0, Math.PI);
    ctx.fillStyle = c.belly;
    ctx.fill();
    ctx.restore();

    // 4. Eye
    let eyeX = 8; let eyeY = -8;
    if(type === 'green') {
        ctx.beginPath(); ctx.arc(4, -6, 11, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(6, -6, 4, 0, Math.PI * 2); ctx.fillStyle = '#000'; ctx.fill();
    } else {
        ctx.beginPath(); ctx.arc(eyeX, eyeY, 9, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(eyeX + 3, eyeY, 3, 0, Math.PI * 2); ctx.fillStyle = '#000'; ctx.fill();
    }

    // 5. Beak
    if(type !== 'ninja') {
        ctx.beginPath();
        ctx.moveTo(8, 2); ctx.lineTo(22, 6); ctx.lineTo(8, 10);
        ctx.fillStyle = '#FF9800'; ctx.fill(); ctx.stroke();
    } else {
        ctx.fillStyle = '#333'; ctx.fillRect(6, 0, 14, 12);
    }

    // 6. Accessories
    if(type === 'red') { 
        ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(2, -14); ctx.lineTo(14, -6); ctx.stroke(); ctx.lineWidth = 2.5;
    }
    if(type === 'blue') { 
        ctx.fillStyle = '#000'; ctx.fillRect(eyeX - 4, eyeY - 4, 16, 8); 
        ctx.beginPath(); ctx.moveTo(eyeX - 4, eyeY); ctx.lineTo(-4, -6); ctx.stroke();
    }
    if(type === 'ninja') { 
        ctx.fillStyle = '#f44336'; ctx.fillRect(-size, -12, size*2, 6); ctx.strokeRect(-size, -12, size*2, 6);
        ctx.beginPath(); ctx.moveTo(-size, -9); ctx.lineTo(-size-12, -14); ctx.lineTo(-size-12, -4); ctx.fill();
    }
    if(type === 'gold') { 
        ctx.fillStyle = '#FFD700'; ctx.beginPath(); 
        ctx.moveTo(-8, -14); ctx.lineTo(-4, -26); ctx.lineTo(0, -14); ctx.lineTo(4, -26); ctx.lineTo(8, -14); 
        ctx.fill(); ctx.stroke();
    }
    if(type === 'purple') { 
        ctx.fillStyle = '#7B1FA2'; 
        ctx.beginPath(); ctx.moveTo(-10, -12); ctx.lineTo(10, -12); ctx.lineTo(-2, -32); ctx.fill(); ctx.stroke();
    }

    // 7. Wing
    let wingY = 4;
    if(frames % 10 > 5) wingY = 2; 
    ctx.beginPath();
    ctx.ellipse(-8, wingY, 9, 6, -0.2, 0, Math.PI * 2);
    ctx.fillStyle = c.wing; ctx.fill(); ctx.stroke();
}

class Bird {
    constructor(){ this.w = 24; this.h = 24; this.radius = 12; this.reset(); }
    reset(){ 
        this.x=60; 
        this.y = (canvas && canvas.height) ? canvas.height/2 : 300;
        this.velocity=0; 
    }
    draw(){
        ctx.save(); ctx.translate(this.x, this.y); 
        let rot = Math.min(Math.PI / 4, Math.max(-Math.PI / 4, (this.velocity * 0.1))); 
        ctx.rotate(rot); 
        drawCanvasBird(ctx, this.radius); 
        ctx.restore();
    }
    update(){
        if(gameState==='playing'){ 
            this.velocity += currentConfig.gravity; this.y += this.velocity; 
            if(this.y + this.radius >= canvas.height - 90) { this.y = canvas.height - 90 - this.radius; triggerGameOver(); } 
            if(this.y < 0) { this.y = 0; this.velocity = 0; } 
        } 
        else if(gameState.match(/menu|difficulty|countdown|splash/)){ 
            this.y = (canvas.height/2) + Math.sin(Date.now() * 0.005) * 10; 
            this.velocity = 0; 
        }
    }
    flap(){ 
        if(gameState!=='playing')return; 
        this.velocity = -currentConfig.jump;
        playSound(sfx.flap); // --- UPDATE: Sound played on flap
    }
}

class Obstacle {
    constructor(){ this.x=canvas.width; this.w=52; this.gap=currentConfig.gap; this.baseTop = (Math.random()*(canvas.height - 112 - this.gap - 50)) + 30; this.topHeight = this.baseTop; this.passed=false; this.moveOffset = Math.random() * 100; if(Math.random() > 0.5) coins.push(new Coin(this.x + 26, this.baseTop + this.gap/2)); }
    draw(){ 
        let bottomY = this.topHeight + this.gap; let pHeight = 600;
        let capH = 24;

        ctx.save(); ctx.translate(this.x, this.topHeight); ctx.scale(1, -1); 
        drawCanvasPipe(ctx, 0, 0, this.w, pHeight);
        
        let activeTheme = themeShopData.find(t => t.id === gameSettings.theme) || themeShopData[0];
        if(activeTheme.type === 'candy') ctx.fillStyle = '#ff4081';
        else if(activeTheme.type === 'space') ctx.fillStyle = '#3949ab';
        else if(activeTheme.type === 'neon') ctx.fillStyle = '#d500f9';
        else if(activeTheme.type === 'snow') ctx.fillStyle = '#FFFFFF';
        else if(activeTheme.type === 'lava') ctx.fillStyle = '#3E2723';
        else ctx.fillStyle = '#d95763';
        
        ctx.fillRect(-2, 0, this.w+4, capH); ctx.strokeRect(-2, 0, this.w+4, capH); 
        ctx.restore(); 
        
        drawCanvasPipe(ctx, this.x, bottomY, this.w, pHeight);
        ctx.fillRect(this.x-2, bottomY, this.w+4, capH); ctx.strokeRect(this.x-2, bottomY, this.w+4, capH);
    }
    update(){ 
        if(gameState!=='playing')return; this.x -= currentConfig.speed; if(difficultyName === 'hard') { this.topHeight = this.baseTop + Math.sin((frames + this.moveOffset) * 0.05) * 30; } let bottomY = this.topHeight + this.gap; 
        let bx = bird.x - bird.radius + 4; let by = bird.y - bird.radius + 4; let bw = (bird.radius * 2) - 8; let bh = (bird.radius * 2) - 8; 
        if (bx + bw > this.x && bx < this.x + this.w) { if (by < this.topHeight || by + bh > bottomY) { triggerGameOver(); } } 
        if(this.x + this.w < bird.x && !this.passed){ score++; document.getElementById('scoreDisplay').innerText=score; this.passed=true; playSound(sfx.score); } 
    }
}

class Coin {
    constructor(x, y) { this.x = x; this.y = y; this.radius = 15; this.collected = false; }
    draw() { if(this.collected) return; ctx.beginPath(); ctx.fillStyle = "#FFD700"; ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2); ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = "#DAA520"; ctx.stroke(); ctx.fillStyle = "#B8860B"; ctx.font = "bold 20px monospace"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("$", this.x, this.y + 1); if(frames % 20 < 10) { ctx.fillStyle = "white"; ctx.beginPath(); ctx.arc(this.x-5, this.y-5, 3, 0, Math.PI*2); ctx.fill(); } }
    update() { if(this.collected) return; this.x -= currentConfig.speed; let dx = this.x - bird.x; let dy = this.y - bird.y; if(Math.sqrt(dx*dx + dy*dy) < bird.radius + this.radius) { this.collected = true; runCoins++; document.getElementById('gameCoinDisplay').innerText = totalCoins + runCoins; } }
}

// --- ENGINE ---
function animate(timestamp){
    if(!ctx) return;
    try {
        if(timestamp) { const fps = Math.round(1000/(timestamp-lastTime)); lastTime = timestamp; if(frames%20===0) document.getElementById('fpsCounter').innerText="FPS: "+fps; }
        ctx.clearRect(0,0,canvas.width,canvas.height);
        
        let bgSpeed = (gameState === 'playing') ? currentConfig.speed * 0.5 : 0.5; 
        backgroundSystem.update(bgSpeed); 
        backgroundSystem.draw();
        
        if(gameState === 'playing' || gameState === 'gameover'){
            if(gameState === 'playing' && frames%100===0) obstacles.push(new Obstacle());
            for(let j=0; j<coins.length; j++) { coins[j].draw(); if(gameState === 'playing') { coins[j].update(); if(coins[j].x + 50 < 0) { coins.shift(); j--; } } }
            for(let i=0; i<obstacles.length; i++){ obstacles[i].draw(); if(gameState === 'playing') { obstacles[i].update(); if(obstacles[i].x+obstacles[i].w<0){obstacles.shift(); i--;} } }
        }
        ground.draw(); if(bird){ bird.update(); bird.draw(); } if(gameState === 'playing') frames++;
    } catch(e) { console.error("Game Loop Error:", e); }
    requestAnimationFrame(animate);
}

function pauseGame(e){ if(e)e.stopPropagation(); if(gameState==='playing'){playSound(sfx.click); gameState='paused'; pauseScreen.classList.remove('hidden'); } }
function resumeGame(){ playSound(sfx.click); pauseScreen.classList.add('hidden'); gameState='playing'; }

function showDifficultyScreen(){ 
    Object.values(sfx).forEach(sound => {
        if(sound) {
            let originalVol = sound.volume; 
            sound.volume = 0; 
            let p = sound.play();
            if(p !== undefined) {
                p.then(_ => {
                    sound.pause(); sound.currentTime = 0;
                    if(sound.src.includes('2018-preview')) sound.volume = 1.0;
                    else sound.volume = (gameSettings.volume/100);
                }).catch(e => { });
            }
        }
    });
    playSound(sfx.click); mainMenu.classList.add('hidden'); difficultyScreen.classList.remove('hidden'); 
}

function backToMenu(){ playSound(sfx.click); difficultyScreen.classList.add('hidden'); mainMenu.classList.remove('hidden'); }
function selectDifficulty(level){ playSound(sfx.click); currentConfig=config[level]; difficultyName = level; difficultyScreen.classList.add('hidden'); obstacles=[]; coins=[]; score=0; runCoins=0; frames=0; bird.reset(); if(gameSettings.countdown) startCountdown(); else { document.getElementById('hud').classList.remove('hidden'); startGame(); } }
function startCountdown(){ gameState='countdown'; countdownScreen.classList.remove('hidden'); let count=3; document.getElementById('countdownText').innerText=count; let timer=setInterval(()=>{ count--; if(count>0){ document.getElementById('countdownText').innerText=count; playSound(sfx.click); } else if(count===0){ document.getElementById('countdownText').innerText="GO!"; playSound(sfx.click); } else{ clearInterval(timer); countdownScreen.classList.add('hidden'); document.getElementById('hud').classList.remove('hidden'); startGame(); } }, 800); }
function startGame(){ gameState='playing'; document.getElementById('scoreDisplay').innerText=0; document.getElementById('gameCoinDisplay').innerText = totalCoins; bird.velocity = -4; }
function triggerGameOver(){ 
    if(gameState === 'gameover') return; gameState='gameover'; 
    playSound(sfx.death); 
    let oldHighScore = highScore;
    if(score>highScore){ highScore=score; localStorage.setItem('proRushHighScore', highScore); }
    if(score > oldHighScore && score > 0) { document.getElementById('newBestBadge').classList.remove('hidden'); } 
    else { document.getElementById('newBestBadge').classList.add('hidden'); }
    totalCoins += runCoins; saveSettings();
    document.getElementById('finalScoreDisplay').innerText=score; document.getElementById('bestScoreDisplay').innerText=highScore; document.getElementById('runCoinsDisplay').innerText=runCoins;
    document.getElementById('hud').classList.add('hidden'); 
    const medalDiv = document.getElementById('medalContainer'); medalDiv.className = "medal-slot"; medalDiv.style.display = "flex";
    if(score >= 40) medalDiv.classList.add('medal-platinum'); 
    else if(score >= 20) medalDiv.classList.add('medal-gold'); 
    else if(score >= 10) medalDiv.classList.add('medal-silver'); 
    else if(score >= 5) medalDiv.classList.add('medal-bronze');
    gameOverScreen.classList.remove('hidden'); 
}
function restartGame(){ playSound(sfx.click); gameOverScreen.classList.add('hidden'); pauseScreen.classList.add('hidden'); bird.reset(); obstacles=[]; coins=[]; frames=0; score=0; runCoins=0; if(gameSettings.countdown) startCountdown(); else { document.getElementById('hud').classList.remove('hidden'); startGame(); } }
function returnToMenu(){ playSound(sfx.click); gameOverScreen.classList.add('hidden'); pauseScreen.classList.add('hidden'); mainMenu.classList.remove('hidden'); gameState='menu'; bird.reset(); obstacles=[]; coins=[]; document.getElementById('menuCoinDisplay').innerText = totalCoins; }

window.onload = function(){
    canvas=document.getElementById('gameCanvas'); ctx=canvas.getContext('2d');
    splashScreen=document.getElementById('splashScreen'); mainMenu=document.getElementById('mainMenu'); settingsScreen=document.getElementById('settingsScreen'); storeScreen=document.getElementById('storeScreen'); difficultyScreen=document.getElementById('difficultyScreen'); countdownScreen=document.getElementById('countdownScreen'); gameOverScreen=document.getElementById('gameOverScreen'); pauseScreen=document.getElementById('pauseScreen');
    
    // Select Credits Screen
    creditsScreen=document.getElementById('creditsScreen');

    initAudio(); loadSettings(); 
    highScore = localStorage.getItem('proRushHighScore') || 0;
    
    document.querySelectorAll('.tab-btn').forEach(btn => { if(btn.innerText.includes('TRAILS')) btn.style.display = 'none'; });

    function resize(){ canvas.width=window.innerWidth>480?480:window.innerWidth; canvas.height=window.innerHeight; }
    window.addEventListener('resize', resize); resize();
    
    bird=new Bird(); backgroundSystem = new ParallaxBackground(); ground = new Ground();
    requestAnimationFrame(animate);
    
    setTimeout(()=>{ 
        splashScreen.style.opacity='0'; 
        setTimeout(()=>{ splashScreen.classList.add('hidden'); mainMenu.classList.remove('hidden'); gameState='menu'; }, 600); 
    }, 2500);
    
    const handleInput = (e) => { 
        if(e.target.closest('#pauseBtn') || e.target.closest('.cartoon-btn') || e.target.closest('.tab-btn') || e.target.closest('.store-item-card') || e.target.type==='range' || e.target.closest('.toggle-btn') || e.target.closest('.arrow-btn')) return; 
        if(gameState==='playing') { e.preventDefault(); bird.flap(); } 
    };
    window.addEventListener('mousedown', handleInput); 
    window.addEventListener('touchstart', handleInput, {passive: false});
    window.addEventListener('keydown', (e)=>{ if(e.code==='Space' && gameState==='playing') bird.flap(); if(e.code==='Escape'){ if(gameState==='playing') pauseGame(); else if(gameState==='paused') resumeGame(); }});
};