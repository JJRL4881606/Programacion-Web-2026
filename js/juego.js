
import Swal from "./lib/sweetalert2.esm.all.js";
import { obtenerJuego } from "./api.js";
import { alertaError } from "./ui.js";

const main = document.querySelector("#contenido");
const estado = document.querySelector("#estado-juego");
const plantilla = document.querySelector("#tpl-detalle");
const API_CARRITO = "../api/carrito.php";

// "2011-11-18" -> "18/11/2011"
function formatearFecha(fecha) {
    if (!fecha) return "Por anunciar";
    const [anio, mes, dia] = fecha.split("-");
    return `${dia}/${mes}/${anio}`;
}

async function agregarAlCarrito(juego) {
    try {
        const respuesta = await fetch(API_CARRITO, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ juego_id: Number(juego.id) })
        });

        if (respuesta.status === 401) {
            const irLogin = await Swal.fire({
                icon: "info",
                title: "Inicia sesión",
                text: "Necesitas una cuenta para agregar juegos al carrito.",
                showCancelButton: true,
                confirmButtonText: "Ir a iniciar sesión",
                cancelButtonText: "Cancelar"
            });

            if (irLogin.isConfirmed) {
                window.location.href = "login.html";
            }
            return;
        }

        const datos = await respuesta.json();

        if (!respuesta.ok) {
            alertaError(datos.error || "No se pudo agregar el juego al carrito.");
            return;
        }

        const decision = await Swal.fire({
            icon: "success",
            title: "Agregado al carrito",
            text: juego.nombre,
            showCancelButton: true,
            confirmButtonText: "Ir al carrito",
            cancelButtonText: "Seguir viendo"
        });

        if (decision.isConfirmed) {
            window.location.href = "cart.html";
        }
    } catch (err) {
        console.error(err);
        alertaError("Error de conexión al intentar agregar al carrito.");
    }
}

function pintarJuego(juego) {
    const clon = plantilla.content.cloneNode(true);

    // Título
    clon.querySelectorAll("[data-campo='titulo']").forEach((el) => {
        el.textContent = juego.nombre;
    });

    // Portada
    const imagen = clon.querySelector("[data-campo='imagen']");
    imagen.src = `../${juego.imagen}`;
    imagen.alt = `Portada de ${juego.nombre}`;

    // Precio
    clon.querySelector("[data-campo='precio']").textContent = `$${juego.precio.toFixed(2)}`;

    // Descripción y ficha técnica
    clon.querySelector("[data-campo='descripcion']").textContent = juego.descripcion;
    clon.querySelector("[data-campo='desarrollador']").textContent = juego.desarrollador;
    clon.querySelector("[data-campo='lanzamiento']").textContent = formatearFecha(juego.lanzamiento);

    // Modo de juego
    const modos = [];

    if (Number(juego.single_player)) modos.push("Un jugador");
    if (Number(juego.multiplayer)) modos.push("Multijugador");

    clon.querySelector("[data-campo='modo-juego']").textContent =
        modos.length ? modos.join(" / ") : "No especificado";

    // Plataformas
    const plataformas = Array.isArray(juego.plataformas) ? juego.plataformas : [];

    clon.querySelector("[data-campo='plataformas']").textContent =
        plataformas.length ? plataformas.join(", ") : "No especificadas";

    // Categorías
    const etiquetas = clon.querySelector("[data-campo='categorias']");

    const categorias = Array.isArray(juego.categorias) ? juego.categorias : [];

    categorias.forEach((categoria) => {
        const li = document.createElement("li");
        const enlace = document.createElement("a");

        enlace.href = `category.html?id=${categoria.id}`;
        enlace.textContent = categoria.nombre;

        li.append(enlace);
        etiquetas.append(li);
    });

    // Estado del botón del carrito
    const btnCarrito = clon.querySelector(".detalle__info .boton");

    if (Number(juego.en_biblioteca)) {
        btnCarrito.disabled = true;
        btnCarrito.textContent = "Ya está en tu biblioteca";
    } else if (Number(juego.en_carrito)) {
        btnCarrito.disabled = true;
        btnCarrito.textContent = "Ya está en tu carrito";
    } else {
        btnCarrito.addEventListener("click", () => agregarAlCarrito(juego));
    }

    main.replaceChildren(clon);
    document.title = `${juego.nombre} - GameZone`;
}

async function cargarJuego() {
    const id = new URLSearchParams(window.location.search).get("id");

    if (!id || !/^\d+$/.test(id) || Number(id) < 1) {
        estado.classList.remove("estado-carga");
        estado.textContent = "No se indicó un juego válido.";
        return;
    }

    estado.textContent = "Cargando juego…";

    try {
        const juego = await obtenerJuego(`../api/juegos.php?id=${id}`);
        pintarJuego(juego);
    } catch (err) {
        console.error(err);
        estado.classList.remove("estado-carga");

        if (err.message === "404") {
            estado.textContent = "Ese juego no existe.";
        } else {
            estado.textContent = "No pudimos cargar el juego. Inténtalo de nuevo más tarde.";
            alertaError("No pudimos cargar el juego.");
        }
    }
}

cargarJuego();
