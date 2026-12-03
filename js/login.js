
const formulario = document.getElementById("formLogin");
const API_URL = "../api/auth.php";
const mensaje = document.getElementById("mensaje-login");

formulario.addEventListener("submit", async function(event) {
    event.preventDefault();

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

    const credenciales = {
        correo: correo,
        password: password
    };

    try {
        const respuesta = await fetch(API_URL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(credenciales)
        });

        const resultado = await respuesta.json();

        if (!respuesta.ok) {
            mensaje.textContent = "No pudimos iniciar sesión. Verifica tus datos o crea una cuenta si aún no tienes una.";
            mensaje.hidden = false;
            return;
        }

        // redirigir según el rol
        if (resultado.usuario.role === "admin") {
            window.location.href = "admin.html";
        } else {
            window.location.href = "profile.html";
        }

    } catch (error) {
        console.error("Error al iniciar sesión:", error);
        mensaje.textContent = "No pudimos conectar con el servidor. Inténtalo de nuevo.";
        mensaje.hidden = false;
    }
});