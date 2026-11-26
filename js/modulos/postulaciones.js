// ===== Elementos =====
const filtrosPostulaciones = document.querySelectorAll("[data-status-filter]");
const itemsPostulacion = document.querySelectorAll("#solicitudes .list-item");
const mensajeSinResultados = document.querySelector("#applications-empty");

// ===== Funciones =====
function obtenerEstadoPostulacion(item) {
    const etiqueta = item.querySelector(".status");

    if (!etiqueta) {
        return "";
    }

    if (etiqueta.classList.contains("status--review")) {
        return "review";
    }

    if (etiqueta.classList.contains("status--approved")) {
        return "approved";
    }

    if (etiqueta.classList.contains("status--rejected")) {
        return "rejected";
    }

    return "";
}

function filtrarPostulaciones(estadoSeleccionado) {
    let resultadosVisibles = 0;

    itemsPostulacion.forEach(item => {
        const coincide = estadoSeleccionado === "all" ||
            obtenerEstadoPostulacion(item) === estadoSeleccionado;

        item.style.display = coincide ? "" : "none";

        if (coincide) {
            resultadosVisibles += 1;
        }
    });

    filtrosPostulaciones.forEach(filtro => {
        const estaActivo = filtro.dataset.statusFilter === estadoSeleccionado;

        filtro.classList.toggle("chip--active", estaActivo);
        filtro.setAttribute("aria-pressed", String(estaActivo));
    });

    if (mensajeSinResultados) {
        mensajeSinResultados.hidden = resultadosVisibles > 0;
    }
}

// ===== Eventos =====
filtrosPostulaciones.forEach(filtro => {
    filtro.addEventListener("click", () => {
        filtrarPostulaciones(filtro.dataset.statusFilter);
    });
});

if (filtrosPostulaciones.length > 0) {
    filtrarPostulaciones("all");
}
