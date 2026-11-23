// Explorador de razas en el centro de ayuda.
document.addEventListener("DOMContentLoaded", () => {
    const form = document.querySelector("#breed-form");
    const select = document.querySelector("#breed-select");
    const submit = document.querySelector("#breed-submit");
    const reload = document.querySelector("#breed-reload");
    const status = document.querySelector("#breed-status");
    const image = document.querySelector("#breed-image");
    const preview = document.querySelector("#breed-preview");

    if (!form || !select || !submit || !reload || !status || !image || !preview) {
        return;
    }

    const setStatus = (message) => {
        status.textContent = message;
    };

    const loadBreeds = async () => {
        select.disabled = true;
        submit.disabled = true;
        reload.disabled = true;
        select.replaceChildren(new Option("Cargando razas...", ""));
        preview.hidden = true;
        setStatus("Consultando las razas disponibles...");

        try {
            const breeds = await window.AmiPetAPI.getDogBreeds();

            if (breeds.length === 0) {
                throw new Error("No hay razas disponibles.");
            }

            select.replaceChildren(new Option("Selecciona una raza", ""));

            breeds.forEach((breed) => {
                select.add(new Option(breed.label, breed.path));
            });

            select.disabled = false;
            submit.disabled = false;
            setStatus(`Se cargaron ${breeds.length} opciones de razas.`);
        } catch (error) {
            select.replaceChildren(new Option("No se pudieron cargar las razas", ""));
            setStatus(error.message);
        } finally {
            reload.disabled = false;
        }
    };

    form.addEventListener("submit", async (event) => {
        event.preventDefault();

        if (!select.value) {
            setStatus("Selecciona una raza para ver una imagen.");
            return;
        }

        const breedName = select.options[select.selectedIndex].textContent;
        submit.disabled = true;
        select.disabled = true;
        preview.hidden = true;
        setStatus("Buscando una imagen de referencia...");

        try {
            const imageUrl = await window.AmiPetAPI.getDogBreedImage(select.value);
            image.src = imageUrl;
            image.alt = `Fotografia de referencia de ${breedName}`;
            preview.hidden = false;
            setStatus(`Imagen de referencia de ${breedName}.`);
        } catch (error) {
            setStatus(error.message);
        } finally {
            submit.disabled = false;
            select.disabled = false;
        }
    });

    reload.addEventListener("click", loadBreeds);
    loadBreeds();
});
