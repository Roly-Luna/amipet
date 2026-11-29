(() => {
    "use strict";

    const data = window.AmiPetData;
    if (!data) return;

    const session = data.getSession();
    if (!session || session.role !== "adoptante") return;

    const labels = {
        review: "En revisión",
        approved: "Aprobada",
        rejected: "Rechazada"
    };

    function element(tag, className, text) {
        const node = document.createElement(tag);
        if (className) node.className = className;
        if (text !== undefined) node.textContent = text;
        return node;
    }

    function renderDashboard() {
        const container = document.querySelector("#adoptante-recent-applications");
        if (!container) return;

        const applications = data.getApplicationsForApplicant(session.email);
        const active = applications.filter(item => item.status === "review").length;
        const completed = applications.filter(item => item.status === "approved").length;
        const numbers = document.querySelectorAll(".stat-card__number");

        if (numbers[0]) numbers[0].textContent = String(active);
        if (numbers[1]) numbers[1].textContent = String(completed);
        if (numbers[2]) numbers[2].textContent = "0";

        container.replaceChildren();
        if (!applications.length) {
            container.append(
                element("p", "text text--muted", "Todavía no tienes postulaciones. Explora las mascotas disponibles para comenzar.")
            );
            return;
        }

        applications.slice(0, 5).forEach(application => {
            const item = element("article", "list-item");
            const photo = element("div", "pet-photo pet-photo--" + application.foto);
            photo.setAttribute("role", "img");
            photo.setAttribute("aria-label", "Fotografía de " + application.nombre);

            const content = element("div", "list-item__main");
            content.append(
                element("h3", "", application.nombre),
                element("p", "", "Última actualización: " + data.formatDate(application.updatedAt)),
                element("p", "", labels[application.status] || "En revisión")
            );

            const link = element("a", "button button--outline button--small", "Ver proceso");
            link.href = "mis-postulaciones.html";
            item.append(photo, content, link);
            container.append(item);
        });
    }

    renderDashboard();
})();
