// Busqueda y filtros del catalogo de mascotas.
document.addEventListener("DOMContentLoaded", () => {
    const form = document.querySelector("#pet-search-form");
    const searchInput = document.querySelector("#pet-search");
    const cards = document.querySelectorAll(".pet-card");
    const speciesButtons = document.querySelectorAll("[data-species]");
    const results = document.querySelector("#pet-results");

    if (!form || !searchInput || cards.length === 0 || !results) {
        return;
    }

    let selectedSpecies = "";

    const filterPets = () => {
        const search = searchInput.value.trim().toLowerCase();
        let visibleCount = 0;

        cards.forEach((card) => {
            const cardText = card.textContent.toLowerCase();
            const species = card.querySelector(".pet-card__top .text--muted");
            const matchesSearch = cardText.includes(search);
            const matchesSpecies = !selectedSpecies ||
                species.textContent.trim() === selectedSpecies;
            const isVisible = matchesSearch && matchesSpecies;

            card.hidden = !isVisible;

            if (isVisible) {
                visibleCount += 1;
            }
        });

        results.textContent = visibleCount === 1
            ? "Se muestra 1 mascota."
            : `Se muestran ${visibleCount} mascotas.`;
    };

    form.addEventListener("submit", (event) => {
        event.preventDefault();
        filterPets();
    });

    searchInput.addEventListener("input", filterPets);

    speciesButtons.forEach((button) => {
        button.addEventListener("click", () => {
            selectedSpecies = button.dataset.species;

            speciesButtons.forEach((item) => {
                item.classList.toggle("chip--active", item === button);
            });

            filterPets();
        });
    });

    filterPets();
});
