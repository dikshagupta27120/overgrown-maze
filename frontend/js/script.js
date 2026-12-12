const app = document.getElementById("app");
const gridEl = document.getElementById("maze-grid");
const statusBar = document.getElementById("status-bar");
const API_BASE = "http://localhost:8080/api";

// 1. Garden Animations
if (app) {
    for (let i = 0; i < 25; i++) {
        const f = document.createElement("span");
        f.className = "firefly";
        f.style.left = Math.random() * 100 + "%";
        f.style.top = Math.random() * 100 + "%";
        f.style.animationDelay = Math.random() * 5 + "s";
        f.style.animationDuration = 3 + Math.random() * 4 + "s";
        app.appendChild(f);
    }
    const icons = ["🦋", "🦋", "✿"];
    for (let i = 0; i < 6; i++) {
        const b = document.createElement("span");
        b.className = "butterfly";
        b.textContent = icons[Math.floor(Math.random() * icons.length)];
        b.style.left = Math.random() * 90 + "%";
        b.style.top = Math.random() * 90 + "%";
        b.style.animationDelay = Math.random() * 6 + "s";
        app.appendChild(b);
    }
}

// 2. State (0 = open path, 1 = wall, 2 = outside shape)
let rows = 17, cols = 17, grid = [];
let startPos = { r: 1, c: 1 }, endPos = { r: 15, c: 15 };
let currentTheme = "original";
let clickMode = null, isRunning = false;

// 3. Generate Shaped Maze
function generateMaze() {
    if (!gridEl || isRunning) return;
    let rIn = parseInt(document.getElementById("rows-input").value) || 17;
    let cIn = parseInt(document.getElementById("cols-input").value) || 17;
    if (rIn % 2 === 0) rIn++;
    if (cIn % 2 === 0) cIn++;
    rows = Math.min(35, Math.max(9, rIn));
    cols = Math.min(35, Math.max(9, cIn));
    document.getElementById("rows-input").value = rows;
    document.getElementById("cols-input").value = cols;

    const pattern = GARDEN_PATTERNS[currentTheme] || GARDEN_PATTERNS.original;

    grid = Array.from({ length: rows }, (_, r) =>
        Array.from({ length: cols }, (_, c) => (pattern.isInsideShape(r, c, rows, cols) ? 1 : 2))
    );

    const insideCells = [];
    for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
            if (grid[r][c] === 1) insideCells.push({ r, c });
        }
    }

    function carve(r, c) {
        grid[r][c] = 0;
        const dirs = [[-2, 0], [2, 0], [0, -2], [0, 2]].sort(() => Math.random() - 0.5);
        for (const [dr, dc] of dirs) {
            const nr = r + dr, nc = c + dc;
            const mr = r + dr / 2, mc = c + dc / 2;
            if (
                nr >= 0 && nr < rows && nc >= 0 && nc < cols &&
                grid[nr][nc] === 1 && grid[mr][mc] !== 2
            ) {
                grid[mr][mc] = 0;
                carve(nr, nc);
            }
        }
    }

    const seed = insideCells.find(p => p.r % 2 === 1 && p.c % 2 === 1) || insideCells[0];
    if (seed) carve(seed.r, seed.c);

    const diff = document.getElementById("difficulty-select").value;
    let extra = diff === "EASY" ? Math.floor(rows * 1.1) : diff === "MEDIUM" ? Math.floor(rows * 0.55) : Math.floor(rows * 0.25);
    for (let i = 0; i < extra; i++) {
        const randCell = insideCells[Math.floor(Math.random() * insideCells.length)];
        if (randCell) grid[randCell.r][randCell.c] = 0;
    }

    setThemeStartEnd(insideCells);
    renderGrid();
    updateLegend();
    if (statusBar) {
        statusBar.textContent = `${pattern.title} (${rows}x${cols} | ${diff}) ready! ${pattern.startIcon} ${pattern.startLabel} → ${pattern.endIcon} ${pattern.endLabel}`;
    }
}
function setThemeStartEnd(insideCells) {
    const openCells = insideCells.filter(p => grid[p.r][p.c] === 0);
    const pool = openCells.length >= 2 ? openCells : insideCells;

    if (currentTheme === "twisted") {
        pool.sort((a, b) => (a.c - b.c) || (a.r - b.r));
        startPos = { ...pool[0] };
        endPos = { ...pool[pool.length - 1] };
    } else if (currentTheme === "chambers") {
        pool.sort((a, b) => (a.c - a.r) - (b.c - b.r));
        startPos = { ...pool[0] };
        endPos = { ...pool[pool.length - 1] };
    } else if (currentTheme === "crystal") {
        pool.sort((a, b) => (a.r - b.r) || (a.c - b.c));
        startPos = { ...pool[0] };
        endPos = { ...pool[pool.length - 1] };
    } else if (currentTheme === "kingdom") {
        pool.sort((a, b) => (a.c - b.c));
        startPos = { ...pool[0] };
        pool.sort((a, b) => (b.r - a.r));
        endPos = { ...pool[0] };
    } else {
        startPos = { r: 1, c: 1 };
        endPos = { r: rows - 2, c: cols - 2 };
    }

    grid[startPos.r][startPos.c] = 0;
    grid[endPos.r][endPos.c] = 0;
}

