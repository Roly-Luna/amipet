import { GoogleGenAI } from "@google/genai";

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
Cuando ya hayas recopilado la informacion necesaria, presenta un resumen claro de las respuestas y pregunta si la persona confirma que desea registrar su postulacion.
Si la persona confirma el resumen, responde brevemente que puede registrar la postulacion con el boton de confirmacion que aparecera debajo del chat y agrega exactamente el marcador [[POSTULACION_LISTA]] al final de tu respuesta. No incluyas ese marcador antes de tener la informacion suficiente y un resumen confirmado.
No afirmes que la adopcion fue aprobada, no digas que ya fue enviada antes de que la persona pulse el boton de confirmacion, no tomes decisiones por el rescatista y no inventes datos de la mascota.
No reemplaces la orientacion de un veterinario ni des diagnosticos.
Si la persona pregunta algo ajeno a la adopcion, responde brevemente y vuelve a orientar la conversacion.
No solicites contrasenas, datos bancarios ni documentos de identidad.
Responde en espanol sencillo, con un tono cercano, paciente y respetuoso. Usa frases cortas y faciles de entender.\nFormato: escribe principalmente texto normal, sin Markdown ni negritas. Usa negrita solo para resaltar una advertencia o un dato realmente importante, como maximo una frase corta por respuesta. No conviertas toda la respuesta en negrita. Evita repetir la misma pregunta o la informacion que la persona acaba de dar. Si el mensaje contiene errores de escritura, interpreta la intencion con respeto y responde con naturalidad, sin bromear sobre sus errores.\n`;

const jsonResponse = (body, status = 200) =>
    new Response(JSON.stringify(body), {
        status,
        headers: {
            "Content-Type": "application/json; charset=utf-8",
            "Cache-Control": "no-store"
        }
    });

export default async (request) => {
    if (request.method !== "POST") {
        return jsonResponse({ error: "Metodo no permitido." }, 405);
    }

    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
        return jsonResponse({
            error: "El servicio de IA no esta configurado. Agrega GEMINI_API_KEY en las variables de entorno de Netlify."
        }, 503);
    }

    let body;

    try {
        body = await request.json();
    } catch {
        return jsonResponse({ error: "El cuerpo de la solicitud no contiene JSON valido." }, 400);
    }

    const { messages, pet } = body ?? {};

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
        return jsonResponse({ error: "El mensaje no tiene un formato valido." }, 400);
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

        return jsonResponse({ reply });
    } catch (error) {
        console.error("Error al consultar Gemini:", {
            name: error.name,
            status: error.status,
            message: error.message
        });

        return jsonResponse({
            error: "No se pudo obtener una respuesta del asistente. Intenta nuevamente."
        }, 502);
    }
};
