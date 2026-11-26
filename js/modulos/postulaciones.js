(() => {
    "use strict";

    const STORAGE_KEY = "amipet-postulaciones-demo-v1";

    const mascotasDemo = [
        { id: "luna", nombre: "Luna", especie: "Perro", detalle: "2 años · Mediano · Surco", estado: "review", fecha: "15 de febrero de 2026", foto: "luna" },
        { id: "milo", nombre: "Milo", especie: "Gato", detalle: "5 años · Pequeño · Miraflores", estado: "approved", fecha: "10 de enero de 2026", foto: "milo" },
        { id: "hachi", nombre: "Hachi", especie: "Perro", detalle: "1 año · Pequeño · San Miguel", estado: "rejected", fecha: "24 de diciembre de 2025", foto: "hachi" },
        { id: "coco", nombre: "Coco", especie: "Gato", detalle: "3 años · Mediano · Pueblo Libre", estado: "approved", fecha: "12 de diciembre de 2025", foto: "coco" },
        { id: "bruno", nombre: "Bruno", especie: "Perro", detalle: "4 años · Grande · Surquillo", estado: "review", fecha: "5 de diciembre de 2025", foto: "bruno" }
    ];

    const etiquetasEstado = {
        review: "En revisión",
        approved: "Aprobada",
        rejected: "Rechazada"
    };

    function leerPostulaciones() {
        try {
            const guardadas = localStorage.getItem(STORAGE_KEY);

            if (guardadas === null) {
                localStorage.setItem(STORAGE_KEY, JSON.stringify(mascotasDemo));
                return [...mascotasDemo];
            }

            const postulaciones = JSON.parse(guardadas);
            return Array.isArray(postulaciones) ? postulaciones : [...mascotasDemo];
        } catch (error) {
            return [...mascotasDemo];
        }
    }

    function guardarPostulaciones(postulaciones) {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(postulaciones));
            return true;
        } catch (error) {
            return false;
        }
    }

    function crearElemento(etiqueta, clase, texto) {
        const elemento = document.createElement(etiqueta);
        if (clase) elemento.className = clase;
        if (texto) elemento.textContent = texto;
        return elemento;
    }

    function crearTarjeta(postulacion) {
        const tarjeta = crearElemento("article", "list-item");
        const foto = crearElemento("div", "pet-photo pet-photo--" + postulacion.foto);
        foto.setAttribute("role", "img");
        foto.setAttribute("aria-label", "Fotografía de " + postulacion.nombre);

        const contenido = crearElemento("div", "list-item__main");
        const encabezado = crearElemento("header", "pet-card__top");
        encabezado.append(
            crearElemento("h3", "", postulacion.nombre),
            crearElemento("span", "status status--" + postulacion.estado, etiquetasEstado[postulacion.estado] || "En revisión")
        );

        contenido.append(
            encabezado,
            crearElemento("p", "", postulacion.especie + " · " + postulacion.detalle),
            crearElemento("p", "", "Postulado el: " + postulacion.fecha)
        );

        const detalle = crearElemento("a", "button button--outline button--small", "Ver detalle");
        detalle.href = "../adopcion/catalogo.html";

        tarjeta.append(foto, contenido, detalle);
        tarjeta.dataset.status = postulacion.estado;
        return tarjeta;
    }

    function configurarListado() {
        const contenedor = document.querySelector("#solicitudes");
        const filtros = document.querySelectorAll("[data-status-filter]");
        const contador = document.querySelector("#applications-count");
        const mensajeVacio = document.querySelector("#applications-empty");

        if (!contenedor || filtros.length === 0) return;

        const postulaciones = leerPostulaciones();

        function renderizar(estadoSeleccionado) {
            const visibles = postulaciones.filter(postulacion =>
                estadoSeleccionado === "all" || postulacion.estado === estadoSeleccionado
            );

            contenedor.replaceChildren(...visibles.map(crearTarjeta));

            filtros.forEach(filtro => {
                const activo = filtro.dataset.statusFilter === estadoSeleccionado;
                filtro.classList.toggle("chip--active", activo);
                filtro.setAttribute("aria-pressed", String(activo));
            });

            if (contador) {
                contador.textContent = "Se muestran " + visibles.length + " de " + postulaciones.length + " postulaciones.";
            }

            if (mensajeVacio) {
                mensajeVacio.hidden = visibles.length > 0;
            }
        }

        filtros.forEach(filtro => {
            filtro.addEventListener("click", () => renderizar(filtro.dataset.statusFilter));
        });

        renderizar("all");
    }

    function configurarFormulario() {
        const formulario = document.querySelector("#application-form");
        if (!formulario) return;

        const parametros = new URLSearchParams(window.location.search);
        if (parametros.get("pet") !== "lola") return;

        const nombreMascota = document.querySelector(".list-item__main h3");
        const detalleMascota = document.querySelector(".list-item__main p");
        const fotoMascota = document.querySelector(".list-item .pet-photo");
        const motivacion = document.querySelector('label[for="motivation"]');
        const textoMotivacion = document.querySelector("#motivation");
        const introduccion = document.querySelector(".page-intro p");
        const recomendaciones = document.querySelectorAll(".check-list li span:last-child");

        if (nombreMascota) nombreMascota.textContent = "Lola";
        if (detalleMascota) detalleMascota.textContent = "Perro · 2 años · Mediano · San Borja";
        if (fotoMascota) {
            fotoMascota.className = "pet-photo pet-photo--lola";
            fotoMascota.setAttribute("aria-label", "Fotografía de Lola");
        }
        if (motivacion) motivacion.textContent = "¿Por qué te gustaría adoptar a Lola?";
        if (textoMotivacion) textoMotivacion.placeholder = "Cuéntanos tu motivación, espacio y estilo de vida...";
        if (introduccion) introduccion.textContent = "Completa los datos para postularte a adoptar a Lola.";
        if (recomendaciones.length === 3) {
            recomendaciones[2].textContent = "Prepara un espacio seguro para Lola.";
        }

        formulario.addEventListener("submit", evento => {
            evento.preventDefault();

            const postulaciones = leerPostulaciones();
            const existente = postulaciones.find(postulacion => postulacion.id === "lola");

            if (!existente) {
                postulaciones.push({
                    id: "lola",
                    nombre: "Lola",
                    especie: "Perro",
                    detalle: "2 años · Mediano · San Borja",
                    estado: "review",
                    fecha: new Date().toLocaleDateString("es-PE", {
                        day: "numeric",
                        month: "long",
                        year: "numeric"
                    }),
                    foto: "lola",
                    respuestas: {
                        experiencia: document.querySelector("#experience").value,
                        otrosAnimales: document.querySelector("#other-pets").value,
                        vivienda: document.querySelector("#housing").value,
                        patio: document.querySelector("#yard").value,
                        horasSola: document.querySelector("#alone-hours").value,
                        motivacion: document.querySelector("#motivation").value.trim()
                    }
                });
            }

            if (!guardarPostulaciones(postulaciones)) {
                window.alert("No se pudo guardar la postulación. Revisa el almacenamiento de tu navegador.");
                return;
            }

            window.location.href = "confirmacion.html?pet=lola";
        });
    }

    function configurarConfirmacion() {
        const nombre = document.querySelector("#confirmation-pet-name");
        if (!nombre) return;

        const mascota = new URLSearchParams(window.location.search).get("pet");
        if (mascota === "lola") {
            nombre.textContent = "Lola";
        }
    }

    configurarListado();
    configurarFormulario();
    configurarConfirmacion();
})();