// 4. Render Grid
function renderGrid() {
    if (!gridEl) return;
    const pattern = GARDEN_PATTERNS[currentTheme] || GARDEN_PATTERNS.original;
    gridEl.innerHTML = "";
    gridEl.style.gridTemplateColumns = `repeat(${cols}, 1fr)`;
    gridEl.style.gridTemplateRows = `repeat(${rows}, 1fr)`;

    for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
            const cell = document.createElement("div");
            const val = grid[r][c];
            cell.className = val === 2 ? "cell void" : "cell " + (val === 1 ? "wall" : "path");
            cell.dataset.r = r;
            cell.dataset.c = c;

            if (r === startPos.r && c === startPos.c) {
                cell.classList.add("start");
                cell.textContent = pattern.startIcon;
                cell.title = `Start: ${pattern.startLabel}`;
            } else if (r === endPos.r && c === endPos.c) {
                cell.classList.add("end");
                cell.textContent = pattern.endIcon;
                cell.title = `Destination: ${pattern.endLabel}`;
            }

            cell.onclick = () => handleCellClick(r, c);
            gridEl.appendChild(cell);
        }
    }
}

function updateLegend() {
    const pattern = GARDEN_PATTERNS[currentTheme] || GARDEN_PATTERNS.original;
    const legendEl = document.getElementById("pattern-legend");
    if (legendEl) {
        legendEl.innerHTML = `
            <span><strong>Start:</strong> ${pattern.startIcon} ${pattern.startLabel}</span>
            <span>•</span>
            <span><strong>Destination:</strong> ${pattern.endIcon} ${pattern.endLabel}</span>
        `;
    }
    const startBtn = document.getElementById("btn-set-start");
    const endBtn = document.getElementById("btn-set-end");
    if (startBtn) startBtn.textContent = `Move ${pattern.startIcon}`;
    if (endBtn) endBtn.textContent = `Move ${pattern.endIcon}`;
}

function handleCellClick(r, c) {
    if (isRunning || grid[r][c] !== 0 || !clickMode) return;
    if (clickMode === "start" && !(r === endPos.r && c === endPos.c)) startPos = { r, c };
    if (clickMode === "end" && !(r === startPos.r && c === startPos.c)) endPos = { r, c };
    clickMode = null;
    updateModeButtons();
    clearPathVisuals();
    renderGrid();
}

function clearPathVisuals() {
    document.querySelectorAll(".cell").forEach(c => c.classList.remove("visited", "final-path"));
}

// 5. Solve via Java Backend
async function startSearch() {
    if (isRunning || !gridEl) return;
    isRunning = true;
    clearPathVisuals();

    const algo = document.getElementById("algo-select").value;
    const pattern = GARDEN_PATTERNS[currentTheme] || GARDEN_PATTERNS.original;
    statusBar.textContent = `Sending maze to Java Backend (${algo})...`;

    const solverGrid = grid.map(row => row.map(v => (v === 0 ? 0 : 1)));
    let res;
    let sourceLabel = "Java Backend";

    try {
        const response = await fetch(`${API_BASE}/solve`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                algo, rows, cols,
                startR: startPos.r, startC: startPos.c,
                endR: endPos.r, endC: endPos.c,
                grid: solverGrid
            })
        });
        if (!response.ok) throw new Error("Backend offline");
        res = await response.json();
    } catch (err) {
        sourceLabel = "Local Engine";
        res = solveLocally(algo, solverGrid);
    }

    for (const p of res.visited) {
        if ((p.r === startPos.r && p.c === startPos.c) || (p.r === endPos.r && p.c === endPos.c)) continue;
        const el = document.querySelector(`.cell[data-r="${p.r}"][data-c="${p.c}"]`);
        if (el) el.classList.add("visited");
        await new Promise(r => setTimeout(r, 15));
    }

    if (res.found) {
        for (const p of res.path) {
            if ((p.r === startPos.r && p.c === startPos.c) || (p.r === endPos.r && p.c === endPos.c)) continue;
            const el = document.querySelector(`.cell[data-r="${p.r}"][data-c="${p.c}"]`);
            if (el) el.classList.add("final-path");
            await new Promise(r => setTimeout(r, 25));
        }
        statusBar.textContent = `[${sourceLabel}] ${algo} | ${pattern.startIcon} reached ${pattern.endIcon}! Visited: ${res.visitedCount} | Path: ${res.pathLength}`;
        await saveScore(pattern.title, algo, res.visitedCount, res.pathLength);
    } else {
        statusBar.textContent = `[${sourceLabel}] ${algo} | Path blocked! Click "Generate Maze" for a fresh route.`;
    }

    isRunning = false;
}

