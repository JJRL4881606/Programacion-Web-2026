
import { obtenerJuegos } from "./api.js";
import { renderJuegos } from "./ui.js";
import { activarFavoritos } from "./ui.js";

const resultados = document.querySelector("#resultados");
const estado = document.querySelector("#estado-busqueda");
const buscador = document.querySelector("#buscar");
const API_FAVORITOS = "../api/favoritos.php";

let favoritos = [];
let sesionIniciada = false;

function mostrarEstado(texto, cargando = false) {
    estado.textContent = texto;
    estado.hidden = texto === "";
    estado.classList.toggle("estado-carga", cargando);
}

async function cargarBusqueda() {
    const parametros = new URLSearchParams(window.location.search);
    const busqueda = (parametros.get("buscar") ?? "").trim();

    buscador.value = busqueda;
    resultados.replaceChildren();

    if (!busqueda) {
        mostrarEstado("Escribe el nombre de un juego para buscar.");
        return;
    }

    mostrarEstado("Buscando juegos…", true);

    try {
        const respuestaFavoritos = await fetch(API_FAVORITOS);

        if (respuestaFavoritos.ok) {
            const resultado = await respuestaFavoritos.json();
            favoritos.push(...resultado.favoritos.map(Number));
            sesionIniciada = true;
        }

        const juegos = await obtenerJuegos(
            `../api/juegos.php?buscar=${encodeURIComponent(busqueda)}`
        );

        if (!juegos.length) {
            mostrarEstado("No encontramos juegos con ese nombre.");
            return;
        }

        mostrarEstado("");
        renderJuegos(juegos, resultados, favoritos);

    } catch (error) {
        console.error(error);
        mostrarEstado("No pudimos realizar la búsqueda. Inténtalo de nuevo.");
    }
}

cargarBusqueda();
activarFavoritos(resultados, favoritos, () => sesionIniciada, API_FAVORITOS);