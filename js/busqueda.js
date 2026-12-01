
import { obtenerJuegos } from "./api.js";

const resultados = document.querySelector("#resultados");
const estado = document.querySelector("#estado-busqueda");
const plantilla = document.querySelector("#tpl-juego");

function mostrarJuegos(juegos) {
    resultados.replaceChildren();

    juegos.forEach((juego) => {
        const clon = plantilla.content.cloneNode(true);

        const enlace = clon.querySelector(".juego__enlace");
        enlace.href = `game.html?id=${juego.id}`;

        const imagen = clon.querySelector(".juego__imagen");
        imagen.src = `../${juego.imagen}`;
        imagen.alt = juego.nombre;

        clon.querySelector("h3").textContent = juego.nombre;
        clon.querySelector(".precio strong").textContent = `$${juego.precio.toFixed(2)}`;

        resultados.append(clon);
    });
}

async function cargarBusqueda() {
    const busqueda = new URLSearchParams(window.location.search).get("buscar");

    if (!busqueda) {
        estado.textContent = "Escribe el nombre de un juego para buscar.";
        return;
    }

    try {
        const juegos = await obtenerJuegos(
            `../api/juegos.php?buscar=${encodeURIComponent(busqueda)}`
        );

        if (!juegos.length) {
            estado.textContent = "No encontramos juegos con ese nombre.";
            return;
        }

        estado.textContent = "";
        mostrarJuegos(juegos);

    } catch (error) {
        console.error(error);
        estado.textContent = "No pudimos realizar la búsqueda.";
    }
}

cargarBusqueda();
