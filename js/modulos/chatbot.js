// Interaccion de texto y voz y registro de postulaciones con el agente AmiPet.
document.addEventListener("DOMContentLoaded", () => {
    const form = document.querySelector("#agent-form");
    const input = document.querySelector("#agent-answer");
    const sendButton = document.querySelector("#agent-send");
    const micButton = document.querySelector("#agent-mic");
    const messagesContainer = document.querySelector("#agent-messages");
    const status = document.querySelector("#agent-status");
    const confirmButton = document.querySelector("#agent-confirm");
    const applicationsLink = document.querySelector("#agent-applications-link");

    if (!form || !input || !sendButton || !micButton || !messagesContainer || !status || !confirmButton) {
        return;
    }

    const STORAGE_KEY = "amipet-postulaciones-demo-v1";
    const conversation = [];
    const pets = {
        luna: {
            nombre: "Luna",
            especie: "Perro",
            detalle: "2 años · Mediano · Surco",
            foto: "luna"
        },
        milo: {
            nombre: "Milo",
            especie: "Gato",
            detalle: "5 años · Pequeño · Miraflores",
            foto: "milo"
        },
        hachi: {
            nombre: "Hachi",
            especie: "Perro",
            detalle: "1 año · Pequeño · San Miguel",
            foto: "hachi"
        },
        coco: {
            nombre: "Coco",
            especie: "Gato",
            detalle: "3 años · Mediano · Pueblo Libre",
            foto: "coco"
        },
        bruno: {
            nombre: "Bruno",
            especie: "Perro",
            detalle: "4 años · Grande · Surquillo",
            foto: "bruno"
        },
        lola: {
            nombre: "Lola",
            especie: "Perro",
            detalle: "2 años · Mediano · San Borja",
            foto: "lola"
        }
    };
    const petId = new URLSearchParams(window.location.search).get("pet") || "luna";
    const selectedPet = pets[petId] || pets.luna;
    const pet = selectedPet.nombre;
    const petHeading = document.querySelector("#agent-pet");
    const petDetails = document.querySelector("#agent-pet-details");
    const petPhoto = document.querySelector("#agent-pet-photo");

    if (petHeading) petHeading.textContent = pet;
    if (petDetails) petDetails.textContent = selectedPet.especie + " · " + selectedPet.detalle;
    if (petPhoto) {
        petPhoto.className = "pet-photo pet-photo--" + selectedPet.foto;
        petPhoto.setAttribute("aria-label", "Fotografía de " + pet);
    }
    const agentFormLink = document.querySelector("#agent-form-link");
    if (agentFormLink) agentFormLink.href = "postular-formulario.html?pet=" + petId;

    const maximumMessageLength = 2000;
    const completionMarker = "[[POSTULACION_LISTA]]";
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    let recognition = null;
    let isListening = false;
    let readyToSubmit = false;
    let submitted = false;

    const renderMessageContent = (element, content) => {
        element.innerHTML = "";
        const boldPattern = /\*\*\s*(.+?)\s*\*\*/gs;
        let lastIndex = 0;
        let match;

        while ((match = boldPattern.exec(content)) !== null) {
            element.append(document.createTextNode(content.slice(lastIndex, match.index)));
            const bold = document.createElement("strong");
            bold.textContent = match[1].trim();
            element.append(bold);
            lastIndex = boldPattern.lastIndex;
        }

        const remaining = content.slice(lastIndex).replace(/\*\*/g, "");
        element.append(document.createTextNode(remaining));
    };

    const getSpeechText = (content) => content
        .replace(/\*\*(.*?)\*\*/gs, "$1")
        .replace(/\*/g, "")
        .trim();

    const addMessage = (role, content) => {
        const message = document.createElement("div");
        const bubble = document.createElement("div");
        const label = document.createElement("span");

        message.className = role === "user"
            ? "chat-message chat-message--user"
            : "chat-message";
        label.className = "chat-message__time";
        label.textContent = role === "user" ? "Tu" : "Agente AmiPet";
        bubble.className = "chat-message__bubble";
        renderMessageContent(bubble, content);
        if (role==="assitant" && content==="Escribiendo..."){
            bubble.style.fontWeight="bold";
        }
        message.append(label, bubble);
        messagesContainer.append(message);
        messagesContainer.scrollTop = messagesContainer.scrollHeight;

        return { message, bubble };
    };

    const typeMessage = (bubble, fullContent, speed = 20) => {
        return new Promise((resolve) => {
            const characters = Array.from(fullContent);
            let index = 0;
            const charactersPerTick = 2;

            bubble.textContent = "";

            if (characters.length === 0) {
                resolve();
                return;
            }

            const interval = setInterval(() => {
                index = Math.min(index + charactersPerTick, characters.length);
                bubble.textContent = characters.slice(0, index).join("");
                messagesContainer.scrollTop = messagesContainer.scrollHeight;

                if (index >= characters.length) {
                    clearInterval(interval);
                    renderMessageContent(bubble, fullContent);
                    resolve();
                }
            }, speed);
        });
    };

    const speakReply = (content) => {
        if (!("speechSynthesis" in window) || !("SpeechSynthesisUtterance" in window)) {
            status.textContent = "Tu navegador no permite reproducir respuestas por voz.";
            return;
        }

        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(content);
        utterance.lang = "es-PE";
        utterance.rate = 1;
        utterance.onstart = () => {
            status.textContent = "AmiPet esta respondiendo por voz...";
        };
        utterance.onend = () => {
            status.textContent = "Respuesta recibida.";
        };
        utterance.onerror = () => {
            status.textContent = "No se pudo reproducir la respuesta por voz.";
        };
        window.speechSynthesis.speak(utterance);
    };

    const sendMessage = async (content, speakResponse = false) => {
        conversation.push({ role: "user", content });

        sendButton.disabled = true;
        input.disabled = true;
        micButton.disabled = true;
        status.textContent = "AmiPet esta escribiendo...";

        const botMessageObj = addMessage("assistant", "Escribiendo...");
        botMessageObj.bubble.style.fontWeight="bold";

        try {
            const response = await fetch("/api/chat", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    messages: conversation.slice(-12),
                    pet
                })
            });

            const textoCrudo = await response.text();
            const data = textoCrudo ? JSON.parse(textoCrudo) : {};

            if (!response.ok) {
                throw new Error(data.error || "No se pudo enviar el mensaje. Verifica que el servidor este encendido.");
            }

            if (typeof data.reply !== "string" || !data.reply.trim()) {
                throw new Error("El asistente devolvio una respuesta vacia.");
            }

            const isReady = data.reply.includes(completionMarker);
            const cleanReply = data.reply.replace(completionMarker, "").trim();
            conversation.push({ role: "assistant", content: cleanReply });

            if (isReady) {
                readyToSubmit = true;
                confirmButton.hidden = false;
                status.textContent = "Revisa el resumen del agente y confirma si deseas registrar tu postulacion.";
            }

            if (speakResponse) {
                speakReply(getSpeechText(cleanReply));
            }

            await typeMessage(botMessageObj.bubble, cleanReply, 18);

            if (!speakResponse && !isReady) {
                status.textContent = "Respuesta recibida.";
            }
        } catch (error) {
            conversation.pop();
            botMessageObj.message.remove();
            status.textContent = error.message;
        } finally {
            sendButton.disabled = false;
            input.disabled = false;
            micButton.disabled = !recognition;
            input.focus();
        }
    };

    const submitMessage = (speakResponse = false) => {
        const content = input.value.trim();

        if (!content) {
            status.textContent = "Escribe o dicta un mensaje antes de enviarlo.";
            return;
        }

        if (content.length > maximumMessageLength) {
            status.textContent = "El mensaje no puede superar los 2000 caracteres.";
            return;
        }

        addMessage("user", content);
        input.value = "";
        sendMessage(content, speakResponse);
    };

    const defaultApplications = [
        {
            id: "luna",
            nombre: "Luna",
            especie: "Perro",
            detalle: "2 años · Mediano · Surco",
            estado: "review",
            fecha: "15 de febrero de 2026",
            foto: "luna"
        },
        {
            id: "milo",
            nombre: "Milo",
            especie: "Gato",
            detalle: "5 años · Pequeño · Miraflores",
            estado: "approved",
            fecha: "10 de enero de 2026",
            foto: "milo"
        },
        {
            id: "hachi",
            nombre: "Hachi",
            especie: "Perro",
            detalle: "1 año · Pequeño · San Miguel",
            estado: "rejected",
            fecha: "24 de diciembre de 2025",
            foto: "hachi"
        },
        {
            id: "coco",
            nombre: "Coco",
            especie: "Gato",
            detalle: "3 años · Mediano · Pueblo Libre",
            estado: "approved",
            fecha: "12 de diciembre de 2025",
            foto: "coco"
        },
        {
            id: "bruno",
            nombre: "Bruno",
            especie: "Perro",
            detalle: "4 años · Grande · Surquillo",
            estado: "review",
            fecha: "5 de diciembre de 2025",
            foto: "bruno"
        }
    ];

    const registerApplication = () => {
        if (!readyToSubmit || submitted) return;

        let applications;

        try {
            const saved = localStorage.getItem(STORAGE_KEY);
            applications = saved === null ? [...defaultApplications] : JSON.parse(saved);

            if (!Array.isArray(applications)) {
                throw new Error("El almacenamiento de postulaciones no tiene un formato valido.");
            }

            const existingIndex = applications.findIndex(application =>
                application.id === petId ||
                String(application.nombre || "").trim().toLowerCase() === pet.toLowerCase()
            );
            const application = {
                ...(existingIndex >= 0 ? applications[existingIndex] : {}),
                id: existingIndex >= 0 ? applications[existingIndex].id : petId,
                nombre: pet,
                especie: selectedPet.especie,
                detalle: selectedPet.detalle,
                estado: "review",
                fecha: new Date().toLocaleDateString("es-PE", {
                    day: "numeric",
                    month: "long",
                    year: "numeric"
                }),
                foto: selectedPet.foto,
                respuestas: conversation
                    .filter(message => message.role === "user")
                    .map(message => message.content)
            };

            if (existingIndex >= 0) {
                applications[existingIndex] = application;
            } else {
                applications.push(application);
            }

            const seenPets = new Set();
            applications = applications.filter(item => {
                const key = String(item.nombre || item.id).trim().toLowerCase();
                if (seenPets.has(key)) return false;
                seenPets.add(key);
                return true;
            });
            localStorage.setItem(STORAGE_KEY, JSON.stringify(applications));

            submitted = true;
            confirmButton.hidden = true;
            if (applicationsLink) applicationsLink.hidden = false;
            addMessage(
                "assistant",
                "Tu postulacion para " + pet + " ya fue registrada y aparece como **En revision**. El equipo rescatista podra revisar la informacion que compartiste."
            );
            status.textContent = "Postulacion registrada en este navegador. No se envio a una base de datos ni a un servidor.";
        } catch (error) {
            status.textContent = "No se pudo registrar tu postulacion. Revisa el almacenamiento de tu navegador e intenta nuevamente.";
        }
    };

    confirmButton.addEventListener("click", registerApplication);

    form.addEventListener("submit", (event) => {
        event.preventDefault();
        submitMessage();
    });

    if (SpeechRecognition) {
        recognition = new SpeechRecognition();
        recognition.lang = "es-PE";
        recognition.continuous = false;
        recognition.interimResults = false;
        recognition.maxAlternatives = 1;

        const updateVoiceControl = (listening) => {
            isListening = listening;
            micButton.classList.toggle("is-listening", listening);
            micButton.setAttribute("aria-pressed", String(listening));
            micButton.setAttribute(
                "aria-label",
                listening ? "Detener reconocimiento de voz" : "Activar el micrófono"
            );
            micButton.title = listening
                ? "Detener reconocimiento de voz"
                : "Activar el micrófono";

            const microphoneIcon = micButton.querySelector(".chat-compose__icon--mic");
            const stopIcon = micButton.querySelector(".chat-compose__icon--stop");

            if (microphoneIcon && stopIcon) {
                microphoneIcon.hidden = listening;
                stopIcon.hidden = !listening;
            }
        };

        recognition.onstart = () => {
            updateVoiceControl(true);
            status.textContent = "Te estoy escuchando...";
        };

        recognition.onresult = (event) => {
            const transcript = event.results[0][0].transcript.trim();

            if (!transcript) {
                status.textContent = "No se reconocio ningun mensaje. Intenta nuevamente.";
                return;
            }

            input.value = transcript;
            status.textContent = "Transcripcion lista. Enviando a AmiPet...";
            submitMessage(true);
        };

        recognition.onerror = (event) => {
            const messages = {
                "not-allowed": "Debes permitir el acceso al microfono en tu navegador.",
                "no-speech": "No se detecto voz. Intenta hablar nuevamente.",
                "audio-capture": "No se encontro un microfono disponible.",
                "network": "El reconocimiento de voz no esta disponible por un problema de red."
            };
            status.textContent = messages[event.error] || "No se pudo reconocer la voz. Intenta nuevamente.";
        };

        recognition.onend = () => {
            updateVoiceControl(false);
        };

        micButton.addEventListener("click", () => {
            if (isListening) {
                recognition.stop();
                return;
            }

            if (!window.isSecureContext) {
                status.textContent = "El microfono requiere una conexion segura HTTPS o localhost.";
                return;
            }

            if ("speechSynthesis" in window) {
                window.speechSynthesis.cancel();
            }

            try {
                recognition.start();
            } catch {
                status.textContent = "No se pudo iniciar el microfono. Intenta nuevamente.";
            }
        });
    } else {
        micButton.disabled = true;
        micButton.title = "El reconocimiento de voz no esta disponible en este navegador.";
        micButton.setAttribute("aria-label", "Reconocimiento de voz no disponible");
        status.textContent = "Puedes escribir al asistente. Tu navegador no admite reconocimiento de voz.";
    }

    const welcomeBubble = addMessage("assistant", "").bubble;
    typeMessage(
        welcomeBubble,
        "Hola, soy el agente AmiPet. " +
            "Te ayudare a preparar tu postulacion para la adopcion de " +
            pet +
            ". Puedes escribirme o usar el microfono para hablar. " +
            "Para comenzar, cuentame como es tu vivienda.",
        15
    );
});
