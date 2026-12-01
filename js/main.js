
import { obtenerJuegos } from "./api.js";
import {
    mostrarEstado,
    renderCatalogo,
    actualizarCorazon,
    alertaFavoritoAgregado,
    confirmarQuitarFavorito,
    alertaError,
} from "./ui.js";

const catalogo = document.querySelector("#catalogo");
const API_FAVORITOS = "api/favoritos.php";

let favoritos = [];
let sesionIniciada = false;

// Obtener los favoritos del usuario
async function cargarFavoritos() {
    const respuesta = await fetch(API_FAVORITOS);

    if (respuesta.status === 401) {
        sesionIniciada = false;
        favoritos = [];
        return;
    }

    if (!respuesta.ok) {
        throw new Error("No se pudieron cargar los favoritos");
    }

    const resultado = await respuesta.json();
    favoritos = resultado.favoritos;
    sesionIniciada = true;
}

async function cargarCatalogo() {
    mostrarEstado("Cargando juegos…");

    try {
        await cargarFavoritos();

        const juegos = await obtenerJuegos("api/juegos.php");

        if (!juegos.length) {
            mostrarEstado("No hay juegos disponibles por ahora.");
            return;
        }

        mostrarEstado("");
        renderCatalogo(juegos, favoritos);

    } catch (err) {
        console.error(err);
        mostrarEstado("No pudimos cargar los juegos. Inténtalo de nuevo más tarde.");
        alertaError("No pudimos cargar el catálogo de juegos.");
    }
}

// Un solo listener en el contenedor
catalogo.addEventListener("click", async (e) => {
    const boton = e.target.closest("[data-accion='favorito']");
    if (!boton) return;

    if (!sesionIniciada) {
        alertaError("Inicia sesión para agregar juegos a favoritos.");
        return;
    }

    const tarjeta = boton.closest(".juego");
    const id = Number(tarjeta.dataset.id);
    const nombre = tarjeta.querySelector("h3").textContent;
    const i = favoritos.indexOf(id);

    try {
        if (i === -1) {
            const respuesta = await fetch(API_FAVORITOS, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ juego_id: id })
            });

            if (!respuesta.ok) {
                throw new Error("No se pudo agregar el favorito");
            }

            favoritos.push(id);
            actualizarCorazon(boton, true);
            alertaFavoritoAgregado(nombre);

        } else {
            const confirmado = await confirmarQuitarFavorito(nombre);
            if (!confirmado) return;

            const respuesta = await fetch(API_FAVORITOS, {
                method: "DELETE",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ juego_id: id })
            });

            if (!respuesta.ok) {
                throw new Error("No se pudo eliminar el favorito");
            }

            favoritos.splice(i, 1);
            actualizarCorazon(boton, false);
        }

    } catch (err) {
        console.error(err);
        alertaError("No pudimos actualizar tus favoritos. Inténtalo de nuevo.");
    }
});

cargarCatalogo();
