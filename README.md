# AmiPet

Plataforma web de adopcion responsable de mascotas.

## Requisitos

- Node.js 20 o superior
- Una clave de Gemini API creada en Google AI Studio
- Netlify CLI (se puede ejecutar mediante npx)

## Ejecutar el proyecto localmente

1. Instala las dependencias:

   `npm install`

2. Crea el archivo local de variables de entorno:

   `cp .env.example .env`

3. Abre `.env` y coloca tu clave en `GEMINI_API_KEY`. El modelo predeterminado es `gemini-3.7-flash`. No compartas este archivo ni lo subas a GitHub.

4. Inicia Netlify Dev:

   `npm start`

5. Abre la pagina:

   `http://localhost:8888/pages/adopcion/postular-agente.html`

Netlify Dev sirve los archivos estaticos y ejecuta la funcion local `netlify/functions/chat.mjs`. La funcion expone el endpoint `POST /api/chat`, consulta Gemini mediante el SDK oficial `@google/genai` y mantiene la clave en el entorno del servidor.

## Despliegue en Netlify

1. Sube la rama que se quiera desplegar a GitHub.
2. En Netlify, selecciona Add new project > Import an existing project y conecta el repositorio.
3. Usa la raiz del repositorio como directorio base. La configuracion de `netlify.toml` define la carpeta publicada y las funciones.
4. En Project configuration > Environment variables, crea `GEMINI_API_KEY` con la clave privada de Google AI Studio.
5. Opcionalmente, configura `GEMINI_MODEL` con un modelo disponible para tu proyecto.
6. Ejecuta el despliegue. No es necesario publicar el archivo `.env`.

## Variables de entorno

- `GEMINI_API_KEY`: clave secreta de Google AI Studio.
- `GEMINI_MODEL`: modelo de Gemini. Por defecto, `gemini-3.7-flash`.

Si el modelo no esta disponible, cambia `GEMINI_MODEL` por otro modelo al que tu proyecto tenga acceso, consultando la documentacion vigente de Gemini API.

La disponibilidad, los limites y los precios de Gemini API se administran por separado de los planes de Google AI para estudiantes o de la aplicacion Gemini. Revisa el uso y la facturacion en Google AI Studio.
