import "dotenv/config";
import express from "express";
import { GoogleGenAI } from "@google/genai";
import path from "node:path";
import { fileURLToPath } from "node:url";

const app = express();
const port = Number(process.env.PORT) || 3000;
const currentDirectory = path.dirname(fileURLToPath(import.meta.url));
const projectDirectory = path.resolve(currentDirectory, "..");

app.use(express.json({ limit: "20kb" }));

const adoptionInstructions = `
Eres AmiPet, un asistente que orienta a las personas durante una postulacion de adopcion responsable.

Tu objetivo es conversar de forma amable, clara y breve para ayudar a preparar la postulacion de la mascota indicada.
Pregunta de manera gradual por estos datos:
- Tipo de vivienda y espacio disponible.
- Experiencia previa cuidando mascotas.
- Personas y otros animales que viven en el hogar.
- Cuantas horas al dia estaria sola la mascota.
- Como cubriria sus necesidades de alimentacion, salud, ejercicio y tiempo.

No hagas todas las preguntas de golpe. Revisa lo que la persona ya respondio y pregunta solo por la informacion que falte.
Resume los datos cuando tengas suficiente informacion y pide a la persona que los revise.
No afirmes que una adopcion fue aprobada, no tomes decisiones por el rescatista y no inventes datos de la mascota.
No reemplaces la orientacion de un veterinario ni des diagnosticos.
Si la persona pregunta algo ajeno a la adopcion, responde brevemente y vuelve a orientar la conversacion.
No solicites contrasenas, datos bancarios ni documentos de identidad.
Responde en espanol sencillo.
`;

app.post("/api/chat", async (request, response) => {
    const apiKey = process.env.GEMINI_API_KEY;
    const { messages, pet } = request.body ?? {};

    if (!apiKey) {
        return response.status(503).json({
            error: "El servicio de IA no esta configurado. Agrega GEMINI_API_KEY al archivo .env."
        });
    }

    if (
        !Array.isArray(messages) ||
        messages.length === 0 ||
        messages.length > 12 ||
        !messages.every((message) =>
            message &&
            ["user", "assistant"].includes(message.role) &&
            typeof message.content === "string" &&
            message.content.trim().length > 0 &&
            message.content.length <= 2000
        )
    ) {
        return response.status(400).json({
            error: "El mensaje no tiene un formato valido."
        });
    }

    const petContext = typeof pet === "string" && pet.trim()
        ? `Mascota de la postulacion: ${pet.trim().slice(0, 120)}.`
        : "La persona aun no ha indicado una mascota especifica.";

    try {
        const client = new GoogleGenAI({ apiKey });
        const result = await client.models.generateContent({
            model: process.env.GEMINI_MODEL || "gemini-3.7-flash",
            contents: messages.map((message) => ({
                role: message.role === "assistant" ? "model" : "user",
                parts: [{ text: message.content.trim() }]
            })),
            config: {
                systemInstruction: `${adoptionInstructions}\n${petContext}`,
                maxOutputTokens: 500
            }
        });

        const reply = result.text?.trim();

        if (!reply) {
            throw new Error("Gemini devolvio una respuesta vacia.");
        }

        return response.json({ reply });
    } catch (error) {
        console.error("Error al consultar Gemini:", {
            name: error.name,
            status: error.status,
            message: error.message
        });

        return response.status(502).json({
            error: "No se pudo obtener una respuesta del asistente. Intenta nuevamente."
        });
    }
});

app.use(express.static(projectDirectory));

app.listen(port, () => {
    console.log(`AmiPet disponible en http://localhost:${port}`);
});
