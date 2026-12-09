const app = document.getElementById("app");
const gridEl = document.getElementById("maze-grid");
const statusBar = document.getElementById("status-bar");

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

// 2. State
let rows = 15, cols = 15, grid = [];
let startPos = { r: 1, c: 1 }, endPos = { r: 13, c: 13 };
let currentTheme = "original", currentThemeName = "The Original Garden";
let clickMode = null, isRunning = false;

const themeTitles = {
    original: "The Original Garden",
    twisted: "The Twisted Trail",
    chambers: "The Secret Chambers",
    crystal: "The Crystal Passage",
    kingdom: "The Forgotten Kingdom"
};

// 3. Generate Maze
function generateMaze() {
    if (!gridEl || isRunning) return;
    let rIn = parseInt(document.getElementById("rows-input").value) || 15;
    let cIn = parseInt(document.getElementById("cols-input").value) || 15;
    if (rIn % 2 === 0) rIn++;
    if (cIn % 2 === 0) cIn++;
    rows = Math.min(35, Math.max(5, rIn));
    cols = Math.min(35, Math.max(5, cIn));
    document.getElementById("rows-input").value = rows;
    document.getElementById("cols-input").value = cols;

    grid = Array.from({ length: rows }, () => Array(cols).fill(1));

    function carve(r, c) {
        grid[r][c] = 0;
        const dirs = [[-2, 0], [2, 0], [0, -2], [0, 2]].sort(() => Math.random() - 0.5);
        for (const [dr, dc] of dirs) {
            const nr = r + dr, nc = c + dc;
            if (nr > 0 && nr < rows - 1 && nc > 0 && nc < cols - 1 && grid[nr][nc] === 1) {
                grid[r + dr / 2][c + dc / 2] = 0;
                carve(nr, nc);
            }
        }
    }
    carve(1, 1);

    const diff = document.getElementById("difficulty-select").value;
    let extra = diff === "EASY" ? Math.floor(rows * 0.8) : diff === "MEDIUM" ? Math.floor(rows * 0.35) : 0;
    if (currentTheme === "crystal" || currentTheme === "chambers") extra += Math.floor(rows * 0.4);

    for (let i = 0; i < extra; i++) {
        grid[1 + Math.floor(Math.random() * (rows - 2))][1 + Math.floor(Math.random() * (cols - 2))] = 0;
    }

    startPos = { r: 1, c: 1 };
    endPos = { r: rows - 2, c: cols - 2 };
    grid[startPos.r][startPos.c] = 0;
    grid[endPos.r][endPos.c] = 0;

    renderGrid();
    if (statusBar) statusBar.textContent = `${currentThemeName} (${rows}x${cols} | ${diff}) ready!`;
}

// 4. Render Grid
function renderGrid() {
    if (!gridEl) return;
    gridEl.innerHTML = "";
    gridEl.style.gridTemplateColumns = `repeat(${cols}, 1fr)`;
    gridEl.style.gridTemplateRows = `repeat(${rows}, 1fr)`;

    for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
            const cell = document.createElement("div");
            cell.className = "cell " + (grid[r][c] === 1 ? "wall" : "path");
            cell.dataset.r = r;
            cell.dataset.c = c;
            if (r === startPos.r && c === startPos.c) { cell.classList.add("start"); cell.textContent = "S"; }
            else if (r === endPos.r && c === endPos.c) { cell.classList.add("end"); cell.textContent = "E"; }
            cell.onclick = () => handleCellClick(r, c);
            gridEl.appendChild(cell);
        }
    }
}

