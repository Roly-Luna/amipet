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

    if (!window.AmiPetData.requireRole("adoptante")) return;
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
    let isSending = false;
    let voiceResultHandled = false;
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

    const speakWithBrowser = (content, fallbackMessage = "") => {
        if (!("speechSynthesis" in window) || !("SpeechSynthesisUtterance" in window)) {
            status.textContent = "No se pudo reproducir audio en este navegador.";
            return;
        }

        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(content);
        utterance.lang = "es-PE";
        utterance.rate = 0.96;
        utterance.pitch = 1;
        utterance.onstart = () => {
            status.textContent = fallbackMessage
                ? fallbackMessage + " Reproduciendo voz del navegador..."
                : "AmiPet esta respondiendo por voz...";
        };
        utterance.onend = () => {
            status.textContent = fallbackMessage || "Respuesta recibida.";
        };
        utterance.onerror = () => {
            status.textContent = "No se pudo reproducir la respuesta por voz.";
        };
        window.speechSynthesis.speak(utterance);
    };

    let activeAudio = null;
    let activeAudioUrl = null;
    const stopActiveAudio = () => {
        if (activeAudio) {
            activeAudio.pause();
            activeAudio.removeAttribute("src");
            activeAudio.load();
            activeAudio = null;
        }
        if (activeAudioUrl) {
            URL.revokeObjectURL(activeAudioUrl);
            activeAudioUrl = null;
        }
    };

    const speakReply = async (content) => {
        stopActiveAudio();
        if ("speechSynthesis" in window) window.speechSynthesis.cancel();

        try {
            const response = await fetch("/api/speech", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ text: content })
            });

            if (!response.ok) {
                let details = {};
                try {
                    details = await response.json();
                } catch {
                    // La respuesta puede no contener JSON.
                }
                const reason = details.providerStatus
                    ? "ElevenLabs respondio HTTP " + details.providerStatus +
                        (details.providerMessage ? ": " + details.providerMessage : ".")
                    : (details.error || "ElevenLabs no pudo generar el audio.");
                throw new Error(reason);
            }

            const audioBlob = await response.blob();
            if (!audioBlob.size || !audioBlob.type.includes("audio")) {
                throw new Error("ElevenLabs no devolvio un archivo de audio valido.");
            }

            activeAudioUrl = URL.createObjectURL(audioBlob);
            const audio = new Audio(activeAudioUrl);
            activeAudio = audio;
            audio.onended = () => {
                stopActiveAudio();
                status.textContent = "Respuesta recibida.";
            };
            audio.onerror = () => {
                stopActiveAudio();
                speakWithBrowser(content, "No se pudo reproducir el audio de ElevenLabs.");
            };
            status.textContent = "AmiPet esta preparando su voz...";
            await audio.play();
        } catch (error) {
            stopActiveAudio();
            const reason = error.name === "NotAllowedError"
                ? "El navegador bloqueo la reproduccion automatica del audio."
                : error.message;
            speakWithBrowser(content, reason + " Se utilizara la voz del navegador.");
        }
    };

    const sendMessage = async (content, speakResponse = false) => {
        if (isSending) return;
        isSending = true;
        conversation.push({ role: "user", content });

        sendButton.disabled = true;
        input.disabled = true;
        micButton.disabled = true;
        status.textContent = "AmiPet esta escribiendo...";

        const botMessageObj = addMessage("assistant", "Escribiendo...");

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

            // En mensajes dictados, solicitar el audio en paralelo con la animacion del texto.
            // Asi la voz empieza apenas ElevenLabs devuelve el audio, sin esperar a que termine el efecto de escritura.
            const speechTask = speakResponse
                ? speakReply(getSpeechText(cleanReply))
                : Promise.resolve();

            await Promise.all([
                typeMessage(botMessageObj.bubble, cleanReply, 18),
                speechTask
            ]);

            if (!speakResponse && !isReady) {
                status.textContent = "Respuesta recibida.";
            }
        } catch (error) {
            conversation.pop();
            botMessageObj.message.remove();
            status.textContent = error.message;
        } finally {
            isSending = false;
            sendButton.disabled = false;
            input.disabled = false;
            micButton.disabled = !recognition;
            input.focus();
        }
    };

    const submitMessage = (speakResponse = false) => {
        if (isSending) return;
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

    const registerApplication = () => {
        if (!readyToSubmit || submitted) return;

        try {
            window.AmiPetData.createApplication({
                petId,
                source: "agent",
                answers: null,
                transcript: conversation
                    .filter(message => message.role === "user")
                    .map(message => ({ role: message.role, content: message.content }))
            });

            submitted = true;
            confirmButton.hidden = true;
            if (applicationsLink) applicationsLink.hidden = false;

            addMessage(
                "assistant",
                "Postulación completada. Dale clic en Mis postulaciones para ver el proceso de tu mascota."
            );
            status.textContent = "Tu postulación se guardó en este navegador.";
        } catch (error) {
            status.textContent = error.message || "No se pudo registrar tu postulación. Intenta nuevamente.";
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
            voiceResultHandled = false;
            updateVoiceControl(true);
            status.textContent = "Te estoy escuchando...";
        };

        recognition.onresult = (event) => {
            if (voiceResultHandled || isSending) return;

            let transcript = "";
            for (let index = event.resultIndex; index < event.results.length; index += 1) {
                const result = event.results[index];
                if (result.isFinal) transcript += result[0].transcript + " ";
            }
            transcript = transcript.trim();

            if (!transcript) {
                status.textContent = "No se reconocio ningun mensaje. Intenta nuevamente.";
                return;
            }

            voiceResultHandled = true;
            input.value = transcript;
            status.textContent = "Transcripcion lista. Enviando a AmiPet...";
            recognition.stop();
            submitMessage(true);
        };

        recognition.onerror = (event) => {
            voiceResultHandled = true;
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
