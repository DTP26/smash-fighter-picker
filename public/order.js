document.addEventListener("DOMContentLoaded", async () => {

    const response = await fetch("/api/data");
    const data = await response.json();

    const characters = data.attributes;
    const matchups = data.matchups;

    const grid = document.getElementById("matchupGrid");

    console.log(matchups);

    function buildTile(fighter) {
        // each character has their icon placed on their own button
        const tile = document.createElement("button");
        tile.type = "button"; 
        tile.className = "matchup-tile";

        // edge case for pokemon trainer (combines squirtle, ivysaur, and charizard)
        if (fighter.id > 37 && fighter.id < 41) {
            if (fighter.id == 38) {
                tile.dataset.characterId = fighter.id;
                tile.title = "Pokemon Trainer";
            } else {
                return -1;
            }
        // edge case for pyra / mythra 
        } else if (fighter.id == 86 || fighter.id == 87) {
            if (fighter.id == 86) {
                tile.dataset.characterId = fighter.id;
                tile.title = "Pyra & Mythra";
            } else {
                return -1;
            }
        } else {
            tile.dataset.characterId = fighter.id;
            tile.title = fighter.name;
        }

        // sets title to display upon hover, initial status to unselected, and loads character icon
        tile.setAttribute("aria-label", tile.title);
        tile.setAttribute("aria-pressed", "false");

        const img = document.createElement("img");
        img.src = `fighterIcons/${tile.title}.png`;
        img.alt = ""; // the button's aria-label already names it
        img.loading = "lazy";

        // If a file name doesn't match, show the name as text so it's obvious
        // which icon is missing instead of leaving a blank tile.
        img.addEventListener("error", () => {
        tile.classList.add("matchup-tile--noicon");
        tile.textContent = tile.title;
        });

        tile.appendChild(img);
        return tile;
    }

    const miis = new Set();

    characters.forEach(fighter => {
        tile = buildTile(fighter);
        if (tile != -1) {
            if (tile.title.includes("Mii")) {
                miis.add(tile);
            } else {
                grid.appendChild(tile);
            }
        }     
    });

    miis.forEach(mii => grid.appendChild(mii));

    // given a list of characters, picks the best option between 
    // those characters for every matchup

    function characterOrder(mains, matchups) {
        for (i = 1; i < 90; i++) {
            // skip 39, 40, and 87 (ivysaur, charizard, mythra)
            if (i === 39 || i === 40 || i === 87) {
                continue;
            }
            let resultMainId = -1;
            let resultMainScore = -2;
            for (const mainId of Object.keys(mains)) {
                let currMainScore = matchups[mainId][i] - matchups[i][mainId];
                // chooses a main if they perform better or just as well with a higher priority 
                if (resultMainId == -1 || currMainScore > resultMainScore || (currMainScore == resultMainScore && mains[mainId].priority < mains[resultMainId].priority)) {
                    resultMainScore = currMainScore;
                    resultMainId = mainId;
                } 
            }
            mains[resultMainId].matchups.push(i);
        }
    }

    // this will represent the characters the user plays 
    // the user orders the characters based on who they main/secondary/etc
    // each characters stores their id, priority, and the matchups they will play into
    let userCharacters = {};
    userCharacters[1] = {priority: 1, matchups: []}; 
    userCharacters[21] = {priority: 2, matchups: []}; 
    userCharacters[67] = {priority: 3, matchups: []}; 

    characterOrder(userCharacters, matchups);
    console.log(userCharacters);

});