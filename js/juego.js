import { obtenerJuego } from "./api.js";
import { alertaError } from "./ui.js";

const main = document.querySelector("#contenido");
const estado = document.querySelector("#estado-juego");
const plantilla = document.querySelector("#tpl-detalle");

// "2011-11-18" -> "18/11/2011"
function formatearFecha(fecha) {
    if (!fecha) return "Por anunciar";
    const [anio, mes, dia] = fecha.split("-");
    return `${dia}/${mes}/${anio}`;
}

function pintarJuego(juego) {
    const clon = plantilla.content.cloneNode(true);

    // el título aparece dos veces (encabezado y tarjeta)
    clon.querySelectorAll("[data-campo='titulo']").forEach((el) => {
        el.textContent = juego.nombre;
    });

    // la ruta de la imagen es relativa a la raíz y esta página está en pages/
    const imagen = clon.querySelector("[data-campo='imagen']");
    imagen.src = `../${juego.imagen}`;
    imagen.alt = `Portada de ${juego.nombre}`;

    clon.querySelector("[data-campo='precio']").textContent = `$${juego.precio.toFixed(2)}`;
    clon.querySelector("[data-campo='descripcion']").textContent = juego.descripcion;
    clon.querySelector("[data-campo='desarrollador']").textContent = juego.desarrollador;
    clon.querySelector("[data-campo='lanzamiento']").textContent = formatearFecha(juego.lanzamiento);

    const etiquetas = clon.querySelector("[data-campo='categorias']");
    juego.categorias.forEach((categoria) => {
        const li = document.createElement("li");
        const enlace = document.createElement("a");
        enlace.href = `category.html?id=${categoria.id}`;
        enlace.textContent = categoria.nombre;
        li.append(enlace);
        etiquetas.append(li);
    });

    main.replaceChildren(clon);
    document.title = `${juego.nombre} - GameZone`;
}

async function cargarJuego() {
    // lee el ?id= de la dirección (game.html?id=3)
    const id = new URLSearchParams(window.location.search).get("id");

    if (!id) {
        estado.textContent = "No se indicó qué juego mostrar.";
        return;
    }

    estado.textContent = "Cargando juego…";

    try {
        const juego = await obtenerJuego(`../api/juegos.php?id=${id}`);
        pintarJuego(juego);
    } catch (err) {
        console.error(err);

        if (err.message === "404") {
            estado.textContent = "Ese juego no existe.";
        } else {
            estado.textContent = "No pudimos cargar el juego. Inténtalo de nuevo más tarde.";
            alertaError("No pudimos cargar el juego.");
        }
    }
}

cargarJuego();