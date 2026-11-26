// Interaccion de texto y voz con el agente AmiPet.
document.addEventListener("DOMContentLoaded", () => {
    const form = document.querySelector("#agent-form");
    const input = document.querySelector("#agent-answer");
    const sendButton = document.querySelector("#agent-send");
    const micButton = document.querySelector("#agent-mic");
    const messagesContainer = document.querySelector("#agent-messages");
    const status = document.querySelector("#agent-status");

    if (!form || !input || !sendButton || !micButton || !messagesContainer || !status) {
        return;
    }

    const conversation = [];
    const pet = document.querySelector("#agent-pet")?.textContent.trim() || "";
    const maximumMessageLength = 2000;
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    let recognition = null;
    let isListening = false;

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

    // Efecto de escritura progresiva caracter por caracteeeer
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

            conversation.push({ role: "assistant", content: data.reply });

            if (speakResponse) {
                speakReply(getSpeechText(data.reply));
            }

            await typeMessage(botMessageObj.bubble, data.reply, 18);

            if (!speakResponse) {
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

        recognition.onstart = () => {
            isListening = true;
            micButton.classList.add("is-listening");
            micButton.setAttribute("aria-pressed", "true");
            micButton.setAttribute("aria-label", "Detener reconocimiento de voz");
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
            isListening = false;
            micButton.classList.remove("is-listening");
            micButton.setAttribute("aria-pressed", "false");
            micButton.setAttribute("aria-label", "Hablar con el asistente");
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
        "Hola, soy el agente AmiPet. Te ayudare a preparar tu postulacion para la adopcion de tu mascota. Puedes escribirme o usar el microfono para hablar. Para comenzar, cuentame como es tu vivienda.",
        15
    );
});