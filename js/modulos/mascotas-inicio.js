// Filtros de mascotas destacadas en la pagina de inicio.
document.addEventListener("DOMContentLoaded", () => {
    const section = document.querySelector("#pets");
    if (!section) return;

    const cards = Array.from(section.querySelectorAll(".pet-card"));
    const speciesButtons = section.querySelectorAll("[data-home-species]");
    const ageSelect = section.querySelector("#home-pet-age");
    const sizeSelect = section.querySelector("#home-pet-size");
    const districtSelect = section.querySelector("#home-pet-district");
    const results = section.querySelector("#home-pet-results");

    let selectedSpecies = "all";

    function filterPets() {
        let visibleCount = 0;

        cards.forEach(card => {
            const matchesSpecies = selectedSpecies === "all" ||
                card.dataset.species === selectedSpecies;
            const matchesAge = !ageSelect.value ||
                card.dataset.age === ageSelect.value;
            const matchesSize = !sizeSelect.value ||
                card.dataset.size === sizeSelect.value;
            const matchesDistrict = !districtSelect.value ||
                card.dataset.district === districtSelect.value;
            const visible = matchesSpecies && matchesAge &&
                matchesSize && matchesDistrict;

            card.hidden = !visible;
            if (visible) visibleCount += 1;
        });

        speciesButtons.forEach(button => {
            const active = button.dataset.homeSpecies === selectedSpecies;
            button.classList.toggle("chip--active", active);
            button.setAttribute("aria-pressed", String(active));
        });

        if (results) {
            results.textContent = visibleCount === 1
                ? "Se muestra 1 mascota."
                : `Se muestran ${visibleCount} mascotas.`;
        }
    }

    speciesButtons.forEach(button => {
        button.addEventListener("click", () => {
            selectedSpecies = button.dataset.homeSpecies;
            filterPets();
        });
    });

    [ageSelect, sizeSelect, districtSelect].forEach(control => {
        control.addEventListener("change", filterPets);
    });

    filterPets();
});
