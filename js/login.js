import Swal from "https://cdn.jsdelivr.net/npm/sweetalert2@11/+esm";

const formulario = document.getElementById("formLogin");
const API_URL = "../api/auth.php";
const mensaje = document.getElementById("mensaje-login");

const Toast = Swal.mixin({
    toast: true,
    position: "top-end",
    showConfirmButton: false,
    timer: 1500,
    timerProgressBar: true
});

formulario.addEventListener("submit", async function(event) {
    const botonEnviar = formulario.querySelector("button[type='submit']");

    event.preventDefault();

    if (botonEnviar.disabled) return;

    const errorCorreo = document.getElementById("error-correo");
    const errorContrasenia = document.getElementById("error-contrasenia");

    errorCorreo.textContent = "";
    errorContrasenia.textContent = "";
    mensaje.textContent = "";
    mensaje.hidden = true;

    const datos = new FormData(formulario);
    const correo = datos.get("correo").trim();
    const password = datos.get("password");

    let hayError = false;

    // validar correo
    if (correo === "") {
        errorCorreo.textContent = "Ingresa tu correo electrónico.";
        hayError = true;
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) {
        errorCorreo.textContent = "Ingresa un correo electrónico válido.";
        hayError = true;
    } else if (correo.length > 100) {
        errorCorreo.textContent = "El correo no puede superar los 100 caracteres.";
        hayError = true;
    }

    // validar contraseña
    if (password === "") {
        errorContrasenia.textContent = "Ingresa tu contraseña.";
        hayError = true;
    } 

    if (hayError) return;

    botonEnviar.disabled = true;

    const credenciales = {
        correo: correo,
        password: password
    };

    try {
        // Mostrar indicador de carga
        Swal.fire({
            title: "Iniciando sesión...",
            text: "Espera un momento.",
            allowOutsideClick: false,
            allowEscapeKey: false,
            showConfirmButton: false,
            didOpen: () => {
                Swal.showLoading();
            }
        });

        const respuesta = await fetch(API_URL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(credenciales)
        });

        const resultado = await respuesta.json();

        if (!respuesta.ok) {
            Swal.close();

            botonEnviar.disabled = false;

            await Toast.fire({
                icon: "error",
                title: "No pudimos iniciar sesión",
                text: "Verifica tu correo y contraseña."
            });

            return;
        }

        // Confirmar inicio de sesión
        Swal.close();

        await Toast.fire({
            icon: "success",
            title: "¡Inicio de sesión exitoso!",
            text: "Bienvenido a GameZone."
        });

        // Redirigir según el rol
        if (resultado.usuario.role === "admin") {
            window.location.href = "admin.html";
        } else {
            window.location.href = "profile.html";
        }

    } catch (error) {
        console.error("Error al iniciar sesión:", error);

        Swal.close();

        botonEnviar.disabled = false;

        await Toast.fire({
            icon: "error",
            title: "Error de conexión",
            text: "No pudimos conectar con el servidor. Inténtalo de nuevo."
        });
    }
});