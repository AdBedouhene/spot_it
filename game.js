const COLORS = {
  "Bleu": "#0000FF", "Jaune": "#FFFF00", "Vert": "#00AA00", "Rouge": "#FF0000",
  "Orange": "#FFA500", "Noir": "#000000", "Blanc": "#FFFFFF", "Violet": "#800080",
  "Rose": "#FF69B4", "Marron": "#8B4513", "Gris": "#808080", "Cyan": "#00CED1",
};

const MIN_COLOR_SPREAD = 80;
const MIN_BRIGHTNESS = 80;

// STATE
let contentMode = "letters";
let randomOrder = false;
let numMin = 0, numMax = 9;
let items = [], colors = {}, indexMap = {};
let validated = new Set();
let currentIndex = -1;

// DOM
const gridEl = document.getElementById("grid");
const canvas = document.getElementById("bigCanvas");
const ctx = canvas.getContext("2d");
const orderBtn = document.getElementById("orderBtn");
const contentBtn = document.getElementById("contentBtn");
const completionPopup = document.getElementById("completionPopup");
const completionButtons = document.getElementById("completionButtons");
const nextBtn = document.getElementById("nextBtn");
const prevBtn = document.getElementById("prevBtn");
const finishBtn = document.getElementById("finishBtn");

// HELPERS
function randomNonGrayColor() {
  while (true) {
    const r = Math.random() * 255 | 0;
    const g = Math.random() * 255 | 0;
    const b = Math.random() * 255 | 0;
    const spread = Math.max(r, g, b) - Math.min(r, g, b);
    const brightness = (r + g + b) / 3;
    if (spread >= MIN_COLOR_SPREAD && brightness >= MIN_BRIGHTNESS)
      return `rgb(${r},${g},${b})`;
  }
}
function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.random() * (i + 1) | 0;
    [a[i], a[j]] = [a[j], a[i]];
  }
}

// DATA
function generateItems(preserveIndex = false) {
  if (!preserveIndex) {
    validated.clear();
    currentIndex = -1;
  }

  if (contentMode === "letters") {
    items = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
    colors = Object.fromEntries(items.map(i => [i, randomNonGrayColor()]));
  } else if (contentMode === "numbers") {
    items = [];
    for (let i = numMin; i <= numMax; i++) items.push(String(i));
    items.forEach(i => { if (!colors[i]) colors[i] = randomNonGrayColor(); });
  } else {
    items = Object.keys(COLORS);
    colors = { ...COLORS };
  }

  if (randomOrder && contentMode !== "colors") shuffle(items);
  indexMap = {};
  items.forEach((v, i) => indexMap[v] = i);

  rebuildGrid();
  if (!preserveIndex) nextItem();
}

// UI
function rebuildGrid() {
  gridEl.innerHTML = "";
  items.forEach(item => {
    const div = document.createElement("div");
    div.className = "grid-item" + (contentMode === "colors" ? " color" : "");
    if (contentMode !== "colors") {
      div.textContent = item;
    } else {
      const square = document.createElement("div");
      square.className = "color-square";
      div.appendChild(square);

      const name = document.createElement("span");
      name.textContent = item;
      div.appendChild(name);
    }
    gridEl.appendChild(div);
  });
}

function updateGrid() {
  [...gridEl.children].forEach((el, i) => {
    if (validated.has(i)) {
      if (contentMode === "colors") el.children[0].style.background = colors[items[i]];
      else el.style.color = colors[items[i]];
    } else {
      if (contentMode === "colors") el.children[0].style.background = "#fff";
      else el.style.color = "#ccc";
    }
  });
}

function updateProgress() {
  document.getElementById("progressText").textContent =
    `${currentIndex + 1} / ${items.length}`;
  document.getElementById("progressFill").style.width =
    `${((currentIndex + 1) / items.length) * 100}%`;
}

function drawItem() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const item = items[currentIndex];

  if (contentMode === "colors") {
    ctx.fillStyle = colors[item];
    ctx.fillRect(50, 50, 400, 400);
    ctx.strokeStyle = "#444";
    ctx.lineWidth = 4;
    ctx.strokeRect(50, 50, 400, 400);
  } else {
    ctx.fillStyle = colors[item];
    ctx.font = "bold 260px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(item, canvas.width / 2 - 10, canvas.height / 2);
  }

  updateGrid();
  updateProgress();
  updateNavButtons();
}

// NAVIGATION
function nextItem() {
  if (currentIndex < items.length - 1) {
    currentIndex++;
    validated.add(currentIndex);
    drawItem();
  }
}

function previousItem() {
  if (currentIndex > 0) {
    validated.delete(currentIndex);
    currentIndex--;
    drawItem();
  }
}

function updateNavButtons() {
  if (currentIndex === items.length - 1) {
    nextBtn.style.display = "none";
    finishBtn.style.display = "inline-flex";
  } else {
    nextBtn.style.display = "inline-flex";
    finishBtn.style.display = "none";
  }
}

// BUTTONS
nextBtn.onclick = nextItem;
prevBtn.onclick = previousItem;
finishBtn.onclick = showCompletion;

document.getElementById("restartBtn").onclick = () => generateItems(false);
orderBtn.onclick = () => { randomOrder = !randomOrder; updateButtons(); generateItems(false); };
contentBtn.onclick = () => {
  contentMode = contentMode === "letters" ? "numbers" :
    contentMode === "numbers" ? "colors" : "letters";
  updateButtons();
  generateItems(false);
};

document.getElementById("plusBtn").onclick = () => { numMax++; generateItems(true); };
document.getElementById("minusBtn").onclick = () => { if (numMax > numMin + 1) { numMax--; generateItems(true); } };
document.getElementById("editMaxBtn").onclick = () => {
  const mx = parseInt(prompt("Maximum nombre:", numMax));
  if (!isNaN(mx) && mx > numMin) { numMax = mx; generateItems(true); }
};

function updateButtons() {
  orderBtn.style.display = contentMode === "colors" ? "none" : "inline-block";
  orderBtn.textContent = randomOrder ? "ordonné" : "aléatoire";
  contentBtn.textContent =
    contentMode === "letters" ? "nombres" :
      contentMode === "numbers" ? "couleurs" : "lettres";
  document.querySelectorAll(".num-only")
    .forEach(b => b.style.display = contentMode === "numbers" ? "inline-block" : "none");
}

// Keyboard
document.addEventListener("keydown", e => {
  if (e.key === "ArrowRight") nextItem();
  if (e.key === "ArrowLeft") previousItem();
});

// COMPLETION
function showCompletion() {
  completionPopup.style.display = "flex";
  completionButtons.innerHTML = "";

  ["lettres", "nombres", "couleurs"].forEach(mode => {
    if (
      (mode === "lettres" && contentMode !== "letters") ||
      (mode === "nombres" && contentMode !== "numbers") ||
      (mode === "couleurs" && contentMode !== "colors")
    ) {
      const btn = document.createElement("button");
      btn.textContent = "Passer aux " + mode;
      btn.onclick = () => {
        contentMode = mode === "lettres" ? "letters" :
          mode === "nombres" ? "numbers" : "colors";
        completionPopup.style.display = "none";
        updateButtons();
        generateItems(false);
      };
      completionButtons.appendChild(btn);
    }
  });

  const restartBtn = document.createElement("button");
  restartBtn.textContent = "Recommencer (même mode)";
  restartBtn.onclick = () => {
    completionPopup.style.display = "none";
    generateItems(false);
  };
  completionButtons.appendChild(restartBtn);
}

// START
updateButtons();
generateItems(false);
