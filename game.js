const SIZE = 4;
const STORAGE_KEY = "prj2048-best-score";

const boardEl = document.getElementById("board");
const scoreEl = document.getElementById("score");
const bestScoreEl = document.getElementById("best-score");
const statusEl = document.getElementById("status");
const overlayEl = document.getElementById("overlay");
const overlayTitleEl = document.getElementById("overlay-title");
const overlayCopyEl = document.getElementById("overlay-copy");
const newGameBtn = document.getElementById("new-game");
const restartBtn = document.getElementById("restart");
const overlayRestartBtn = document.getElementById("overlay-restart");
const padButtons = document.querySelectorAll("[data-dir]");

let board = [];
let score = 0;
let bestScore = Number(localStorage.getItem(STORAGE_KEY) || 0);
let hasWon = false;
let winAcknowledged = false;
let gameOver = false;
let nextTileId = 1;
let lastSpawnId = null;
let tileNodes = new Map();

function createTile(value) {
  return {
    id: nextTileId++,
    value,
    merged: false,
  };
}

function createEmptyBoard() {
  return Array.from({ length: SIZE }, () => Array(SIZE).fill(null));
}

function boardHasMoves(current) {
  for (let row = 0; row < SIZE; row += 1) {
    for (let col = 0; col < SIZE; col += 1) {
      const tile = current[row][col];
      if (!tile) {
        return true;
      }
      if (col < SIZE - 1 && tile.value === current[row][col + 1]?.value) {
        return true;
      }
      if (row < SIZE - 1 && tile.value === current[row + 1][col]?.value) {
        return true;
      }
    }
  }
  return false;
}

function getTransform(row, col) {
  const boardWidth = boardEl.getBoundingClientRect().width;
  const gap = parseFloat(getComputedStyle(boardEl).getPropertyValue("--gap")) || 12;
  const tileSize = (boardWidth - gap * (SIZE + 1)) / SIZE;
  const x = gap + col * (tileSize + gap);
  const y = gap + row * (tileSize + gap);
  return { x, y, tileSize };
}

function initCells() {
  const layer = document.createElement("div");
  layer.className = "cell-layer";

  for (let row = 0; row < SIZE; row += 1) {
    for (let col = 0; col < SIZE; col += 1) {
      const cell = document.createElement("div");
      cell.className = "cell";
      cell.dataset.row = String(row);
      cell.dataset.col = String(col);
      layer.appendChild(cell);
    }
  }

  boardEl.appendChild(layer);
}

function syncCellLayer() {
  const cellLayer = boardEl.querySelector(".cell-layer");
  if (!cellLayer) {
    return;
  }

  const cells = cellLayer.querySelectorAll(".cell");
  cells.forEach((cell) => {
    const row = Number(cell.dataset.row);
    const col = Number(cell.dataset.col);
    const { x, y, tileSize } = getTransform(row, col);
    cell.style.width = `${tileSize}px`;
    cell.style.height = `${tileSize}px`;
    cell.style.transform = `translate(${x}px, ${y}px)`;
  });
}

function updateScoreboard() {
  scoreEl.textContent = String(score);
  bestScoreEl.textContent = String(bestScore);
}

function updateStatus(message) {
  statusEl.textContent = message;
}

function spawnTile() {
  const empties = [];

  for (let row = 0; row < SIZE; row += 1) {
    for (let col = 0; col < SIZE; col += 1) {
      if (!board[row][col]) {
        empties.push([row, col]);
      }
    }
  }

  if (empties.length === 0) {
    return false;
  }

  const [row, col] = empties[Math.floor(Math.random() * empties.length)];
  const tile = createTile(Math.random() < 0.9 ? 2 : 4);
  board[row][col] = tile;
  lastSpawnId = tile.id;
  return true;
}

function buildTileElement(tile) {
  const node = document.createElement("div");
  node.className = "tile";
  node.dataset.value = String(tile.value);
  node.dataset.tileId = String(tile.id);
  node.setAttribute("role", "gridcell");
  node.setAttribute("aria-label", `数字 ${tile.value}`);
  node.innerHTML = `<span>${tile.value}</span>`;
  tileNodes.set(tile.id, node);
  return node;
}

