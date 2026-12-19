const STAT_DEFS = {
    "run_speed" : {label: "Run Speed", values: { 1: "Fast", 0: "Average", "-1": "Slow" } },
    "initial_dash" : {label: "Initial Dash", values: { 1: "Fast", 0: "Average", "-1": "Slow" } },
    "air_speed" : {label: "Air Speed", values: { 1: "Fast", 0: "Average", "-1": "Slow" } },
    "air_acceleration": {label: "Air Acceleration", values: { 1: "Fast", 0: "Average", "-1": "Slow" } },
    "weight": { label: "Weight", values: { 1: "Heavy", 0: "Average", "-1": "Light" } },
    "normal_fall": {label: "Normal Fall Speed", values: { 1: "Fast-Faller", 0: "Average", "-1": "Floaty" } },
    "fast_fall": {label: "Fast Fall Speed", values: { 1: "Fast-Faller", 0: "Average", "-1": "Floaty" } },
    "fast_escape": {label: "Fast Escape Option", values: { "true": "Yes", "false": "No" } },
    "multiple_jumps": {label: "Multiple Double Jumps", values: { "true": "Yes", "false": "No" } },
    "anti_projectile": {label: "Anti-Projectile Move", values: { "true": "Yes", "false": "No" } },
    "has_item": {label: "Has Item", values: { "true": "Yes", "false": "No" } },
    "has_zair": {label: "Has Zair", values: { "true": "Yes", "false": "No" } },
    "sig_change": {label: "Form/Moveset Change", values: { "true": "Yes", "false": "No" } },
    
    "effective_range":
    {label: "Effective Range",
        values: { 5: "Long Range", 4: "Long-Mid Range", 3: "Mid Range", 2: "Close-Mid Range", 1: "Close Range", 6: "Adaptive" }
    },
};

const blurbs = {
    1 : ["The fair combo is even COOLER the 100th time!", "Daring today aren't we?"],
    2 : ["Just wait for the smash 6 bananza buffs!", "Game accurate dash attack usage"],
    3 : ["I paused Elite Smash to be here!", "Actually does need the nair. Isn't any cooler for it"],
    4 : ["More wifi players than sales numbers", "Could've sworn she was cooler in her games..."],
    5 : ["Still a lame zoner, but now with cool victory screens!", "Name five metroid prime characters NOW"],
    6 : ["I wonder want he will do out of shield!", "Accessibility feature double jump"],
    7 : ["'Suck and cuck' please get a job.", "Getting camped since 1999"],
    8 : ["His best days will always be behind him", "Upgraded from a Smash character to a Mario character!"],
    9 : ["Barely any losing matchups, even less relevant players!", "Battle timer is ON"],
    10 : ["No healthcare is saving you from this freak", "Smash's actual horror rep"], 
    11 : [""]
}

const getRandomElement = (arr) => 
  arr.length ? arr[Math.floor(Math.random() * arr.length)] : undefined;

document.addEventListener("DOMContentLoaded", async () => {
    const response = await fetch("/api/data");
    const data = await response.json();

  
    const attributes = data.attributes;
    const matchups = data.matchups;

    let select = document.getElementById('fighterSelect');
    let image = document.getElementById('fighterImage');
    let blurb = document.getElementById('fighterBlurb');

    let matchupsContainer = document.getElementById('matchupsContainer');
    let w = document.getElementById('Winning');
    let w_e = document.getElementById('Winning/Even');
    let e = document.getElementById('Even');
    let v = document.getElementById('Volatile');
    let e_l = document.getElementById('Even/Losing');
    let l = document.getElementById('Losing');


    for (character of attributes) {
        if (character.id == 39 || character.id == 40 || character.id == 87) {
            continue;
        }
        else if (character.id == 38) {
            select.add(new Option("Pokemon Trainer", character.id));
        } 
        else if (character.id == 86) {
            select.add(new Option("Pyra & Mythra", character.id));
        } else {
            select.add(new Option(character.name, character.id));
        }
    }

    select.addEventListener('change', () => {
        // update character image
        if (select.value == 38) {
            image.src = `/fighterRenders/Pokemon Trainer.png`;
        } else if (select.value == 86) {
            image.src = `/fighterRenders/Pyra & Mythra.png`;
        } else {
            image.src = `/fighterRenders/${attributes[select.value - 1].name}.png`;
        }

        // update blurb 

        blurb.textContent = getRandomElement(blurbs[select.value]);

        // update matchups 
        for (tier of document.getElementsByClassName("matchup-tier")) {
            tier.replaceChildren();
        };

        for (character of attributes) {
            const img = document.createElement("img");
            img.className = "fighter-icon";
            if (character.id == 38) {
                img.src = `/fighterIcons/Pokemon Trainer.png`;
            } else if (character.id == 86) {
                img.src = `/fighterIcons/Pyra & Mythra.png`;
            } else {
                img.src = `/fighterIcons/${character.name}.png`;
            }
            if (character.id == 39 || character.id == 40 || character.id == 87) {
                continue;
            } 
            else {
                const matchupScore = matchups[select.value][character.id] - matchups[character.id][select.value];
                switch(matchupScore) {
                    case 2:
                        w.appendChild(img);
                        break;
                    case 1:
                        w_e.appendChild(img);
                        break;
                    case 0:
                        matchups[select.value][character.id] == 0 ? e.appendChild(img) : v.appendChild(img);
                        break;
                    case -1:
                        e_l.appendChild(img);
                        break;
                    case -2:
                        l.appendChild(img);
                        break;
                    default:
                        console.log(`There is something wrong with the ${attributes[select.value - 1].name} ${character.name} matchup...`);

                }
            }
        }
        for (tier of document.getElementsByClassName("matchup-tier")) {
            if (tier.children.length > 0) {
                // don't nee seperator for final tier
                if (tier.id != "Losing") {
                    let seperator = document.createElement("div");
                    seperator.className = "matchup-seperator";
                    tier.appendChild(seperator);
                }
                tier.style.display = ""
                document.getElementById(tier.id + "Heading").style.display = "";
            } else {
                console.log("not displaying " + tier.id);
                tier.style.display = "none"
                document.getElementById(tier.id + "Heading").style.display = "none";
            }
        };

        // update attributes 
        for (attribute of Object.keys(attributes[select.value - 1])) {
            if (Object.hasOwn(STAT_DEFS, attribute)) {
                let def = STAT_DEFS[attribute];
                let charValue = STAT_DEFS[attribute].values[attributes[select.value - 1][attribute]];
                let listItem = document.getElementById(attribute);
                if (listItem != null) {
                    listItem.textContent = def.label + ": " + charValue;
                } else {
                    console.log("element not found");
                }
            }

        }

    });

    select.dispatchEvent(new Event('change'));
});