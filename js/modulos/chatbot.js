// Interaccion de la interfaz con el agente AmiPet.
document.addEventListener("DOMContentLoaded", () => {
    const form = document.querySelector("#agent-form");
    const input = document.querySelector("#agent-answer");
    const sendButton = document.querySelector("#agent-send");
    const messagesContainer = document.querySelector("#agent-messages");
    const status = document.querySelector("#agent-status");

    if (!form || !input || !sendButton || !messagesContainer || !status) {
        return;
    }

    const conversation = [];
    const pet = document.querySelector("#agent-pet")?.textContent.trim() || "";
    const maximumMessageLength = 2000;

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
        bubble.textContent = content;
        message.append(label, bubble);
        messagesContainer.append(message);
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
    };

    const sendMessage = async (content) => {
        conversation.push({ role: "user", content });

        sendButton.disabled = true;
        input.disabled = true;
        status.textContent = "AmiPet esta preparando una respuesta...";

        try {
            const response = await fetch("/api/chat", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    messages: conversation.slice(-12),
                    pet
                })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || "No se pudo enviar el mensaje.");
            }

            if (typeof data.reply !== "string" || !data.reply.trim()) {
                throw new Error("El asistente devolvio una respuesta vacia.");
            }

            conversation.push({ role: "assistant", content: data.reply });
            addMessage("assistant", data.reply);
            status.textContent = "Respuesta recibida.";
        } catch (error) {
            conversation.pop();
            status.textContent = error.message;
        } finally {
            sendButton.disabled = false;
            input.disabled = false;
            input.focus();
        }
    };

    form.addEventListener("submit", (event) => {
        event.preventDefault();
        const content = input.value.trim();

        if (!content) {
            status.textContent = "Escribe un mensaje antes de enviarlo.";
            return;
        }

        if (content.length > maximumMessageLength) {
            status.textContent = "El mensaje no puede superar los 2000 caracteres.";
            return;
        }

        addMessage("user", content);
        input.value = "";
        sendMessage(content);
    });

    addMessage(
        "assistant",
        "Hola, soy el agente AmiPet. Te ayudare a preparar tu postulacion para la adopcion. Para comenzar, cuentame como es tu vivienda."
    );
});
