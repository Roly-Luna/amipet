(() => {
    "use strict";

    const data = window.AmiPetData;
    if (!data) return;

    const statusClasses = {
        review: "status--review",
        approved: "status--approved",
        rejected: "status--neutral"
    };

    function element(tag, className, text) {
        const node = document.createElement(tag);
        if (className) node.className = className;
        if (text !== undefined) node.textContent = text;
        return node;
    }

    function createApplicationCard(application) {
        const card = element("article", "list-item");
        const photo = element("div", "pet-photo pet-photo--" + application.foto);
        photo.setAttribute("role", "img");
        photo.setAttribute("aria-label", "Fotografía de " + application.nombre);

        const content = element("div", "list-item__main");
        const heading = element("header", "pet-card__top");
        const title = element("h3", "", application.nombre);
        const status = element(
            "span",
            "status " + (statusClasses[application.status] || "status--neutral"),
            data.statusLabels[application.status] || "En revisión"
        );
        heading.append(title, status);

        content.append(
            heading,
            element("p", "", application.especie + " · " + application.detalle),
            element("p", "", "Postulado el: " + data.formatDate(application.createdAt))
        );

        const detail = element("a", "button button--outline button--small", "Ver mascota");
        detail.href = "../adopcion/mascota-" + encodeURIComponent(application.petId) + ".html";
        detail.setAttribute("aria-label", "Ver perfil de " + application.nombre);

        card.append(photo, content, detail);
        card.dataset.status = application.status;
        return card;
    }

    function configureApplicationList() {
        const container = document.querySelector("#solicitudes");
        const filters = document.querySelectorAll("[data-status-filter]");
        const counter = document.querySelector("#applications-count");
        const empty = document.querySelector("#applications-empty");
        if (!container) return;

        const session = data.requireRole("adoptante");
        if (!session) return;

        const applications = data.getApplicationsForApplicant(session.email);

        function render(selectedStatus) {
            const visible = applications.filter(application =>
                selectedStatus === "all" || application.status === selectedStatus
            );

            container.replaceChildren(...visible.map(createApplicationCard));
            filters.forEach(filter => {
                const active = filter.dataset.statusFilter === selectedStatus;
                filter.classList.toggle("chip--active", active);
                filter.setAttribute("aria-pressed", String(active));
            });

            if (counter) {
                counter.textContent = "Se muestran " + visible.length + " de " + applications.length + " postulaciones.";
            }
            if (empty) {
                empty.hidden = visible.length > 0;
                if (!applications.length) {
                    empty.textContent = "Todavía no has enviado postulaciones. Explora las mascotas disponibles para comenzar.";
                } else {
                    empty.textContent = "No tienes postulaciones en este estado.";
                }
            }
        }

        filters.forEach(filter => {
            filter.addEventListener("click", () => render(filter.dataset.statusFilter));
        });

        render("all");
    }

    function configureApplicationForm() {
        const form = document.querySelector("#application-form");
        if (!form) return;

        const session = data.requireRole("adoptante");
        if (!session) return;

        const pets = {
            luna: { nombre: "Luna", especie: "Perro", detalle: "2 años · Mediano · Surco", foto: "luna" },
            milo: { nombre: "Milo", especie: "Gato", detalle: "5 años · Pequeño · Miraflores", foto: "milo" },
            hachi: { nombre: "Hachi", especie: "Perro", detalle: "1 año · Pequeño · San Miguel", foto: "hachi" },
            coco: { nombre: "Coco", especie: "Gato", detalle: "3 años · Mediano · Pueblo Libre", foto: "coco" },
            bruno: { nombre: "Bruno", especie: "Perro", detalle: "4 años · Grande · Surquillo", foto: "bruno" },
            lola: { nombre: "Lola", especie: "Perro", detalle: "2 años · Mediano · San Borja", foto: "lola" }
        };

        const petId = new URLSearchParams(window.location.search).get("pet") || "luna";
        const pet = pets[petId] || pets.luna;
        const title = document.querySelector(".list-item__main h3");
        const details = document.querySelector(".list-item__main p");
        const photo = document.querySelector(".list-item .pet-photo");
        const motivation = document.querySelector("#motivation");
        const motivationLabel = document.querySelector('label[for="motivation"]');
        const intro = document.querySelector(".page-intro p");

        if (title) title.textContent = pet.nombre;
        if (details) details.textContent = pet.especie + " · " + pet.detalle;
        if (photo) {
            photo.className = "pet-photo pet-photo--" + pet.foto;
            photo.setAttribute("aria-label", "Fotografía de " + pet.nombre);
        }
        if (motivationLabel) {
            motivationLabel.textContent = "¿Por qué te gustaría adoptar a " + pet.nombre + "?";
        }
        if (intro) {
            intro.textContent = "Completa los datos para postularte a adoptar a " + pet.nombre + ".";
        }

        form.addEventListener("submit", event => {
            event.preventDefault();
            if (!form.reportValidity()) return;

            const answers = {
                experiencia: document.querySelector("#experience")?.value || "",
                otrosAnimales: document.querySelector("#other-pets")?.value || "",
                vivienda: document.querySelector("#housing")?.value || "",
                patio: document.querySelector("#yard")?.value || "",
                horasSola: document.querySelector("#alone-hours")?.value || "",
                motivacion: motivation?.value.trim() || ""
            };

            try {
                data.createApplication({ petId, answers, source: "form" });
                window.location.href = "confirmacion.html?pet=" + encodeURIComponent(petId);
            } catch (error) {
                const message = element("p", "alert alert--error", error.message);
                form.querySelector(".alert--error")?.remove();
                form.prepend(message);
            }
        });
    }

    function configureConfirmation() {
        const name = document.querySelector("#confirmation-pet-name");
        if (!name) return;

        const petId = new URLSearchParams(window.location.search).get("pet") || "luna";
        const pet = data.getPetById(petId);
        name.textContent = pet ? pet.nombre : "tu mascota";
    }

    configureApplicationList();
    configureApplicationForm();
    configureConfirmation();
})();
