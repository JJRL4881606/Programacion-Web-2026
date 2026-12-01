
// dirección de la api
const API_URL = "../api/auth.php";

// elementos del perfil
const nombre = document.getElementById("nombre-usuario");
const correo = document.getElementById("correo-usuario");
const btnCerrarSesion = document.getElementById("btn-cerrar-sesion");

// obtener los datos del usuario
async function cargarPerfil() {

    try {
        const respuesta = await fetch(API_URL);
        const resultado = await respuesta.json();

        // si no hay sesióo, regresar al login
        if (respuesta.status === 401) {
            window.location.href = "login.html";
            return;
        }

        if (!respuesta.ok) {
            throw new Error(resultado.error);
        }

        // mostrar datos del usuario
        nombre.textContent = resultado.usuario.nombre;
        correo.textContent = resultado.usuario.correo;

    } catch (error) {
        console.error("Error al cargar el perfil:", error);
    }
}

// cerrar sesion
btnCerrarSesion.addEventListener("click", async function() {

    try {
        const respuesta = await fetch(API_URL, {
            method: "DELETE"
        });

        const resultado = await respuesta.json();

        if (!respuesta.ok) {
            throw new Error(resultado.error);
        }

        //regresar al inicio
        window.location.href = "login.html";

    } catch (error) {
        console.error("Error al cerrar sesión:", error);
        alert("No pudimos cerrar la sesión. Inténtalo de nuevo.");
    }
});

//cargar perfil al entrar
cargarPerfil();