function positionTileElement(node, row, col, tileSize) {
  const { x, y } = getTransform(row, col);
  node.style.width = `${tileSize}px`;
  node.style.height = `${tileSize}px`;
  node.style.transform = `translate(${x}px, ${y}px)`;
}

function render() {
  syncCellLayer();

  const tileLayer = boardEl.querySelector(".tile-layer") || document.createElement("div");
  if (!tileLayer.parentNode) {
    tileLayer.className = "tile-layer";
    boardEl.appendChild(tileLayer);
  }

  const nextIds = new Set();
  const tileSize = (() => {
    const boardWidth = boardEl.getBoundingClientRect().width;
    const gap = parseFloat(getComputedStyle(boardEl).getPropertyValue("--gap")) || 12;
    return (boardWidth - gap * (SIZE + 1)) / SIZE;
  })();

  for (let row = 0; row < SIZE; row += 1) {
    for (let col = 0; col < SIZE; col += 1) {
      const tile = board[row][col];
      if (!tile) {
        continue;
      }

      nextIds.add(tile.id);
      let node = tileNodes.get(tile.id);
      if (!node) {
        node = buildTileElement(tile);
      }

      node.dataset.value = String(tile.value);
      node.setAttribute("aria-label", `数字 ${tile.value}`);
      node.innerHTML = `<span>${tile.value}</span>`;
      node.classList.toggle("is-new", tile.id === lastSpawnId);
      node.classList.toggle("is-merged", Boolean(tile.merged));
      positionTileElement(node, row, col, tileSize);
      tileLayer.appendChild(node);
    }
  }

  for (const [id, node] of tileNodes.entries()) {
    if (!nextIds.has(id)) {
      node.remove();
      tileNodes.delete(id);
    }
  }

  updateScoreboard();

  const canContinue = boardHasMoves(board);
  gameOver = !canContinue;

  if (hasWon && !winAcknowledged) {
    const winCopy = canContinue
      ? "已经合成到 2048 了，点击继续游戏还能冲更高分。"
      : "已经合成到 2048，但棋盘也已经走不动了。";

    overlayEl.classList.remove("hidden");
    overlayEl.setAttribute("aria-hidden", "false");
    overlayTitleEl.textContent = "你赢了";
    overlayCopyEl.textContent = winCopy;
    overlayRestartBtn.textContent = canContinue ? "继续游戏" : "再来一局";
    updateStatus("你已经合成 2048，可以选择继续游戏。");
  } else if (!canContinue) {
    overlayEl.classList.remove("hidden");
    overlayEl.setAttribute("aria-hidden", "false");
    overlayTitleEl.textContent = "游戏结束";
    overlayCopyEl.textContent = "棋盘已经没有可移动的位置了，点击再来一局重新开始。";
    overlayRestartBtn.textContent = "再来一局";
    updateStatus("游戏结束了，点击新游戏继续。");
  } else {
    overlayEl.classList.add("hidden");
    overlayEl.setAttribute("aria-hidden", "true");
  }

  requestAnimationFrame(() => {
    tileLayer.querySelectorAll(".tile").forEach((tile) => {
      tile.classList.remove("is-new");
      tile.classList.remove("is-merged");
    });
    for (let row = 0; row < SIZE; row += 1) {
      for (let col = 0; col < SIZE; col += 1) {
        const tile = board[row][col];
        if (tile) {
          tile.merged = false;
        }
      }
    }
    lastSpawnId = null;
  });
}

function resetGame() {
  board = createEmptyBoard();
  score = 0;
  hasWon = false;
  winAcknowledged = false;
  gameOver = false;
  lastSpawnId = null;
  nextTileId = 1;
  tileNodes.forEach((node) => node.remove());
  tileNodes = new Map();
  spawnTile();
  spawnTile();
  updateStatus("新的棋盘已经打开，准备开始合并。");
  render();
}

