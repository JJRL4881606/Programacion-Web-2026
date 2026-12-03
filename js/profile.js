
const API_PERFIL = "../api/perfil.php";

const nombre = document.getElementById("nombre-usuario");
const correo = document.getElementById("correo-usuario");
const nacimiento = document.getElementById("fecha-nacimiento");
const pais = document.getElementById("pais");
const sistemaOperativo = document.getElementById("sistema-operativo");

async function cargarPerfil() {
    try {
        const respuesta = await fetch(API_PERFIL);
        const resultado = await respuesta.json();

        if (respuesta.status === 401) {
            window.location.href = "login.html";
            return;
        }

        if (!respuesta.ok) {
            throw new Error(resultado.error || "No se pudieron cargar los datos");
        }

        const usuario = resultado.usuario;

        nombre.textContent = usuario.nombre;
        correo.textContent = usuario.correo;
        nacimiento.textContent = usuario.nacimiento || "No especificado";
        pais.textContent = usuario.pais || "No especificado";
        sistemaOperativo.textContent = usuario.sistema_operativo || "No especificado";

    } catch (error) {
        console.error("Error al cargar el perfil:", error);
        alert("No se pudieron cargar los datos de tu cuenta. Inténtalo de nuevo.");
    }
}

cargarPerfil();
