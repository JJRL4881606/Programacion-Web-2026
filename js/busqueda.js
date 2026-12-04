import { obtenerJuegos } from "./api.js";
import { renderJuegos, activarFavoritos } from "./ui.js";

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

    favoritos = [];
    sesionIniciada = false;

    if (!busqueda) {
        mostrarEstado("Escribe el nombre de un juego para buscar.");
        return;
    }

    mostrarEstado("Buscando juegos…", true);

    try {
        const juegos = await obtenerJuegos(
            `../api/juegos.php?buscar=${encodeURIComponent(busqueda)}`
        );

        if (!Array.isArray(juegos)) {
            throw new Error("La respuesta de juegos no es válida");
        }

        try {
            const respuestaSesion = await fetch("../api/auth.php");
            sesionIniciada = respuestaSesion.ok;

            if (sesionIniciada) {
                const respuestaFavoritos = await fetch(API_FAVORITOS);

                if (respuestaFavoritos.ok) {
                    const resultado = await respuestaFavoritos.json();

                    if (Array.isArray(resultado.favoritos)) {
                        favoritos = resultado.favoritos.map(Number);
                    }
                }
            }
        } catch (error) {
            console.error("No se pudieron cargar los favoritos:", error);
        }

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