function mergeLine(line) {
  const tiles = line.filter(Boolean);
  const merged = [];
  let gained = 0;
  let moved = false;

  for (let i = 0; i < tiles.length; i += 1) {
    const current = tiles[i];
    const next = tiles[i + 1];

    if (next && current.value === next.value) {
      const mergedTile = createTile(current.value * 2);
      mergedTile.merged = true;
      merged.push(mergedTile);
      gained += mergedTile.value;
      moved = true;
      i += 1;
    } else {
      merged.push(current);
    }
  }

  while (merged.length < SIZE) {
    merged.push(null);
  }

  for (let i = 0; i < SIZE; i += 1) {
    if (merged[i] !== line[i]) {
      moved = true;
      break;
    }
  }

  return { line: merged, gained, moved };
}

function move(direction) {
  if (gameOver) {
    return;
  }

  const previous = board.map((row) => [...row]);
  let moved = false;
  let gainedTotal = 0;
  const nextBoard = createEmptyBoard();

  for (let row = 0; row < SIZE; row += 1) {
    const sourceLine = [];

    for (let col = 0; col < SIZE; col += 1) {
      if (direction === "left") {
        sourceLine.push(board[row][col]);
      } else if (direction === "right") {
        sourceLine.push(board[row][SIZE - 1 - col]);
      } else if (direction === "up") {
        sourceLine.push(board[col][row]);
      } else {
        sourceLine.push(board[SIZE - 1 - col][row]);
      }
    }

    const { line, gained, moved: lineMoved } = mergeLine(sourceLine);
    gainedTotal += gained;
    moved = moved || lineMoved;
    for (let col = 0; col < SIZE; col += 1) {
      if (direction === "left") {
        nextBoard[row][col] = line[col];
      } else if (direction === "right") {
        nextBoard[row][SIZE - 1 - col] = line[col];
      } else if (direction === "up") {
        nextBoard[col][row] = line[col];
      } else {
        nextBoard[SIZE - 1 - col][row] = line[col];
      }
    }
  }

  for (let row = 0; row < SIZE; row += 1) {
    for (let col = 0; col < SIZE; col += 1) {
      if (nextBoard[row][col] !== previous[row][col]) {
        moved = true;
      }
    }
  }

  if (!moved) {
    updateStatus("这一方向没有变化，换个方向试试。");
    return;
  }

  board = nextBoard;
  score += gainedTotal;
  bestScore = Math.max(bestScore, score);
  localStorage.setItem(STORAGE_KEY, String(bestScore));

  if (board.some((row) => row.some((tile) => tile && tile.value === 2048))) {
    hasWon = true;
  }

  lastSpawnId = null;
  spawnTile();
  gameOver = !boardHasMoves(board);
  render();
}

function handleKeydown(event) {
  const map = {
    ArrowLeft: "left",
    ArrowRight: "right",
    ArrowUp: "up",
    ArrowDown: "down",
    a: "left",
    d: "right",
    w: "up",
    s: "down",
    A: "left",
    D: "right",
    W: "up",
    S: "down",
  };

  const direction = map[event.key];
  if (!direction) {
    return;
  }

  event.preventDefault();
  move(direction);
}

function handleOverlayAction() {
  if (hasWon && !winAcknowledged && boardHasMoves(board)) {
    winAcknowledged = true;
    updateStatus("继续挑战已开启，下一步仍然可以移动。");
    render();
    return;
  }

  resetGame();
}

function setupControls() {
  padButtons.forEach((button) => {
    button.addEventListener("click", () => move(button.dataset.dir));
  });

  newGameBtn.addEventListener("click", resetGame);
  restartBtn.addEventListener("click", resetGame);
  overlayRestartBtn.addEventListener("click", handleOverlayAction);
  window.addEventListener("keydown", handleKeydown);
  window.addEventListener("resize", render);
}

function boot() {
  initCells();
  updateScoreboard();
  setupControls();
  resetGame();
}

boot();
