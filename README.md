# AmiPet

AmiPet es una plataforma web para promover la adopción responsable de mascotas.

## Funcionalidades implementadas

- Búsqueda y filtros de mascotas en el catálogo.
- Formulario de postulación con validaciones.
- Guardado de preferencias del usuario en el navegador.
- Consulta de razas e imágenes de perros mediante una API.
- Asistente de adopción con Gemini para orientar al postulante.
- Interacción por voz con el asistente, con reconocimiento de voz del navegador.\n- Respuestas habladas con ElevenLabs cuando se configura su API; si no está disponible, se utiliza la voz del navegador.

## Ejecutar el proyecto

1. Instalar Node.js.
2. Descargar o clonar el repositorio.
3. Abrir una terminal en la carpeta del proyecto.
4. Instalar las dependencias:

   `npm install`

5. Crear el archivo `.env` a partir de `.env.example`:

   `cp .env.example .env`

6. Agregar la clave de Gemini en la variable `GEMINI_API_KEY` del archivo `.env`.\n7. (Opcional) Configurar `ELEVENLABS_API_KEY`, `ELEVENLABS_VOICE_ID` y `ELEVENLABS_MODEL_ID` para habilitar una voz más natural. La clave permanece en el servidor y nunca se expone al navegador.\n\n   La voz se selecciona desde la biblioteca de ElevenLabs. Copia su ID en `ELEVENLABS_VOICE_ID`. Se recomienda probar una voz en español latino, clara y cálida.\n\n8.
9. Iniciar el proyecto:

   `npm start`

10. Abrir en el navegador:

   `http://localhost:8888`

## Despliegue

El proyecto está preparado para publicarse en Netlify. Para utilizar el asistente de Gemini, configura `GEMINI_API_KEY` en las variables de entorno del sitio. Para habilitar las respuestas habladas de ElevenLabs, configura también `ELEVENLABS_API_KEY` y `ELEVENLABS_VOICE_ID` (y opcionalmente `ELEVENLABS_MODEL_ID`). Si estas variables no están configuradas, AmiPet conserva la voz nativa del navegador.

La clave de Gemini debe mantenerse privada y no debe subirse al repositorio.
