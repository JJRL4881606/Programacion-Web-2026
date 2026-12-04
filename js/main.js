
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
    try {
        const respuestaSesion = await fetch("api/auth.php");
        sesionIniciada = respuestaSesion.ok;

        if (!sesionIniciada) {
            favoritos = [];
            return;
        }

        const respuesta = await fetch(API_FAVORITOS);

        if (!respuesta.ok) {
            console.error("No se pudieron cargar los favoritos");
            favoritos = [];
            return;
        }

        const resultado = await respuesta.json();

        if (!Array.isArray(resultado.favoritos)) {
            throw new Error("La respuesta de favoritos no es válida");
        }

        favoritos = resultado.favoritos.map(Number);

    } catch (error) {
        console.error("Error al cargar favoritos:", error);
        favoritos = [];
        sesionIniciada = false;
    }
}

async function cargarDestacado() {
    estadoDestacado.hidden = false;
    estadoDestacado.textContent = "Cargando juego destacado…";
    estadoDestacado.classList.add("estado-carga");

    try {
        const juego = await obtenerJuegos("api/juegos.php?destacado=1");

        if (!juego || !juego.id || !juego.nombre) {
            throw new Error("No hay un juego destacado válido");
        }

        const imagen = destacado.querySelector("[data-campo='imagen']");
        imagen.src = juego.imagen;
        imagen.alt = "";

        destacado.querySelector("[data-campo='titulo']").textContent = juego.nombre;

        destacado.querySelector("[data-campo='precio']").textContent =
            `$${Number(juego.precio).toFixed(2)} MXN`;

        destacado.querySelector("[data-campo='enlace']").href =
            `pages/game.html?id=${juego.id}`;

        const etiquetas = destacado.querySelector("[data-campo='categorias']");
        etiquetas.replaceChildren();

        const categorias = Array.isArray(juego.categorias)
            ? juego.categorias
            : [];

        categorias.forEach((categoria) => {
            const li = document.createElement("li");
            const enlace = document.createElement("a");

            enlace.href = `pages/category.html?id=${categoria.id}`;
            enlace.textContent = categoria.nombre;

            li.append(enlace);
            etiquetas.append(li);
        });

        destacado.hidden = false;
        estadoDestacado.textContent = "";
        estadoDestacado.classList.remove("estado-carga");
        estadoDestacado.hidden = true;

    } catch (error) {
        console.error("Error al cargar el juego destacado:", error);

        destacado.hidden = true;
        estadoDestacado.classList.remove("estado-carga");
        estadoDestacado.textContent = "No hay un juego destacado disponible.";
        estadoDestacado.hidden = false;
    }
}

async function cargarCatalogo() {
    mostrarEstado("Cargando juegos…");

    try {
        await cargarFavoritos();

        const juegos = await obtenerJuegos("api/juegos.php");

        if (!Array.isArray(juegos)) {
            throw new Error("La respuesta del catálogo no es válida");
        }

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