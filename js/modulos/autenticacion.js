// Autenticacion de demostracion para AmiPet.
// Los datos se guardan en este navegador. No sustituye un backend seguro.
const CLAVE_USUARIOS = "amipet-demo-users";
const CLAVE_SESION = "amipet-demo-session";
const CLAVE_BORRADOR = "amipet-demo-rescuer-draft";

function leerUsuarios() {
    try {
        const usuarios = JSON.parse(localStorage.getItem(CLAVE_USUARIOS) || "[]");
        return Array.isArray(usuarios) ? usuarios : [];
    } catch {
        return [];
    }
}

function normalizar(valor) {
    return String(valor || "").trim().toLowerCase();
}

function mostrarMensaje(elemento, mensaje) {
    if (!elemento) return;
    elemento.textContent = mensaje;
    elemento.hidden = false;
}

function ocultarMensaje(elemento) {
    if (elemento) elemento.hidden = true;
}

function validarContrasenas(datos, mensaje) {
    if (datos.get("password") !== datos.get("password-confirm")) {
        mostrarMensaje(mensaje, "Las contraseñas no coinciden.");
        return false;
    }
    return true;
}

function crearSalt() {
    const bytes = window.crypto.getRandomValues(new Uint8Array(16));
    return Array.from(bytes, byte => byte.toString(16).padStart(2, "0")).join("");
}

async function resumirContrasena(contrasena, salt) {
    if (!window.crypto?.subtle || !window.crypto?.getRandomValues) {
        throw new Error("Usa AmiPet mediante HTTPS o localhost para crear la cuenta de demostracion.");
    }

    const datos = new TextEncoder().encode(salt + contrasena);
    const resumen = await window.crypto.subtle.digest("SHA-256", datos);
    return Array.from(new Uint8Array(resumen), byte => byte.toString(16).padStart(2, "0")).join("");
}

async function crearCredenciales(contrasena) {
    const salt = crearSalt();
    const passwordHash = await resumirContrasena(contrasena, salt);
    return { salt, passwordHash };
}

function iniciarSesion(usuario) {
    const sesion = {
        email: usuario.email,
        role: usuario.role,
        name: usuario.name
    };

    sessionStorage.setItem(CLAVE_SESION, JSON.stringify(sesion));
    window.location.href = usuario.role === "rescatista"
        ? "../rescatista/dashboard.html"
        : "../adoptante/panel-adoptante.html";
}

async function registrarUsuario(datos, rol, perfil = {}, credenciales = null) {
    const usuarios = leerUsuarios();
    const email = normalizar(datos.email);
    const username = normalizar(datos.username || datos.email);

    if (usuarios.some(usuario =>
        normalizar(usuario.email) === email ||
        normalizar(usuario.username) === username
    )) {
        throw new Error("Ya existe una cuenta con ese correo o nombre de usuario.");
    }

    const credencialesFinales = credenciales || await crearCredenciales(datos.password);
    const usuario = {
        name: String(datos.name || "Usuario AmiPet").trim(),
        username,
        email,
        phone: String(datos.phone || "").trim(),
        documentId: String(datos.documentId || "").trim(),
        role: rol,
        profile: perfil,
        salt: credencialesFinales.salt,
        passwordHash: credencialesFinales.passwordHash
    };

    usuarios.push(usuario);

    try {
        localStorage.setItem(CLAVE_USUARIOS, JSON.stringify(usuarios));
        sessionStorage.removeItem(CLAVE_BORRADOR);

        if (rol === "rescatista" && window.AmiPetData) {
            window.AmiPetData.seedPetsForRescuer(email);
        }
    } catch {
        throw new Error("No se pudo guardar la cuenta en este navegador.");
    }

    iniciarSesion(usuario);
}

function configurarRegistroAdoptante() {
    const formulario = document.querySelector("#register-form");
    const mensaje = document.querySelector("#register-error");
    if (!formulario) return;

    formulario.addEventListener("submit", async evento => {
        evento.preventDefault();
        if (!formulario.checkValidity()) return;

        ocultarMensaje(mensaje);
        const datos = new FormData(formulario);
        if (!validarContrasenas(datos, mensaje)) return;

        try {
            await registrarUsuario({
                name: datos.get("nombre"),
                username: datos.get("usuario"),
                email: datos.get("email"),
                phone: datos.get("celular"),
                documentId: datos.get("dni"),
                password: datos.get("password")
            }, "adoptante", {
                documentId: String(datos.get("dni") || "").trim()
            });
        } catch (error) {
            mostrarMensaje(mensaje, error.message || "No se pudo crear la cuenta.");
        }
    });
}

function configurarPrimerPasoRescatista() {
    const formulario = document.querySelector("#rescuer-register-step1");
    const mensaje = document.querySelector("#rescuer-register-error");
    if (!formulario) return;

    formulario.addEventListener("submit", async evento => {
        evento.preventDefault();
        if (!formulario.checkValidity()) return;

        ocultarMensaje(mensaje);
        const datos = new FormData(formulario);
        if (!validarContrasenas(datos, mensaje)) return;

        try {
            const credenciales = await crearCredenciales(datos.get("password"));
            const borrador = {
                name: String(datos.get("nombre") || "").trim(),
                email: normalizar(datos.get("email")),
                phone: String(datos.get("celular") || "").trim(),
                documentId: String(datos.get("documento") || "").trim(),
                salt: credenciales.salt,
                passwordHash: credenciales.passwordHash
            };

            sessionStorage.setItem(CLAVE_BORRADOR, JSON.stringify(borrador));
            window.location.href = "registro-rescatista-paso2.html";
        } catch (error) {
            mostrarMensaje(mensaje, error.message || "No se pudieron guardar los datos temporales.");
        }
    });
}

