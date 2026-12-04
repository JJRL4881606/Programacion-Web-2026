
const catalogo = document.querySelector("#catalogo");
const estado = document.querySelector("#estado-catalogo");
const plantilla = document.querySelector("#tpl-juego");

const API_BIBLIOTECA = "../api/biblioteca.php";

async function cargarBiblioteca() {
    estado.textContent = "Cargando biblioteca…";

    try {
        const respuesta = await fetch(API_BIBLIOTECA);

        if (respuesta.status === 401) {
            window.location.href = "login.html";
            return;
        }

        if (!respuesta.ok) {
            throw new Error("No se pudo cargar la biblioteca");
        }

        const resultado = await respuesta.json();

        if (!Array.isArray(resultado.juegos)) {
            throw new Error("La respuesta de la biblioteca no es válida");
        }

        const juegos = resultado.juegos;

        catalogo.replaceChildren();

        if (!juegos.length) {
            estado.textContent = "Todavía no tienes juegos en tu biblioteca.";
            return;
        }

        juegos.forEach(juego => {
            const tarjeta = plantilla.content.cloneNode(true);

            const enlace = tarjeta.querySelector(".juego__enlace");
            const imagen = tarjeta.querySelector(".juego__imagen");
            const nombre = tarjeta.querySelector("h3");

            enlace.href = `game.html?id=${juego.id}`;
            imagen.src = `../${juego.imagen}`;
            imagen.alt = "";
            nombre.textContent = juego.nombre;

            catalogo.appendChild(tarjeta);
        });

        estado.textContent = "";

    } catch (error) {
        console.error(error);
        estado.textContent = "No pudimos cargar tu biblioteca.";
    }
}

cargarBiblioteca();
