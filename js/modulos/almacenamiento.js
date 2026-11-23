// ===== Elementos =====

const formularioPreferencias = document.querySelector("#preferences-form");
const mensajePreferencias = document.querySelector("#preferences-message");

// ===== Datos =====

const clavePreferencias = "amipet-preferencias-cuidado";

// ===== Funciones =====

function obtenerPreferencias() {
    try {
        const datos = localStorage.getItem(clavePreferencias);

        return datos ? JSON.parse(datos) : null;
    } catch (error) {
        return null;
    }
}

function cargarPreferencias() {
    const preferencias = obtenerPreferencias();

    if (!preferencias || !formularioPreferencias) {
        return;
    }

    formularioPreferencias.elements["especie"].value = preferencias.especie;
    formularioPreferencias.elements["edad"].value = preferencias.edad;
    formularioPreferencias.elements["tamano"].value = preferencias.tamano;
}

function guardarPreferencias(evento) {
    evento.preventDefault();

    const preferencias = {
        especie: formularioPreferencias.elements["especie"].value,
        edad: formularioPreferencias.elements["edad"].value.trim(),
        tamano: formularioPreferencias.elements["tamano"].value
    };

    try {
        localStorage.setItem(
            clavePreferencias,
            JSON.stringify(preferencias)
        );

        mensajePreferencias.textContent = "Preferencias guardadas.";
    } catch (error) {
        mensajePreferencias.textContent =
            "No se pudieron guardar las preferencias.";
    }
}

// ===== Eventos =====

if (formularioPreferencias) {
    cargarPreferencias();

    formularioPreferencias.addEventListener(
        "submit",
        guardarPreferencias
    );
}
