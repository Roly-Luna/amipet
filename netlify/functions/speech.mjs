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

    const apiKey = process.env.ELEVENLABS_API_KEY;
    const voiceId = process.env.ELEVENLABS_VOICE_ID;
    const modelId = process.env.ELEVENLABS_MODEL_ID;

    if (!apiKey || !voiceId || !modelId) {
        return jsonResponse({
            error: "La voz de ElevenLabs no esta configurada. Se utilizara la voz del navegador."
        }, 503);
    }

    let body;
    try {
        body = await request.json();
    } catch {
        return jsonResponse({ error: "El cuerpo de la solicitud no contiene JSON valido." }, 400);
    }

    const text = typeof body?.text === "string" ? body.text.trim() : "";
    if (!text || text.length > 1800) {
        return jsonResponse({ error: "El texto debe contener entre 1 y 1800 caracteres." }, 400);
    }

    try {
        const response = await fetch(
            "https://api.elevenlabs.io/v1/text-to-speech/" +
                encodeURIComponent(voiceId) +
                "?output_format=mp3_44100_128",
            {
                method: "POST",
                headers: {
                    "xi-api-key": apiKey,
                    "Content-Type": "application/json",
                    Accept: "audio/mpeg"
                },
                body: JSON.stringify({
                    text,
                    model_id: modelId,
                    language_code: "es",
                    voice_settings: {
                        stability: 0.55,
                        similarity_boost: 0.75,
                        style: 0.15,
                        use_speaker_boost: true
                    }
                })
            }
        );

        if (!response.ok) {
            let providerMessage = "La solicitud de voz fue rechazada.";
            try {
                const errorBody = await response.json();
                const detail = errorBody?.detail;
                providerMessage = typeof detail === "string"
                    ? detail
                    : (detail?.message || errorBody?.message || providerMessage);
            } catch {
                // No todos los errores del proveedor incluyen JSON.
            }

            console.error("ElevenLabs TTS error:", response.status, providerMessage);
            return jsonResponse({
                error: "ElevenLabs no pudo generar el audio.",
                providerStatus: response.status,
                providerMessage
            }, 502);
        }

        return new Response(await response.arrayBuffer(), {
            status: 200,
            headers: {
                "Content-Type": "audio/mpeg",
                "Cache-Control": "no-store",
                "X-Content-Type-Options": "nosniff"
            }
        });
    } catch (error) {
        console.error("Error al generar voz con ElevenLabs:", error.message);
        return jsonResponse({
            error: "No se pudo conectar con ElevenLabs. Se utilizara la voz del navegador."
        }, 502);
    }
};
