
import { obtenerJuegos } from "./api.js";
import {
    mostrarEstado,
    renderCatalogo,
    actualizarCorazon,
    confirmarQuitarFavorito,
    alertaError,
} from "./ui.js";

const catalogo = document.querySelector("#catalogo");
const API_FAVORITOS = "../api/favoritos.php";

let favoritos = [];
let juegos = [];

async function cargarFavoritos() {
    mostrarEstado("Cargando favoritos…");

    try {
        const respuesta = await fetch(API_FAVORITOS);

        if (respuesta.status === 401) {
            window.location.href = "login.html";
            return;
        }

        if (!respuesta.ok) {
            throw new Error("No se pudieron cargar los favoritos");
        }

        const resultado = await respuesta.json();

        if (!Array.isArray(resultado.favoritos)) {
            throw new Error("La respuesta de favoritos no es válida");
        }

        favoritos = resultado.favoritos.map(Number);

        if (!favoritos.length) {
            mostrarEstado("Todavía no tienes juegos en favoritos.");
            return;
        }
        
        juegos = await obtenerJuegos("../api/juegos.php");

        if (!Array.isArray(juegos)) {
            throw new Error("No se pudo obtener el catálogo de juegos");
        }

        const juegosFavoritos = juegos.filter(
            juego => favoritos.includes(Number(juego.id))
        );

        mostrarEstado("");

        renderCatalogo(juegosFavoritos, favoritos);

    } catch (error) {
        console.error(error);
        mostrarEstado("No pudimos cargar tus favoritos.");
        alertaError("No pudimos cargar tus favoritos.");
    }
}

catalogo.addEventListener("click", async (e) => {
    const boton = e.target.closest("[data-accion='favorito']");
    if (!boton) return;

    const tarjeta = boton.closest(".juego");
    const id = Number(tarjeta.dataset.id);
    const nombre = tarjeta.querySelector("h3").textContent;

    const confirmado = await confirmarQuitarFavorito(nombre);
    if (!confirmado) return;

    try {
        const respuesta = await fetch(API_FAVORITOS, {
            method: "DELETE",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ juego_id: id })
        });

        if (!respuesta.ok) {
            throw new Error("No se pudo eliminar el favorito");
        }

        favoritos = favoritos.filter(favorito => favorito !== id);

        const juegosFavoritos = juegos.filter(
            juego => favoritos.includes(Number(juego.id))
        );

        if (!favoritos.length) {
            catalogo.replaceChildren();
            mostrarEstado("Todavía no tienes juegos en favoritos.");
        } else {
            renderCatalogo(juegosFavoritos, favoritos);
        }

    } catch (error) {
        console.error(error);
        alertaError("No pudimos quitar el juego de favoritos.");
    }
});

cargarFavoritos();
