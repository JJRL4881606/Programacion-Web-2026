import Swal from "./lib/sweetalert2.esm.all.js";
import { alertaError } from "./ui.js";

const API_CARRITO = "../api/carrito.php";

const estadoEl = document.querySelector("#estado-carrito");
const contenedorEl = document.querySelector("#contenedor-carrito");
const listaEl = document.querySelector("#lista-carrito");
const cantidadEl = document.querySelector("#resumen-cantidad");
const subtotalEl = document.querySelector("#resumen-subtotal");
const resumenEl = document.querySelector(".resumen");
const btnPagar = document.querySelector("#btn-proceder-pago");
const plantilla = document.querySelector("#tpl-item-carrito");

let itemsCarrito = [];

function mostrarEstadoCarrito(texto) {
    estadoEl.textContent = texto;
    estadoEl.hidden = texto === "";
}

function renderizarCarrito(datos) {
    itemsCarrito = datos.items || [];

    if (!itemsCarrito.length) {
        contenedorEl.hidden = true;
        resumenEl.hidden = true;
        listaEl.replaceChildren();
        mostrarEstadoCarrito("Tu carrito está vacío. Explora el catálogo para agregar juegos.");
        return;
    }

    mostrarEstadoCarrito("");
    contenedorEl.hidden = false;
    resumenEl.hidden = false;

    const nodos = itemsCarrito.map((item) => {
        const clon = plantilla.content.cloneNode(true);
        const articulo = clon.querySelector(".producto");
        articulo.dataset.id = item.id;

        const enlace = clon.querySelector(".producto__enlace");
        enlace.href = `game.html?id=${item.id}`;

        const img = clon.querySelector(".producto__imagen");
        img.src = item.imagen.startsWith("../") ? item.imagen : `../${item.imagen}`;
        img.alt = item.nombre;

        clon.querySelector("h3").textContent = item.nombre;
        clon.querySelector(".precio strong").textContent = `$${Number(item.precio).toFixed(2)}`;

        const btnEliminar = clon.querySelector("[data-accion='eliminar']");
        btnEliminar.setAttribute("aria-label", `Eliminar ${item.nombre} del carrito`);

        return clon;
    });

    listaEl.replaceChildren(...nodos);
    cantidadEl.textContent = String(datos.cantidad);
    subtotalEl.textContent = `$${Number(datos.subtotal).toLocaleString("es-MX", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    })}`;
}

async function cargarCarrito() {
    mostrarEstadoCarrito("Cargando carrito…");

    try {
        const res = await fetch(API_CARRITO);

        if (res.status === 401) {
            window.location.href = "login.html";
            return;
        }

        if (!res.ok) {
            throw new Error("No se pudo cargar el carrito");
        }

        const datos = await res.json();
        renderizarCarrito(datos);

    } catch (err) {
        console.error(err);
        mostrarEstadoCarrito("No pudimos cargar tu carrito.");
        alertaError("No pudimos cargar los productos de tu carrito.");
    }
}

// Eliminar producto del carrito
listaEl.addEventListener("click", async (e) => {
    const boton = e.target.closest("[data-accion='eliminar']");
    if (!boton) return;

    const tarjeta = boton.closest(".producto");
    const id = Number(tarjeta.dataset.id);
    const nombre = tarjeta.querySelector("h3").textContent;

    const confirmacion = await Swal.fire({
        icon: "question",
        title: "¿Quitar del carrito?",
        text: nombre,
        showCancelButton: true,
        confirmButtonText: "Sí, quitar",
        cancelButtonText: "Cancelar",
    });

    if (!confirmacion.isConfirmed) return;

    try {
        const res = await fetch(API_CARRITO, {
            method: "DELETE",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ juego_id: id })
        });

        if (!res.ok) throw new Error("Error al eliminar");

        await cargarCarrito();

    } catch (err) {
        console.error(err);
        alertaError("No pudimos quitar el juego del carrito.");
    }
});

// Continuar al pago
btnPagar.addEventListener("click", () => {
    if (!itemsCarrito.length) return;
    window.location.href = "payment.html";
});

cargarCarrito();