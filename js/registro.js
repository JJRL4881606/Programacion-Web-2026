import Swal from "https://cdn.jsdelivr.net/npm/sweetalert2@11/+esm";

// Importar funciones de validación
import {
    validarNombre,
    validarCorreo,
    validarNacimiento,
    validarPais,
    validarPassword,
    validarConfirmacion,
    validarTerminos
} from "./validaciones.js";

// Importar funciones de mensajes
import {
    mostrarError,
    limpiarErrores
} from "./mensajes.js";

// Obtener el formulario
const formulario = document.getElementById("formRegistro");
const botonEnviar = formulario.querySelector("button[type='submit']");

// direccion de la api
const API_URL = "../api/usuarios.php";

// Mensaje general del registro
const mensaje = document.getElementById("mensaje-registro");

const Toast = Swal.mixin({
    toast: true,
    position: "top-end",
    showConfirmButton: false,
    timer: 1500,
    timerProgressBar: true
});

// Escuchar el envío del formulario
formulario.addEventListener("submit", async function(event) {

    // Evitar el envío automático
    event.preventDefault();
    
    if (botonEnviar.disabled) return;

    // Limpiar errores anteriores
    limpiarErrores();

    mensaje.textContent = "";
    mensaje.classList.remove("mensaje-error", "mensaje-exito");
    mensaje.hidden = true;

    // Obtener los datos del formulario
    const datos = new FormData(formulario);

    const nombre = datos.get("nombre").trim();
    const correo = datos.get("correo").trim();
    const nacimiento = datos.get("nacimiento");
    const pais = datos.get("pais");
    const password = datos.get("password");
    const confirmar = datos.get("password-confirmar");
    const terminos = datos.has("terminos");

    // Obtener el sistema operativo
    const sistema = datos.get("sistema-operativo") || "";

    // Ejecutar las validaciones
    const errorNombre = validarNombre(nombre);
    const errorCorreo = validarCorreo(correo);
    const errorNacimiento = validarNacimiento(nacimiento);
    const errorPais = validarPais(pais);
    const errorPassword = validarPassword(password);

    const errorConfirmar = validarConfirmacion(
        password,
        confirmar
    );

    const errorTerminos = validarTerminos(terminos);

    // Mostrar mensajes de error
    mostrarError("error-nombre", errorNombre);
    mostrarError("error-correo", errorCorreo);
    mostrarError("error-nacimiento", errorNacimiento);
    mostrarError("error-pais", errorPais);
    mostrarError("error-contrasenia", errorPassword);
    mostrarError("error-confirmar-contrasenia", errorConfirmar);
    mostrarError("error-terminos", errorTerminos);

    // Comprobar si existe algún error
    if (
        errorNombre ||
        errorCorreo ||
        errorNacimiento ||
        errorPais ||
        errorPassword ||
        errorConfirmar ||
        errorTerminos
    ) {
        return;
    }

    // Preparar los datos para enviar a PHP
    const nuevoUsuario = {
        nombre: nombre,
        correo: correo,
        nacimiento: nacimiento,
        pais: pais,
        sistema_operativo: sistema,
        password: password,
        password_confirmar: confirmar,
        terminos: terminos
    };

    botonEnviar.disabled = true;

    let cuentaCreada = false;

    try {
        // Mostrar indicador de carga
        Swal.fire({
            title: "Creando tu cuenta...",
            text: "Espera un momento.",
            allowOutsideClick: false,
            allowEscapeKey: false,
            showConfirmButton: false,
            didOpen: () => {
                Swal.showLoading();
            }
        });

        // Registrar usuario
        const respuesta = await fetch(API_URL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(nuevoUsuario)
        });

        const resultado = await respuesta.json();

        if (!respuesta.ok) {
            Swal.close();

            botonEnviar.disabled = false;

            if (resultado.campos) {
                if (resultado.campos.nombre) {
                    mostrarError("error-nombre", resultado.campos.nombre);
                }

                if (resultado.campos.correo) {
                    mostrarError("error-correo", resultado.campos.correo);
                }

                return;
            }

            await Toast.fire({
                icon: "error",
                title: respuesta.status >= 500
                    ? "Error en el servidor"
                    : resultado.error || "No pudimos completar el registro."
            });

            return;
        }

        cuentaCreada = true;

        // Iniciar sesión automáticamente
        const respuestaLogin = await fetch("../api/auth.php", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                correo: correo,
                password: password
            })
        });

        const resultadoLogin = await respuestaLogin.json();
        
        if (!respuestaLogin.ok) {
            botonEnviar.disabled = false;

            await Toast.fire({
                icon: "success",
                title: "¡Cuenta creada correctamente!",
                text: "Inicia sesión para continuar."
            });

            return;
        }

        Swal.close();

        if (!respuestaLogin.ok) {
            await Toast.fire({
                icon: "success",
                title: "¡Cuenta creada correctamente!",
                text: "Inicia sesión para continuar."
            });

            return;
        }

        // Notificar éxito y redirigir
        await Toast.fire({
            icon: "success",
            title: "¡Registro exitoso!",
            text: "Bienvenido a GameZone."
        });

        window.location.href = "profile.html";

    } catch (error) {
        console.error("Error en el registro:", error);

        Swal.close();

        botonEnviar.disabled = false;

        if (cuentaCreada) {
            await Toast.fire({
                icon: "success",
                title: "¡Cuenta creada!",
                text: "No pudimos iniciar tu sesión. Inténtalo desde el inicio de sesión."
            });
        } else {
            await Toast.fire({
                icon: "error",
                title: "No pudimos completar el registro",
                text: "Comprueba tu conexión e inténtalo de nuevo."
            });
        }
    }
});
