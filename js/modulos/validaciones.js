// ===== Elementos =====

// ===== Datos =====

// ===== Funciones =====

function validarCamposObligatorios(formulario) {
    const campos = formulario.querySelectorAll("input[required], textarea[required]");

    campos.forEach((campo) => {
        campo.setCustomValidity("");

        const tipo = campo.type;

        if (
            tipo !== "radio" &&
            tipo !== "checkbox" &&
            campo.value.trim() === ""
        ) {
            campo.setCustomValidity("Completa este campo.");
        }
    });
}

function validarContrasenas(formulario) {
    const contrasena = formulario.querySelector('[name="password"]');
    const confirmacion = formulario.querySelector('[name="password-confirm"]');

    if (!contrasena || !confirmacion) {
        return;
    }

    confirmacion.setCustomValidity("");

    if (
        confirmacion.value !== "" &&
        contrasena.value !== confirmacion.value
    ) {
        confirmacion.setCustomValidity("Las contrasenas no coinciden.");
    }
}

function validarOrganizacion(formulario) {
    const tipoRescatista = formulario.querySelector(
        'input[name="tipo-rescatista"]:checked'
    );
    const organizacion = formulario.querySelector('[name="organizacion"]');

    if (!tipoRescatista || !organizacion) {
        return;
    }

    organizacion.setCustomValidity("");

    if (
        (tipoRescatista.value === "refugio" ||
            tipoRescatista.value === "organizacion") &&
        organizacion.value.trim() === ""
    ) {
        organizacion.setCustomValidity(
            "Ingresa el nombre del refugio u organizacion."
        );
    }
}

function validarFormulario(formulario) {
    validarCamposObligatorios(formulario);
    validarContrasenas(formulario);
    validarOrganizacion(formulario);

    if (!formulario.checkValidity()) {
        formulario.reportValidity();
        return false;
    }

    return true;
}

// ===== Eventos =====

document.querySelectorAll("form").forEach((formulario) => {
    formulario.addEventListener("submit", (evento) => {
        if (!validarFormulario(formulario)) {
            evento.preventDefault();
        }
    });

    formulario.addEventListener("input", () => {
        validarCamposObligatorios(formulario);
        validarContrasenas(formulario);
        validarOrganizacion(formulario);
    });

    formulario.addEventListener("change", () => {
        validarOrganizacion(formulario);
    });
});
