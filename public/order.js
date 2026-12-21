// ===================================================================
// Mains page
//
// Pick up to MAX_PICKS characters, order them by priority, and see which
// of them is the best pick into every matchup. There is no submit button:
// every click or drag calls render(), which redraws the page from `picks`.
//
// The data flow is one-way:
//   picks (an array of character ids, best priority first)
//     -> characterOrder()  decides who covers which matchup
//     -> render()          redraws the grid, the priority list and the results
// To change what the page shows, change `picks`, then call render().
// ===================================================================

// ---- settings you might want to change --------------------------------

const MAX_PICKS = 5;                       // also the number of result rows (the CSS reads it from here)
const ICON_PATH = "/fighterIcons";         // small icons: pick grid, priority list, matchup icons
const RENDER_PATH = "/fighterRenders";     // big portraits on the right
const STORAGE_KEY = "mainsPicks";          // where the picks are remembered for this tab

// Ivysaur (39), Charizard (40) and Mythra (87) are part of Pokemon Trainer (38)
// and Pyra & Mythra (86), so they are never shown or counted on their own.
const MERGED_IDS = new Set([39, 40, 87]);

// ---- small helpers that don't touch the page ----------------------------

// The name used for icon/render file names and labels (same edge cases as matchups.js).
function displayName(fighter) {
  if (Number(fighter.id) === 38) return "Pokemon Trainer";
  if (Number(fighter.id) === 86) return "Pyra & Mythra";
  return fighter.name;
}

// 1 -> "1st", 2 -> "2nd", 11 -> "11th", ...
function ordinal(n) {
  const lastTwo = n % 100;
  if (lastTwo >= 11 && lastTwo <= 13) return n + "th";
  return n + (["th", "st", "nd", "rd"][n % 10] || "th");
}

// Finds the best option amongst the user's selected characters for each matchup
// Also keeps track of matchups that all of the characters lose
//   mains:     { [characterId]: { priority, matchups: [] } }   (lower priority number = more important)
//   matchups:  matchups[a][b] = how a's players rate a vs b
//   opponents: the ids to hand out (every character that can be fought)
//   bias: if true, the higher prority character will only be superceded if they lose to a character
//   allLose: a set of characters that all of the users mains lose to

function characterOrder(mains, matchups, opponents, bias, allLose) {
  const mainIds = Object.keys(mains);
  allLose.clear();
  mainIds.forEach(id => { mains[id].matchups = []; });
  if (mainIds.length === 0) return;


  for (const opponent of opponents) {

    let bestId = null;
    let bestScore = -Infinity;
    for (const mainId of mainIds) {
      const score = matchups[mainId][opponent] - matchups[opponent][mainId];
      if (bestId === null) {
          bestScore = score;
          bestId = mainId;
      }
      else if (mains[mainId].priority < mains[bestId].priority) {
        if (score >= bestScore || (bias && (score >= 0))) {
          bestScore = score;
          bestId = mainId;
        }
      } else if (score > bestScore && (bestScore < 0 || !bias)) {
          bestScore = score;
          bestId = mainId;
      } 
    }
    mains[bestId].matchups.push(opponent);
    if (bestScore == -2) {
      allLose.add(opponent);
    }
  }
}

// ---- the page ---------------------------------------------------------------