function handleCellClick(r, c) {
    if (isRunning || grid[r][c] === 1 || !clickMode) return;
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

// 5. Pathfinding Algorithms
function getNeighbors(r, c) {
    return [[1,0],[-1,0],[0,1],[0,-1]]
        .map(([dr, dc]) => ({ r: r + dr, c: c + dc }))
        .filter(n => n.r >= 0 && n.r < rows && n.c >= 0 && n.c < cols && grid[n.r][n.c] === 0);
}

function reconstructPath(parent) {
    const path = [];
    let curr = endPos;
    while (curr) { path.unshift(curr); curr = parent[`${curr.r},${curr.c}`]; }
    return path;
}

function runBFS() {
    const queue = [startPos], visited = new Set([`${startPos.r},${startPos.c}`]), parent = {}, visitedOrder = [];
    while (queue.length) {
        const curr = queue.shift();
        visitedOrder.push(curr);
        if (curr.r === endPos.r && curr.c === endPos.c) return { visitedOrder, path: reconstructPath(parent), found: true };
        for (const n of getNeighbors(curr.r, curr.c)) {
            const k = `${n.r},${n.c}`;
            if (!visited.has(k)) { visited.add(k); parent[k] = curr; queue.push(n); }
        }
    }
    return { visitedOrder, path: [], found: false };
}

function runDFS() {
    const stack = [startPos], visited = new Set(), parent = {}, visitedOrder = [];
    while (stack.length) {
        const curr = stack.pop(), k = `${curr.r},${curr.c}`;
        if (visited.has(k)) continue;
        visited.add(k); visitedOrder.push(curr);
        if (curr.r === endPos.r && curr.c === endPos.c) return { visitedOrder, path: reconstructPath(parent), found: true };
        for (const n of getNeighbors(curr.r, curr.c)) {
            const nk = `${n.r},${n.c}`;
            if (!visited.has(nk)) { parent[nk] = curr; stack.push(n); }
        }
    }
    return { visitedOrder, path: [], found: false };
}

function runAStar() {
    const h = (a, b) => Math.abs(a.r - b.r) + Math.abs(a.c - b.c);
    const open = [{ ...startPos, g: 0, f: h(startPos, endPos) }], visited = new Set(), gScore = { [`${startPos.r},${startPos.c}`]: 0 }, parent = {}, visitedOrder = [];
    while (open.length) {
        open.sort((a, b) => a.f - b.f);
        const curr = open.shift(), k = `${curr.r},${curr.c}`;
        if (visited.has(k)) continue;
        visited.add(k); visitedOrder.push(curr);
        if (curr.r === endPos.r && curr.c === endPos.c) return { visitedOrder, path: reconstructPath(parent), found: true };
        for (const n of getNeighbors(curr.r, curr.c)) {
            const nk = `${n.r},${n.c}`, tg = curr.g + 1;
            if (tg < (gScore[nk] ?? Infinity)) {
                parent[nk] = curr; gScore[nk] = tg;
                open.push({ r: n.r, c: n.c, g: tg, f: tg + h(n, endPos) });
            }
        }
    }
    return { visitedOrder, path: [], found: false };
}

// 6. Animator
async function startSearch() {
    if (isRunning || !gridEl) return;
    isRunning = true;
    clearPathVisuals();
    const algo = document.getElementById("algo-select").value;
    statusBar.textContent = `Running ${algo}...`;
    const res = algo === "BFS" ? runBFS() : algo === "DFS" ? runDFS() : runAStar();

    for (const p of res.visitedOrder) {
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
        statusBar.textContent = `${algo} | Path found! Visited: ${res.visitedOrder.length} | Path length: ${res.path.length}`;
        saveScore(algo, res.visitedOrder.length, res.path.length);
    } else {
        statusBar.textContent = `${algo} | No path found!`;
    }
    isRunning = false;
}

// 7. Auth & Leaderboard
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
    updateAuthNavbar(); closeAuthModal();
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

function saveScore(algo, visited, pathLength) {
    const user = localStorage.getItem("maze_current_user") || "Guest Explorer";
    const scores = JSON.parse(localStorage.getItem("maze_leaderboard") || "[]");
    scores.push({ user, theme: currentThemeName, algo, visited, pathLength });
    scores.sort((a, b) => a.visited - b.visited);
    localStorage.setItem("maze_leaderboard", JSON.stringify(scores.slice(0, 8)));
    renderLeaderboard();
}

function renderLeaderboard() {
    const tbody = document.getElementById("leaderboard-body");
    if (!tbody) return;
    let scores = JSON.parse(localStorage.getItem("maze_leaderboard") || "[]");
    if (!scores.length) {
        scores = [
            { user: "Diksha", theme: "The Original Garden", algo: "A*", visited: 18, pathLength: 15 },
            { user: "Manpreet", theme: "The Twisted Trail", algo: "BFS", visited: 29, pathLength: 17 }
        ];
    }
    tbody.innerHTML = scores.map((s, i) => `<tr><td>#${i+1}</td><td>${s.user}</td><td>${s.theme}</td><td><strong>${s.algo}</strong></td><td>${s.visited}</td><td>${s.pathLength}</td></tr>`).join("");
}

// 8. Controls & Init
function updateModeButtons() {
    document.getElementById("btn-set-start")?.classList.toggle("active-mode", clickMode === "start");
    document.getElementById("btn-set-end")?.classList.toggle("active-mode", clickMode === "end");
}

document.querySelectorAll(".select-pattern").forEach(btn => {
    btn.onclick = () => {
        currentTheme = btn.dataset.pattern;
        currentThemeName = themeTitles[currentTheme] || "The Original Garden";
        document.getElementById("active-theme-title").textContent = currentThemeName;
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