// Servicio REST para consultar razas e imagenes de perros.
const DOG_API_BASE = "https://dog.ceo/api";

async function dogApiRequest(path) {
    let response;

    try {
        response = await fetch(`${DOG_API_BASE}${path}`, {
            headers: { Accept: "application/json" }
        });
    } catch (error) {
        throw new Error("No se pudo conectar con el servicio de razas.");
    }

    if (!response.ok) {
        throw new Error(`El servicio respondio con el codigo ${response.status}.`);
    }

    let data;

    try {
        data = await response.json();
    } catch (error) {
        throw new Error("La respuesta del servicio no es valida.");
    }

    if (data.status !== "success") {
        throw new Error("El servicio no pudo completar la consulta.");
    }

    return data.message;
}

async function getDogBreeds() {
    const breeds = await dogApiRequest("/breeds/list/all");

    if (!breeds || typeof breeds !== "object" || Array.isArray(breeds)) {
        throw new Error("La lista de razas no tiene el formato esperado.");
    }

    return Object.entries(breeds)
        .flatMap(([breed, subBreeds]) => {
            if (!Array.isArray(subBreeds)) {
                return [];
            }

            return subBreeds.length === 0
                ? [{ label: breed, path: breed }]
                : subBreeds.map((subBreed) => ({
                    label: `${subBreed} ${breed}`,
                    path: `${breed}/${subBreed}`
                }));
        })
        .sort((a, b) => a.label.localeCompare(b.label));
}

async function getDogBreedImage(breedPath) {
    if (!/^[a-z]+(?:\/[a-z]+)?$/.test(breedPath)) {
        throw new Error("La raza seleccionada no es valida.");
    }

    const imageUrl = await dogApiRequest(`/breed/${breedPath}/images/random`);

    if (typeof imageUrl !== "string" || !imageUrl.startsWith("https://images.dog.ceo/")) {
        throw new Error("El servicio devolvio una imagen no valida.");
    }

    return imageUrl;
}

window.AmiPetAPI = { getDogBreeds, getDogBreedImage };