function configurarSegundoPasoRescatista() {
    const formulario = document.querySelector("#rescuer-register-step2");
    const mensaje = document.querySelector("#rescuer-profile-error");
    if (!formulario) return;

    let borrador;
    try {
        borrador = JSON.parse(sessionStorage.getItem(CLAVE_BORRADOR) || "null");
    } catch {
        borrador = null;
    }

    if (!borrador) {
        window.location.replace("registro-rescatista.html");
        return;
    }

    formulario.addEventListener("submit", async evento => {
        evento.preventDefault();
        if (!formulario.checkValidity()) return;

        ocultarMensaje(mensaje);
        const datos = new FormData(formulario);
        const tipo = datos.get("tipo-rescatista");
        const organizacion = String(datos.get("organizacion") || "").trim();

        if ((tipo === "refugio" || tipo === "organizacion") && !organizacion) {
            mostrarMensaje(mensaje, "Ingresa el nombre del refugio u organizacion.");
            return;
        }

        try {
            await registrarUsuario({
                name: borrador.name,
                username: borrador.email,
                email: borrador.email,
                phone: borrador.phone,
                documentId: borrador.documentId
            }, "rescatista", {
                type: tipo,
                organization: organizacion,
                coverage: String(datos.get("cobertura") || "").trim(),
                social: String(datos.get("redes") || "").trim(),
                animals: String(datos.get("animales") || "").trim()
            }, {
                salt: borrador.salt,
                passwordHash: borrador.passwordHash
            });
        } catch (error) {
            mostrarMensaje(mensaje, error.message || "No se pudo crear la cuenta.");
        }
    });
}

function obtenerSesion() {
    try {
        return JSON.parse(sessionStorage.getItem(CLAVE_SESION) || "null");
    } catch {
        return null;
    }
}

function protegerDashboard() {
    const dashboard = document.body.dataset.dashboard;
    const roleRequired = document.body.dataset.role || dashboard;
    if (!roleRequired) return;

    const sesion = obtenerSesion();
    if (!sesion || sesion.role !== roleRequired) {
        window.location.replace("../auth/login.html");
        return;
    }

    const titulo = document.querySelector(".dashboard-layout__heading h1");
    if (titulo && roleRequired === "adoptante") {
        titulo.textContent = "¡Bienvenido de vuelta, " + sesion.name + "!";
    }

    const nombreRescatista = document.querySelector(".sidebar__title");
    if (nombreRescatista && roleRequired === "rescatista") {
        nombreRescatista.textContent = sesion.name;
    }
}

function configurarCerrarSesion() {
    document.querySelectorAll("[data-logout]").forEach(enlace => {
        enlace.addEventListener("click", evento => {
            evento.preventDefault();
            sessionStorage.removeItem(CLAVE_SESION);
            window.location.href = enlace.href;
        });
    });
}

function configurarNavegacionSesion() {
    const acciones = document.querySelector(".site-header__actions");
    const sesion = obtenerSesion();
    if (!acciones || !sesion || !["adoptante", "rescatista"].includes(sesion.role)) return;

    const rutaPanel = sesion.role === "rescatista"
        ? "../rescatista/dashboard.html"
        : "../adoptante/panel-adoptante.html";
    const textoPanel = sesion.role === "rescatista" ? "Panel rescatista" : "Mi cuenta";

    acciones.replaceChildren();

    const enlaceCuenta = document.createElement("a");
    enlaceCuenta.className = "button button--outline";
    enlaceCuenta.href = rutaPanel;
    enlaceCuenta.textContent = textoPanel;
    enlaceCuenta.setAttribute("aria-label", "Ir a " + textoPanel.toLowerCase());

    const enlaceSalir = document.createElement("a");
    enlaceSalir.className = "button button--primary";
    enlaceSalir.href = "../auth/login.html";
    enlaceSalir.dataset.logout = "";
    enlaceSalir.textContent = "Cerrar sesión";

    acciones.append(enlaceCuenta, enlaceSalir);
}

function configurarLogin() {
    const formulario = document.querySelector("#login-form");
    const mensaje = document.querySelector("#login-error");
    if (!formulario) return;

    formulario.addEventListener("submit", async evento => {
        evento.preventDefault();
        if (!formulario.checkValidity()) return;

        ocultarMensaje(mensaje);
        const datos = new FormData(formulario);
        const identificador = normalizar(datos.get("usuario"));
        const contrasena = datos.get("password");
        const usuario = leerUsuarios().find(item =>
            normalizar(item.email) === identificador ||
            normalizar(item.username) === identificador
        );

        if (!usuario) {
            mostrarMensaje(mensaje, "Correo, usuario o contraseña incorrectos.");
            return;
        }

        try {
            const passwordHash = await resumirContrasena(contrasena, usuario.salt);
            if (passwordHash !== usuario.passwordHash) {
                mostrarMensaje(mensaje, "Correo, usuario o contraseña incorrectos.");
                return;
            }
            iniciarSesion(usuario);
        } catch (error) {
            mostrarMensaje(mensaje, error.message || "No se pudo validar la cuenta.");
        }
    });

    formulario.addEventListener("input", () => ocultarMensaje(mensaje));
}

document.addEventListener("DOMContentLoaded", () => {
    configurarLogin();
    configurarRegistroAdoptante();
    configurarPrimerPasoRescatista();
    configurarSegundoPasoRescatista();
    protegerDashboard();
    configurarNavegacionSesion();
    configurarCerrarSesion();
});
