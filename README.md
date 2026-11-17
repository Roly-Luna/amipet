# AmiPet

Plataforma web de adopcion responsable de mascotas.

## Requisitos

- Node.js 20 o superior
- Una clave de Gemini API creada en Google AI Studio

## Ejecutar el proyecto

1. Instala las dependencias:

   `npm install`

2. Crea el archivo local de variables de entorno:

   `cp .env.example .env`

3. Abre `.env` y coloca tu clave en `GEMINI_API_KEY`. No compartas este archivo ni lo subas a GitHub.

4. Inicia el servidor:

   `npm start`

5. Abre en el navegador:

   `http://localhost:3000/pages/adopcion/postular-agente.html`

El servidor entrega la pagina y expone el endpoint `POST /api/chat`, que consulta Gemini mediante el SDK oficial `@google/genai`. La clave se lee desde el entorno del servidor y nunca se envia al navegador.

## Variables de entorno

- `GEMINI_API_KEY`: clave secreta de Google AI Studio.
- `GEMINI_MODEL`: modelo de Gemini. Por defecto, `gemini-flash-latest`.
- `PORT`: puerto local. Por defecto, `3000`.

La disponibilidad, los limites y los precios de Gemini API se administran por separado de los planes de Google AI para estudiantes o de la aplicacion Gemini. Revisa el uso y la facturacion en Google AI Studio.
