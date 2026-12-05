document.addEventListener("DOMContentLoaded", async () => {
    const response = await fetch("/api/data");
    const data = await response.json();

  
    const attributes = data.attributes;
    const matchups = data.matchups;

    let select = document.getElementById('fighterSelect');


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
});