
// obtener el formulario
const formulario = document.getElementById("formLogin");

// direccion de la api
const API_URL = "../api/auth.php";

// mensaje general
const mensaje = document.getElementById("mensaje-login");

// escuchar el envio del formulario
formulario.addEventListener("submit", async function(event) {

    event.preventDefault();

    // limpiar errores anteriores
    document.getElementById("error-correo").textContent = "";
    document.getElementById("error-contrasenia").textContent = "";
    mensaje.textContent = "";

    // obtener los datos
    const datos = new FormData(formulario);

    const correo = datos.get("correo").trim();
    const password = datos.get("password");

    let hayError = false;

    // validar correo
    if (correo === "") {
        document.getElementById("error-correo").textContent = "Ingresa tu correo electrónico";
        hayError = true;
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) {
        document.getElementById("error-correo").textContent = "Ingresa un correo válido";
        hayError = true;
    }

    // validar contraseña
    if (password === "") {
        document.getElementById("error-contrasenia").textContent = "Ingresa tu contraseña";
        hayError = true;
    }

    if (hayError) {
        return;
    }

    // preparar los datos
    const credenciales = {
        correo: correo,
        password: password
    };

    try {
        // enviar credenciales a la api
        const respuesta = await fetch(API_URL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(credenciales)
        });

        const resultado = await respuesta.json();

        // comprobar respuesta
        if (!respuesta.ok) {
            mensaje.textContent = resultado.error || "No pudimos iniciar sesión";
            mensaje.style.color = "red";
            return;
        }

        // inicio de sesion exitoso
        mensaje.textContent = resultado.mensaje;
        mensaje.style.color = "green";

        // redirigir al perfil
        window.location.href = "profile.html";

    } catch (error) {
        console.error("Error al iniciar sesión:", error);

        mensaje.textContent = "No pudimos iniciar sesión. Inténtalo de nuevo más tarde.";
        mensaje.style.color = "red";
    }
});