function solveLocally(algo, sGrid) {
    const getN = (r, c) => [[1,0],[-1,0],[0,1],[0,-1]]
        .map(([dr, dc]) => ({ r: r + dr, c: c + dc }))
        .filter(n => n.r >= 0 && n.r < rows && n.c >= 0 && n.c < cols && sGrid[n.r][n.c] === 0);

    const buildPath = (parent) => {
        const path = [];
        let curr = endPos;
        while (curr) { path.unshift(curr); curr = parent[`${curr.r},${curr.c}`]; }
        return path;
    };

    const visited = new Set(), parent = {}, visitedOrder = [];
    if (algo === "BFS") {
        const q = [startPos];
        visited.add(`${startPos.r},${startPos.c}`);
        while (q.length) {
            const curr = q.shift();
            visitedOrder.push(curr);
            if (curr.r === endPos.r && curr.c === endPos.c)
                return { found: true, visited: visitedOrder, path: buildPath(parent), visitedCount: visitedOrder.length, pathLength: buildPath(parent).length };
            for (const n of getN(curr.r, curr.c)) {
                const k = `${n.r},${n.c}`;
                if (!visited.has(k)) { visited.add(k); parent[k] = curr; q.push(n); }
            }
        }
    } else if (algo === "DFS") {
        const st = [startPos];
        while (st.length) {
            const curr = st.pop(), k = `${curr.r},${curr.c}`;
            if (visited.has(k)) continue;
            visited.add(k); visitedOrder.push(curr);
            if (curr.r === endPos.r && curr.c === endPos.c)
                return { found: true, visited: visitedOrder, path: buildPath(parent), visitedCount: visitedOrder.length, pathLength: buildPath(parent).length };
            for (const n of getN(curr.r, curr.c)) {
                const nk = `${n.r},${n.c}`;
                if (!visited.has(nk)) { parent[nk] = curr; st.push(n); }
            }
        }
    } else {
        const h = (a, b) => Math.abs(a.r - b.r) + Math.abs(a.c - b.c);
        const open = [{ ...startPos, g: 0, f: h(startPos, endPos) }], gScore = { [`${startPos.r},${startPos.c}`]: 0 };
        while (open.length) {
            open.sort((a, b) => a.f - b.f);
            const curr = open.shift(), k = `${curr.r},${curr.c}`;
            if (visited.has(k)) continue;
            visited.add(k); visitedOrder.push(curr);
            if (curr.r === endPos.r && curr.c === endPos.c)
                return { found: true, visited: visitedOrder, path: buildPath(parent), visitedCount: visitedOrder.length, pathLength: buildPath(parent).length };
            for (const n of getN(curr.r, curr.c)) {
                const nk = `${n.r},${n.c}`, tg = curr.g + 1;
                if (tg < (gScore[nk] ?? Infinity)) {
                    parent[nk] = curr; gScore[nk] = tg;
                    open.push({ r: n.r, c: n.c, g: tg, f: tg + h(n, endPos) });
                }
            }
        }
    }
    return { found: false, visited: visitedOrder, path: [], visitedCount: visitedOrder.length, pathLength: 0 };
}

// 6. Auth & Leaderboard
function openAuthModal(mode) {
    const modal = document.getElementById("auth-modal");
    if (!modal) return;
    modal.classList.remove("hidden");
    document.getElementById("modal-title").textContent = mode === "login" ? "Welcome Back" : "Join The Garden";
    document.getElementById("auth-submit-btn").textContent = mode === "login" ? "Login" : "Sign Up";
    document.getElementById("modal-switch-text").innerHTML = mode === "login"
        ? `New explorer? <span onclick="openAuthModal('signup')">Create an account</span>`
        : `Already registered? <span onclick="openAuthModal('login')">Login here</span>`;
}
function closeAuthModal() { document.getElementById("auth-modal")?.classList.add("hidden"); }

