(() => {
    "use strict";

    const data = window.AmiPetData;
    if (!data) return;

    const session = data.getSession();
    if (!session || session.role !== "rescatista") return;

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

    function sortApplications(applications) {
        return [...applications].sort((a, b) => {
            const scoreA = Number.isFinite(a.score) ? a.score : -1;
            const scoreB = Number.isFinite(b.score) ? b.score : -1;
            if (scoreA !== scoreB) return scoreB - scoreA;
            return new Date(b.createdAt) - new Date(a.createdAt);
        });
    }

    function renderStatus(status) {
        return element("span", "status " + (statusClasses[status] || "status--neutral"), data.statusLabels[status] || "En revisión");
    }

    function configureDashboard() {
        const page = document.querySelector("#rescuer-recent-applications");
        if (!page) return;

        const pets = data.getPetsForRescuer(session.email);
        const applications = data.getApplicationsForRescuer(session.email);
        const pending = applications.filter(item => item.status === "review").length;
        const adopted = applications.filter(item => item.status === "approved").length;
        const numbers = document.querySelectorAll(".stat-card__number");

        if (numbers[0]) numbers[0].textContent = String(pets.length);
        if (numbers[1]) numbers[1].textContent = String(pending);
        if (numbers[2]) numbers[2].textContent = String(adopted);

        page.replaceChildren();
        const recent = [...applications].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 5);

        if (!recent.length) {
            page.append(element("p", "text text--muted", "Todavía no has recibido postulaciones. Cuando una persona postule, aparecerá aquí."));
            return;
        }

        recent.forEach(application => {
            const item = element("article", "list-item");
            const photo = element("div", "pet-photo pet-photo--" + application.foto);
            photo.setAttribute("role", "img");
            photo.setAttribute("aria-label", "Fotografía de " + application.nombre);

            const content = element("div", "list-item__main");
            content.append(
                element("h3", "", application.applicantName + " · " + application.nombre),
                element("p", "", "Solicitud recibida el " + data.formatDate(application.createdAt)),
                renderStatus(application.status)
            );

            const link = element("a", "button button--outline button--small", "Revisar");
            link.href = "detalle-postulante.html?id=" + encodeURIComponent(application.id);
            item.append(photo, content, link);
            page.append(item);
        });
    }

    function configureRequests() {
        const body = document.querySelector("#rescuer-applications-list");
        const select = document.querySelector("#select-pet");
        const empty = document.querySelector("#rescuer-applications-empty");
        const count = document.querySelector("#rescuer-applications-count");
        const feedback = document.querySelector("#decision-feedback");
        if (!body || !select) return;

        if (feedback) {
            const result = new URLSearchParams(window.location.search).get("result");
            if (result === "approved") {
                feedback.textContent = "Postulación aprobada. Las demás solicitudes pendientes de esta mascota fueron rechazadas.";
                feedback.hidden = false;
            } else if (result === "rejected") {
                feedback.textContent = "Postulación rechazada. El estado quedó actualizado.";
                feedback.hidden = false;
                feedback.classList.remove("status--approved");
                feedback.classList.add("status--neutral");
            }
        }

        const pets = data.getPetsForRescuer(session.email);
        select.replaceChildren(
            element("option", "", "Todas mis mascotas")
        );
        select.options[0].value = "";

        pets.forEach(pet => {
            const option = element("option", "", pet.nombre + " (" + pet.especie + ")");
            option.value = pet.id;
            select.append(option);
        });

        const requestedPet = new URLSearchParams(window.location.search).get("pet") || "";
        if (pets.some(pet => pet.id === requestedPet)) {
            select.value = requestedPet;
        }

        function render() {
            const applications = sortApplications(
                data.getApplicationsForRescuer(session.email, select.value)
            );
            body.replaceChildren();

            applications.forEach(application => {
                const row = document.createElement("tr");
                const applicant = element("td", "", application.applicantName);
                const scoreCell = element("td");
                scoreCell.append(
                    element("strong", "", Number.isFinite(application.score)
                        ? application.score + "/100"
                        : "Revisión manual")
                );

                if (Number.isFinite(application.score)) {
                    const track = element("div", "progress-track");
                    const bar = element("span");
                    bar.style.width = application.score + "%";
                    track.append(bar);
                    scoreCell.append(track);
                }

                const date = element("td", "", data.formatDate(application.createdAt));
                const status = element("td");
                status.append(renderStatus(application.status));
                const actions = element("td");
                const link = element("a", "text-link", "Ver detalle");
                link.href = "detalle-postulante.html?id=" + encodeURIComponent(application.id);
                actions.append(link);
                row.append(applicant, scoreCell, date, status, actions);
                body.append(row);
            });

            if (empty) empty.hidden = applications.length > 0;
            if (count) {
                count.textContent = "Se muestran " + applications.length + " postulaciones para el filtro seleccionado.";
            }
        }

        select.addEventListener("change", render);
        render();
    }

    function configureApplicantDetail() {
        const container = document.querySelector("#applicant-detail");
        if (!container) return;

        const id = new URLSearchParams(window.location.search).get("id");
        const application = id ? data.getApplicationForRescuer(id, session.email) : null;

        if (!application) {
            container.replaceChildren(
                element("p", "text text--muted", "No se encontró esta postulación o no pertenece a tu cuenta.")
            );
            return;
        }

        const name = document.querySelector("#applicant-name");
        const meta = document.querySelector("#applicant-meta");
        const score = document.querySelector("#applicant-score");
        const status = document.querySelector("#applicant-status");
        const answers = document.querySelector("#applicant-answers");
        const breakdown = document.querySelector("#applicant-score-breakdown");
        const message = document.querySelector("#applicant-decision-message");

        if (name) name.textContent = application.applicantName;
        if (meta) {
            meta.textContent = "Postulación para " + application.nombre + " · " + data.formatDate(application.createdAt);
        }
        if (score) {
            score.textContent = Number.isFinite(application.score)
                ? application.score + "/100 · Puntaje orientativo"
                : "Sin puntaje automático · Revisión manual";
        }
        if (status) {
            status.replaceChildren(renderStatus(application.status));
        }

        if (answers) {
            answers.replaceChildren();
            const labels = {
                experiencia: "Experiencia previa",
                otrosAnimales: "Otros animales en casa",
                vivienda: "Tipo de vivienda",
                patio: "Patio o jardín",
                horasSola: "Horas que estaría sola",
                motivacion: "Motivación"
            };

            if (application.answers && !application.answers.conversation) {
                Object.entries(labels).forEach(([key, label]) => {
                    const row = element("div", "info-row");
                    row.append(
                        element("span", "", label),
                        element("strong", "", application.answers[key] || "No indicado")
                    );
                    answers.append(row);
                });
            } else {
                const transcript = application.transcript || [];
                const messages = transcript.filter(item => item.role === "user");
                if (messages.length) {
                    messages.forEach((item, index) => {
                        const row = element("div", "info-row");
                        row.append(
                            element("span", "", "Respuesta " + (index + 1)),
                            element("strong", "", item.content)
                        );
                        answers.append(row);
                    });
                } else {
                    answers.append(element("p", "text text--muted", "El postulante no registró respuestas estructuradas."));
                }
            }
        }

        if (breakdown) {
            breakdown.replaceChildren();
            (application.scoreBreakdown || []).forEach(item => {
                const row = element("div", "info-row");
                row.append(
                    element("span", "", item.label),
                    element("strong", "", item.points + "/" + item.maximum)
                );
                breakdown.append(row);
            });
        }

        const approve = document.querySelector("#approve-application");
        const reject = document.querySelector("#reject-application");
        const actionsDisabled = application.status !== "review";

        if (approve) {
            approve.disabled = actionsDisabled;
            approve.addEventListener("click", () => {
                const accepted = window.confirm(
                    "¿Confirmas que deseas elegir a " + application.applicantName +
                    " para adoptar a " + application.nombre +
                    "? Las otras postulaciones pendientes de esta mascota pasarán a Rechazada."
                );
                if (!accepted) return;

                try {
                    data.updateApplicationStatus(application.id, "approved", session.email);
                    window.location.href = "solicitudes.html?pet=" + encodeURIComponent(application.petId) + "&result=approved";
                } catch (error) {
                    if (message) message.textContent = error.message;
                }
            });
        }

        if (reject) {
            reject.disabled = actionsDisabled;
            reject.addEventListener("click", () => {
                const accepted = window.confirm("¿Deseas rechazar esta postulación?");
                if (!accepted) return;

                try {
                    data.updateApplicationStatus(application.id, "rejected", session.email);
                    window.location.href = "solicitudes.html?pet=" + encodeURIComponent(application.petId) + "&result=rejected";
                } catch (error) {
                    if (message) message.textContent = error.message;
                }
            });
        }

        if (message && application.decisionNote) {
            message.textContent = application.decisionNote;
        } else if (message && actionsDisabled) {
            message.textContent = "Esta postulación ya tiene una decisión registrada.";
        }
    }

    configureDashboard();
    configureRequests();
    configureApplicantDetail();
})();
