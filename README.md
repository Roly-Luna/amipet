# AmiPet

Plataforma web de adopcion responsable de mascotas.

## Requisitos

- Node.js 20 o superior
- Una clave de API de OpenAI con facturacion y acceso habilitados

## Ejecutar el proyecto

1. Instala las dependencias:

   `npm install`

2. Crea el archivo local de variables de entorno:

   `cp .env.example .env`

3. Abre `.env` y coloca tu clave en `OPENAI_API_KEY`. No compartas este archivo ni lo subas a GitHub.

4. Inicia el servidor:

   `npm start`

5. Abre en el navegador:

   `http://localhost:3000/pages/adopcion/postular-agente.html`

El servidor entrega la pagina y expone el endpoint `POST /api/chat`, que consulta OpenAI Responses API. La clave se lee desde el entorno del servidor y nunca se envia al navegador.

## Variables de entorno

- `OPENAI_API_KEY`: clave secreta de OpenAI Platform.
- `OPENAI_MODEL`: modelo de OpenAI. Por defecto, `gpt-6-luna`.
- `PORT`: puerto local. Por defecto, `3000`.

El uso de la API puede generar costos independientes de una suscripcion de ChatGPT.