document.getElementById("auth-form")?.addEventListener("submit", e => {
    e.preventDefault();
    const u = document.getElementById("auth-username").value.trim();
    if (!u) return;
    localStorage.setItem("maze_current_user", u);
    updateAuthNavbar();
    closeAuthModal();
});

function logoutUser() { localStorage.removeItem("maze_current_user"); updateAuthNavbar(); }

function updateAuthNavbar() {
    const c = document.getElementById("auth-buttons");
    if (!c) return;
    const u = localStorage.getItem("maze_current_user");
    c.innerHTML = u
        ? `<span class="user-badge">✿ ${u}</span><button type="button" onclick="logoutUser()">Logout</button>`
        : `<button type="button" class="login-btn" onclick="openAuthModal('login')">Login</button><button type="button" class="signup-btn" onclick="openAuthModal('signup')">Sign Up</button>`;
}

async function saveScore(theme, algo, visited, pathLength) {
    const user = localStorage.getItem("maze_current_user") || "Guest Explorer";
    try {
        const res = await fetch(`${API_BASE}/leaderboard`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ user, theme, algo, visited, pathLength })
        });
        if (res.ok) {
            const scores = await res.json();
            renderLeaderboardRows(scores);
            return;
        }
    } catch (_) {}

    const scores = JSON.parse(localStorage.getItem("maze_leaderboard") || "[]");
    scores.push({ user, theme, algo, visited, pathLength });
    scores.sort((a, b) => a.visited - b.visited);
    localStorage.setItem("maze_leaderboard", JSON.stringify(scores.slice(0, 8)));
    renderLeaderboard();
}

async function renderLeaderboard() {
    try {
        const res = await fetch(`${API_BASE}/leaderboard`);
        if (res.ok) {
            const scores = await res.json();
            renderLeaderboardRows(scores);
            return;
        }
    } catch (_) {}

    let scores = JSON.parse(localStorage.getItem("maze_leaderboard") || "[]");
    if (!scores.length) {
        scores = [
            { user: "Diksha", theme: "The Butterfly Meadow", algo: "A*", visited: 18, pathLength: 15 },
            { user: "Manpreet", theme: "The Enchanted Leaf", algo: "BFS", visited: 29, pathLength: 17 }
        ];
    }
    renderLeaderboardRows(scores);
}

function renderLeaderboardRows(scores) {
    const tbody = document.getElementById("leaderboard-body");
    if (!tbody) return;
    tbody.innerHTML = scores
        .map((s, i) => `<tr><td>#${i + 1}</td><td>${s.user}</td><td>${s.theme}</td><td><strong>${s.algo}</strong></td><td>${s.visited}</td><td>${s.pathLength}</td></tr>`)
        .join("");
}

// 7. Controls & Init
function updateModeButtons() {
    document.getElementById("btn-set-start")?.classList.toggle("active-mode", clickMode === "start");
    document.getElementById("btn-set-end")?.classList.toggle("active-mode", clickMode === "end");
}

document.querySelectorAll(".select-pattern").forEach(btn => {
    btn.onclick = () => {
        currentTheme = btn.dataset.pattern;
        const pattern = GARDEN_PATTERNS[currentTheme] || GARDEN_PATTERNS.original;
        document.getElementById("active-theme-title").textContent = pattern.title;
        gridEl.className = `maze-grid theme-${currentTheme}`;
        generateMaze();
        document.getElementById("playground").scrollIntoView({ behavior: "smooth" });
    };
});

document.getElementById("btn-generate")?.addEventListener("click", generateMaze);
document.getElementById("btn-run")?.addEventListener("click", startSearch);
document.getElementById("btn-clear")?.addEventListener("click", () => { if (!isRunning) clearPathVisuals(); });
document.getElementById("btn-set-start")?.addEventListener("click", () => { if (!isRunning) { clickMode = clickMode === "start" ? null : "start"; updateModeButtons(); } });
document.getElementById("btn-set-end")?.addEventListener("click", () => { if (!isRunning) { clickMode = clickMode === "end" ? null : "end"; updateModeButtons(); } });

updateAuthNavbar();
renderLeaderboard();
if (gridEl) generateMaze();