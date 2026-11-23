// Interaccion de demostracion para el inicio de sesion.
// La autenticacion real requiere un servicio backend y almacenamiento seguro.
document.addEventListener("DOMContentLoaded", () => {
    const formulario = document.querySelector("#login-form");
    const mensajeError = document.querySelector("#login-error");

    if (!formulario || !mensajeError) {
        return;
    }

    formulario.addEventListener("submit", (evento) => {
        evento.preventDefault();
        mensajeError.hidden = false;
    });

    formulario.addEventListener("input", () => {
        mensajeError.hidden = true;
    });
});
