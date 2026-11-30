(() => {
    "use strict";

    const KEYS = {
        users: "amipet-demo-users",
        session: "amipet-demo-session",
        pets: "amipet-demo-pets-v1",
        applications: "amipet-demo-applications-v2"
    };

    const PETS_CATALOG = [
        { id: "luna", nombre: "Luna", especie: "Perro", detalle: "2 años · Mediano · Surco", foto: "luna" },
        { id: "milo", nombre: "Milo", especie: "Gato", detalle: "5 años · Pequeño · Miraflores", foto: "milo" },
        { id: "hachi", nombre: "Hachi", especie: "Perro", detalle: "1 año · Pequeño · San Miguel", foto: "hachi" },
        { id: "coco", nombre: "Coco", especie: "Gato", detalle: "3 años · Mediano · Pueblo Libre", foto: "coco" },
        { id: "bruno", nombre: "Bruno", especie: "Perro", detalle: "4 años · Grande · Surquillo", foto: "bruno" },
        { id: "lola", nombre: "Lola", especie: "Perro", detalle: "2 años · Mediano · San Borja", foto: "lola" }
    ];

    const STATUS_LABELS = {
        review: "En revisión",
        approved: "Aprobada",
        rejected: "Rechazada"
    };

    function readArray(key) {
        try {
            const value = JSON.parse(localStorage.getItem(key) || "[]");
            return Array.isArray(value) ? value : [];
        } catch {
            return [];
        }
    }

    function readObject(key) {
        try {
            return JSON.parse(sessionStorage.getItem(key) || "null");
        } catch {
            return null;
        }
    }

    function getSession() {
        return readObject(KEYS.session);
    }

    function getUsers() {
        return readArray(KEYS.users);
    }

    function saveArray(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
            return true;
        } catch {
            return false;
        }
    }

    function requireRole(role) {
        const session = getSession();

        if (session && session.role === role) {
            return session;
        }

        if (session && session.role) {
            window.location.replace(
                session.role === "rescatista"
                    ? "../rescatista/dashboard.html"
                    : "../adoptante/panel-adoptante.html"
            );
            return null;
        }

        window.location.replace("../auth/login.html");
        return null;
    }

    function seedPetsForRescuer(email) {
        const pets = readArray(KEYS.pets);
        const assigned = pets.length
            ? pets.map(pet => pet.rescuerEmail ? pet : { ...pet, rescuerEmail: email })
            : PETS_CATALOG.map(pet => ({ ...pet, rescuerEmail: email, status: "available" }));

        if (!saveArray(KEYS.pets, assigned)) {
            throw new Error("No se pudieron preparar las mascotas de demostración.");
        }

        return assigned;
    }

    function ensurePetsAssigned() {
        const users = getUsers();
        const rescuers = users.filter(user => user.role === "rescatista");
        const pets = readArray(KEYS.pets);
        const defaultRescuer = rescuers[0];

        if (!defaultRescuer) {
            return pets;
        }

        const source = pets.length ? pets : PETS_CATALOG;
        let changed = false;
        const assigned = source.map(pet => {
            const currentRescuer = rescuers.find(
                user => user.email === pet.rescuerEmail
            );

            if (currentRescuer) {
                return pet;
            }

            changed = true;
            return {
                ...pet,
                rescuerEmail: defaultRescuer.email,
                status: pet.status || "available"
            };
        });

        if (changed || !pets.length) {
            if (!saveArray(KEYS.pets, assigned)) {
                throw new Error("No se pudieron preparar las mascotas para la cuenta rescatista.");
            }
        }

        return assigned;
    }

    function getPetsForRescuer(email) {
        return ensurePetsAssigned().filter(pet => pet.rescuerEmail === email);
    }

    function getPetById(petId) {
        const stored = ensurePetsAssigned().find(pet => pet.id === petId);
        const catalogPet = PETS_CATALOG.find(pet => pet.id === petId);
        return catalogPet ? { ...catalogPet, ...(stored || {}) } : null;
    }

    function readApplications() {
        return readArray(KEYS.applications).filter(application =>
            application &&
            application.id &&
            application.petId &&
            application.applicantEmail &&
            application.rescuerEmail
        );
    }

    function calculateScore(answers) {
        if (!answers || typeof answers !== "object" || answers.conversation) {
            return { total: null, breakdown: [] };
        }

        const breakdown = [];
        const experience = String(answers.experiencia || "");
        const housing = String(answers.vivienda || "");
        const yard = String(answers.patio || "");
        const otherPets = String(answers.otrosAnimales || "");
        const aloneHours = Number(answers.horasSola);
        const motivation = String(answers.motivacion || "").trim();

        const experiencePoints = experience.includes("Convivo")
            ? 20
            : experience.includes("He tenido") ? 15 : experience ? 10 : 0;
        const housingPoints = housing === "Casa" ? 15 : housing === "Departamento" ? 12 : 0;
        const yardPoints = yard === "Sí" ? 10 : yard === "No" ? 7 : 0;
        const otherPetsPoints = otherPets === "No tengo" ? 15 : otherPets ? 10 : 0;
        const alonePoints = Number.isFinite(aloneHours)
            ? aloneHours <= 4 ? 20 : aloneHours <= 8 ? 12 : 5
            : 0;
        const motivationPoints = motivation.length >= 120
            ? 20
            : motivation.length >= 60 ? 15 : motivation.length >= 30 ? 10 : motivation ? 5 : 0;

        breakdown.push(
            { label: "Experiencia con mascotas", points: experiencePoints, maximum: 20 },
            { label: "Tipo de vivienda", points: housingPoints, maximum: 15 },
            { label: "Patio o jardín", points: yardPoints, maximum: 10 },
            { label: "Otros animales en casa", points: otherPetsPoints, maximum: 15 },
            { label: "Tiempo que estaría sola", points: alonePoints, maximum: 20 },
            { label: "Motivación y plan de cuidado", points: motivationPoints, maximum: 20 }
        );

        return {
            total: breakdown.reduce((total, item) => total + item.points, 0),
            breakdown
        };
    }

    function createApplication({ petId, answers, source = "form", transcript = [] }) {
        const session = getSession();

        if (!session || session.role !== "adoptante") {
            throw new Error("Inicia sesión con una cuenta de adoptante para postular.");
        }

        const pet = getPetById(petId);
        if (!pet) {
            throw new Error("No se encontró la mascota seleccionada.");
        }

        const rescuer = pet.rescuerEmail
            ? getUsers().find(user => user.email === pet.rescuerEmail && user.role === "rescatista")
            : getUsers().find(user => user.role === "rescatista");

        if (!rescuer) {
            throw new Error("Esta mascota todavía no tiene un perfil rescatista asignado.");
        }

        const applications = readApplications();
        const existingIndex = applications.findIndex(application =>
            application.petId === petId &&
            application.applicantEmail === session.email
        );
        const score = calculateScore(answers);
        const previous = existingIndex >= 0 ? applications[existingIndex] : null;
        const now = new Date().toISOString();

        const application = {
            id: previous ? previous.id : createId(),
            petId: pet.id,
            nombre: pet.nombre,
            especie: pet.especie,
            detalle: pet.detalle,
            foto: pet.foto,
            rescuerEmail: rescuer.email,
            applicantEmail: session.email,
            applicantName: session.name,
            answers: answers || null,
            transcript: Array.isArray(transcript) ? transcript : [],
            source,
            score: score.total,
            scoreBreakdown: score.breakdown,
            status: "review",
            createdAt: now,
            updatedAt: now,
            decisionNote: ""
        };

        if (existingIndex >= 0) {
            applications[existingIndex] = application;
        } else {
            applications.push(application);
        }

        if (!saveArray(KEYS.applications, applications)) {
            throw new Error("No se pudo guardar la postulación en este navegador.");
        }

        return application;
    }

    function createId() {
        if (window.crypto && typeof window.crypto.randomUUID === "function") {
            return window.crypto.randomUUID();
        }
        return "app-" + Date.now() + "-" + Math.random().toString(16).slice(2);
    }

    function getApplicationsForApplicant(email) {
        return readApplications()
            .filter(application => application.applicantEmail === email)
            .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }

    function getApplicationsForRescuer(email, petId = "") {
        return readApplications()
            .filter(application =>
                application.rescuerEmail === email &&
                (!petId || application.petId === petId)
            );
    }

    function getApplicationForRescuer(id, email) {
        return readApplications().find(application =>
            application.id === id && application.rescuerEmail === email
        ) || null;
    }

    function updateApplicationStatus(id, status, rescuerEmail) {
        if (!["approved", "rejected"].includes(status)) {
            throw new Error("El estado solicitado no es válido.");
        }

        const applications = readApplications();
        const target = applications.find(application =>
            application.id === id && application.rescuerEmail === rescuerEmail
        );

        if (!target) {
            throw new Error("No se encontró la postulación para esta cuenta rescatista.");
        }

        const now = new Date().toISOString();
        target.status = status;
        target.updatedAt = now;
        target.decidedAt = now;

        if (status === "approved") {
            applications.forEach(application => {
                if (
                    application.petId === target.petId &&
                    application.rescuerEmail === rescuerEmail &&
                    application.id !== target.id &&
                    application.status === "review"
                ) {
                    application.status = "rejected";
                    application.updatedAt = now;
                    application.decidedAt = now;
                    application.decisionNote = "La mascota fue asignada a otra postulación.";
                }
            });
        }

        if (!saveArray(KEYS.applications, applications)) {
            throw new Error("No se pudo actualizar el estado de la postulación.");
        }

        return target;
    }

    function formatDate(value) {
        const date = new Date(value);
        if (Number.isNaN(date.getTime())) return "Fecha no disponible";

        return date.toLocaleString("es-PE", {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        });
    }

    window.AmiPetData = {
        getSession,
        getUsers,
        requireRole,
        seedPetsForRescuer,
        ensurePetsAssigned,
        getPetsForRescuer,
        getPetById,
        createApplication,
        getApplicationsForApplicant,
        getApplicationsForRescuer,
        getApplicationForRescuer,
        updateApplicationStatus,
        formatDate,
        statusLabels: STATUS_LABELS
    };
})();