document.addEventListener("DOMContentLoaded", async () => {
  const pickGrid = document.getElementById("pickGrid");
  const mainBias = document.getElementById("mainBias");
  const priorityList = document.getElementById("priorityList");
  const resultsBox = document.getElementById("mainsResults");
  const loseGrid = document.getElementById("loseGrid");
  const loseMessage = document.getElementById("loseMessage");

  // ---- load the data -----------------------------------------------------
  let characters;
  let matchups;
  try {
    const response = await fetch("/api/data");
    if (!response.ok) throw new Error(`Failed to fetch data: ${response.status}`);
    const data = await response.json();
    characters = data.attributes;
    matchups = data.matchups;
  } catch (err) {
    console.error(err);
    pickGrid.textContent = "Couldn't load the character list.";
    return;
  }

  // ---- the roster ----------------------------------------------------------
  const roster = characters.filter(c => !MERGED_IDS.has(Number(c.id)));
  const isMii = c => displayName(c).includes("Mii");
  // grid order = id order with the Miis last, like the select screen
  const gridOrder = [...roster.filter(c => !isMii(c)), ...roster.filter(isMii)];

  const byId = new Map(roster.map(c => [Number(c.id), c]));
  const orderIndex = new Map(gridOrder.map((c, i) => [Number(c.id), i]));
  const opponentIds = roster.map(c => Number(c.id));

  // ---- state -----------------------------------------------------------------
  // The only thing that changes while the page is used: character ids, best priority first.
  let picks = loadPicks();

  function loadPicks() {
    try {
      const saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY)) || [];
      return [...new Set(saved.map(Number))].filter(id => byId.has(id)).slice(0, MAX_PICKS);
    } catch {
      return [];
    }
  }

  function savePicks() {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(picks));
    } catch {
      // storage can be blocked; the page still works without it
    }
  }

  // ---- tiny DOM helper -------------------------------------------------------------
  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  // ---- the pick grid (top left) -----------------------------------------------------
  const tiles = new Map(); // character id -> its button

  gridOrder.forEach(character => {
    const id = Number(character.id);
    const name = displayName(character);

    const tile = el("button", "pick-tile");
    tile.type = "button";
    tile.dataset.characterId = id;
    tile.title = name;
    tile.setAttribute("aria-label", name);
    tile.setAttribute("aria-pressed", "false");

    const img = el("img");
    img.src = `${ICON_PATH}/${name}.png`;
    img.alt = "";
    img.loading = "lazy";
    // if an icon file is missing, show the name instead of a blank tile
    img.addEventListener("error", () => {
      tile.classList.add("pick-tile--noicon");
      tile.textContent = name;
    });

    tile.appendChild(img);
    pickGrid.appendChild(tile);
    tiles.set(id, tile);
  });

  // one listener for the whole grid (event delegation)
  pickGrid.addEventListener("click", e => {
    const tile = e.target.closest(".pick-tile");
    if (tile) togglePick(Number(tile.dataset.characterId));
  });

  function togglePick(id) {
    if (picks.includes(id)) {
      picks = picks.filter(pick => pick !== id);
    } else if (picks.length < MAX_PICKS) {
      picks.push(id);
    } else {
      return; // already full
    }
    render();
  }



  function renderGrid() {
    tiles.forEach((tile, id) => {
      const index = picks.indexOf(id);
      if (index === -1) {
        delete tile.dataset.rank;
        tile.setAttribute("aria-pressed", "false");
      } else {
        tile.dataset.rank = index + 1;   // the CSS shows this number as a badge
        tile.setAttribute("aria-pressed", "true");
      }
    });
    pickGrid.dataset.full = picks.length >= MAX_PICKS;  // the CSS dims the rest when full
  }

  // ---- the priority list (bottom left) ---------------------------------------------------
  function iconButton(action, label, glyph, disabled) {
    const button = el("button", "icon-btn", glyph);
    button.type = "button";
    button.dataset.action = action;
    button.setAttribute("aria-label", label);
    button.disabled = disabled;
    return button;
  }

  function renderList() {
    priorityList.replaceChildren();

    if (picks.length === 0) {
      priorityList.appendChild(el("li", "priority-empty", "Click characters above to add them."));
      return;
    }

    picks.forEach((id, index) => {
      const name = displayName(byId.get(id));

      const item = el("li", "priority-item");
      item.draggable = true;
      item.dataset.id = id;
      item.dataset.rank = index + 1;   // the CSS uses this for the gold / silver / bronze borders

      const icon = el("img", "priority-icon");
      icon.src = `${ICON_PATH}/${name}.png`;
      icon.alt = "";

      const buttons = el("span", "priority-buttons");
      buttons.appendChild(iconButton("up", `Move ${name} up`, "\u25B2", index === 0));
      buttons.appendChild(iconButton("down", `Move ${name} down`, "\u25BC", index === picks.length - 1));
      buttons.appendChild(iconButton("remove", `Remove ${name}`, "\u2715", false));

      item.appendChild(el("span", "priority-rank", index + 1));
      item.appendChild(icon);
      item.appendChild(el("span", "priority-name", name));
      item.appendChild(buttons);
      priorityList.appendChild(item);
    });
  }

  // the arrow and remove buttons (these also work with a keyboard or a touch screen)
  priorityList.addEventListener("click", e => {
    const button = e.target.closest("button[data-action]");
    if (!button) return;

    const id = Number(button.closest(".priority-item").dataset.id);
    const action = button.dataset.action;
    const index = picks.indexOf(id);

    if (action === "remove") {
      picks.splice(index, 1);
    } else {
      const target = action === "up" ? index - 1 : index + 1;
      if (target < 0 || target >= picks.length) return;
      [picks[index], picks[target]] = [picks[target], picks[index]];
    }

    render();
    // the list was rebuilt, so give keyboard focus back to the same button
    const again = priorityList.querySelector(`[data-id="${id}"] [data-action="${action}"]`);
    if (again) again.focus();
  });

  // dragging: while you drag, the row moves in the list; when you let go, the new order is read back into `picks`
  priorityList.addEventListener("dragstart", e => {
    const item = e.target.closest(".priority-item");
    if (!item) return;
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", item.dataset.id);   // Firefox needs some data to start a drag
    requestAnimationFrame(() => item.classList.add("dragging"));
  });

  priorityList.addEventListener("dragover", e => {
    e.preventDefault();   // without this the list is not a valid drop target
    const dragging = priorityList.querySelector(".dragging");
    if (!dragging) return;

    // the row we're dragging goes just above the first row whose middle is below the pointer
    const others = [...priorityList.querySelectorAll(".priority-item")].filter(item => item !== dragging);
    const next = others.find(item => {
      const box = item.getBoundingClientRect();
      return e.clientY < box.top + box.height / 2;
    });
    priorityList.insertBefore(dragging, next || null);
  });

  priorityList.addEventListener("dragend", () => {
    picks = [...priorityList.querySelectorAll(".priority-item")].map(item => Number(item.dataset.id));
    render();
  });

  // ---- the results (right side) --------------------------------------------------------------
  // Each row's icon area is sized by fitIcons(), which makes the matchup icons as big as
  // will fit. It re-runs whenever that area changes size (window resize, rotating a phone...).
  const resizeObserver = new ResizeObserver(entries => {
    entries.forEach(entry => fitIcons(entry.target));
  });


  function renderResults() {
    resizeObserver.disconnect();
    resultsBox.replaceChildren();
    resultsBox.style.setProperty("--slots", MAX_PICKS);   // the CSS makes this many equal rows

    // build the object characterOrder expects, then let it hand out the matchups
    const mains = {};
    picks.forEach((id, index) => {
      mains[id] = { priority: index + 1, matchups: [] };
    });
    const allLose = new Set();
    characterOrder(mains, matchups, opponentIds, mainBias.checked, allLose);

    picks.forEach((id, index) => {
      const name = displayName(byId.get(id));
      const wins = [...mains[id].matchups].sort((a, b) => orderIndex.get(a) - orderIndex.get(b));

      const row = el("article", "main-row");
      row.dataset.rank = index + 1;

      // left: portrait with a rank badge
      const portrait = el("div", "main-portrait");

      const portraitImg = el("img", "main-render");
      portraitImg.src = `${RENDER_PATH}/${name}.png`;
      portraitImg.alt = name;
      portrait.appendChild(portraitImg);
      portrait.appendChild(el("p", "main-count", `\n best option vs ${Math.round(wins.length / 86 * 100)}% of the cast`));
      

      const icons = el("div", "main-icons");
      wins.forEach(opponentId => {
        const opponentName = displayName(byId.get(opponentId));
        const icon = el("img", "main-icon");
        icon.src = `${ICON_PATH}/${opponentName}.png`;
        icon.alt = opponentName;
        icon.title = opponentName;
        icons.appendChild(icon);
      });
      if (wins.length === 0) {
        icons.appendChild(el("p", "main-empty", "Might be best to drop this character..."));
      }

      const body = el("div", "main-body");
      body.appendChild(icons);

      row.appendChild(portrait);
      row.appendChild(body);
      resultsBox.appendChild(row);
      
    });

    loseGrid.replaceChildren();

    if (picks.length == 0) {
      loseMessage.textContent = "";
      return;
    }
    if (allLose.size === 0) {
      loseMessage.className = "lose-message lose-message--clear";
      loseMessage.textContent = "Congrats! Your lineup has an at least debately even matchup into every character!";
      return;
    }

    const who = picks.length === 1 ? "Your character loses to " : "All of your roster loses to ";
    const them = allLose.size === 1 ? "this character" : `these ${allLose.size} characters`;
    loseMessage.className = "lose-message";
    loseMessage.textContent = `${who} ${them}:`;

     [...allLose].sort((a, b) => orderIndex.get(a) - orderIndex.get(b))  
      .forEach(id => {
        const name = displayName(byId.get(id));
        const icon = el("img", "lose-icon");
        icon.src = `${ICON_PATH}/${name}.png`;
        icon.alt = name;
        icon.title = name;
        loseGrid.appendChild(icon);
    });
  }

  mainBias.addEventListener("change", render);

  

  // ---- redraw everything ----------------------------------------------------------------------
  function render() {
    renderGrid();
    renderList();
    renderResults();
    savePicks();
  }

  render();
});
