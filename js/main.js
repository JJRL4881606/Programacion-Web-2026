
import { obtenerJuegos } from "./api.js";
import {
    mostrarEstado,
    renderCatalogo,
    activarFavoritos,
    alertaError,
} from "./ui.js";

const catalogo = document.querySelector("#catalogo");
const destacado = document.querySelector("#juego-destacado");
const estadoDestacado = document.querySelector("#estado-destacado");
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
    favoritos.push(...resultado.favoritos.map(Number));
    sesionIniciada = true;
}

async function cargarDestacado() {

    estadoDestacado.textContent = "Cargando juego destacado…";
    estadoDestacado.classList.add("estado-carga");

    try {
        const juego = await obtenerJuegos("api/juegos.php?destacado=1");

        destacado.querySelector("[data-campo='imagen']").src = juego.imagen;
        destacado.querySelector("[data-campo='imagen']").alt = `Portada de ${juego.nombre}`;

        destacado.querySelector("[data-campo='titulo']").textContent = juego.nombre;

        destacado.querySelector("[data-campo='precio']").textContent =
            `$${juego.precio.toFixed(2)} MXN`;

        destacado.querySelector("[data-campo='enlace']").href =
            `pages/game.html?id=${juego.id}`;

        const etiquetas = destacado.querySelector("[data-campo='categorias']");

        juego.categorias.forEach((categoria) => {
            const li = document.createElement("li");
            const enlace = document.createElement("a");

            enlace.href = `pages/category.html?id=${categoria.id}`;
            enlace.textContent = categoria.nombre;

            li.append(enlace);
            etiquetas.append(li);
        });

        estadoDestacado.textContent = "";
        estadoDestacado.classList.remove("estado-carga");
        estadoDestacado.hidden = true;

    } catch (err) {
        console.error(err);
        destacado.hidden = true;
        estadoDestacado.classList.remove("estado-carga");
        estadoDestacado.textContent = "No hay un juego destacado disponible.";
    }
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

activarFavoritos(catalogo, favoritos, () => sesionIniciada, API_FAVORITOS);

cargarDestacado();
cargarCatalogo();