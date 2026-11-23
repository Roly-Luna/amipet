# AmiPet

AmiPet es una plataforma web para promover la adopción responsable de mascotas.

## Funcionalidades implementadas

- Búsqueda y filtros de mascotas en el catálogo.
- Formulario de postulación con validaciones.
- Guardado de preferencias del usuario en el navegador.
- Consulta de razas e imágenes de perros mediante una API.
- Asistente de adopción con Gemini para orientar al postulante.
- Interacción por voz con el asistente, usando el micrófono y la voz del navegador.

## Ejecutar el proyecto

1. Instalar Node.js.
2. Descargar o clonar el repositorio.
3. Abrir una terminal en la carpeta del proyecto.
4. Instalar las dependencias:

   `npm install`

5. Crear el archivo `.env` a partir de `.env.example`:

   `cp .env.example .env`

6. Agregar la clave de Gemini en la variable `GEMINI_API_KEY` del archivo `.env`.
7. Iniciar el proyecto:

   `npm start`

8. Abrir en el navegador:

   `http://localhost:8888`

## Despliegue

El proyecto está preparado para publicarse en Netlify. Para utilizar el asistente de Gemini, se debe configurar la variable `GEMINI_API_KEY` en las variables de entorno del sitio.

La clave de Gemini debe mantenerse privada y no debe subirse al repositorio.
