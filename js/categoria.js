
import { obtenerJuegos, obtenerJuego } from "./api.js";
import { mostrarEstado, renderCatalogo } from "./ui.js";

const titulo = document.querySelector("#titulo-categoria");

async function cargarCategoria() {
    const id = new URLSearchParams(window.location.search).get("id");

    if (!id || !/^\d+$/.test(id) || Number(id) < 1) {
        titulo.textContent = "Categoría no válida";
        mostrarEstado("No se indicó una categoría válida.");
        return;
    }

    try {
        const categoria = await obtenerJuego(`../api/categorias.php?id=${id}`);

        titulo.textContent = categoria.nombre;
        document.title = `${categoria.nombre} - GameZone`;

        const juegos = await obtenerJuegos(`../api/juegos.php?categoria=${id}`);

        if (!juegos.length) {
            mostrarEstado("Todavía no hay juegos en esta categoría.");
            return;
        }

        mostrarEstado("");
        renderCatalogo(juegos, favoritos);

    } catch (error) {
        console.error(error);

        if (error.message === "404") {
            titulo.textContent = "Categoría no encontrada";
            mostrarEstado("Esta categoría no existe.");
        } else {
            mostrarEstado("No pudimos cargar los juegos de esta categoría.");
        }
    }
}

cargarCategoria();
