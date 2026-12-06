document.addEventListener("DOMContentLoaded", async () => {
    const response = await fetch("/api/data");
    const data = await response.json();

  
    const attributes = data.attributes;
    const matchups = data.matchups;

    let select = document.getElementById('fighterSelect');
    let image = document.getElementById('fighterImage');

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
                document.getElementById(tier.id + "Heading").style.display = "";
            } else {
                document.getElementById(tier.id + "Heading").style.display = "none";
            }
        };
        

    });

    select.dispatchEvent(new Event('change'));
});