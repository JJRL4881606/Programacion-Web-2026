import Swal from "./lib/sweetalert2.esm.all.js";

const catalogo = document.querySelector("#catalogo");
const estado = document.querySelector("#estado-catalogo");
const plantilla = document.querySelector("#tpl-juego");

// Estados del catalogo
export function mostrarEstado(texto) {
    estado.textContent = texto;
    estado.hidden = texto === "";
    estado.classList.toggle("estado-carga", texto === "Cargando juegos…");
}

// Tarjetas
export function actualizarCorazon(boton, esFavorito) {
    boton.setAttribute("aria-pressed", String(esFavorito));
    boton.setAttribute(
        "aria-label",
        esFavorito ? "Quitar de favoritos" : "Agregar a favoritos"
    );
    boton.textContent = esFavorito ? "♥" : "♡";
}

function crearTarjeta(juego, esFavorito) {
    const clon = plantilla.content.cloneNode(true);

    clon.querySelector(".juego").dataset.id = juego.id;

    // el enlace lleva al juego en específico: game.html?id=3
    const enlace = clon.querySelector(".juego__enlace");
    enlace.setAttribute("href", `${enlace.getAttribute("href")}?id=${juego.id}`);

    const imagen = clon.querySelector(".juego__imagen");

    imagen.src = juego.imagen.startsWith("../")
        ? juego.imagen
        : `${window.location.pathname.includes("/pages/") ? "../" : ""}${juego.imagen}`;
    
    imagen.alt = juego.nombre;

    clon.querySelector("h3").textContent = juego.nombre;
    clon.querySelector(".precio strong").textContent = `$${juego.precio.toFixed(2)}`;

    const corazon = clon.querySelector(".favorito");
    corazon.setAttribute("aria-label", `Favorito: ${juego.nombre}`);
    actualizarCorazon(corazon, esFavorito);

    return clon;
}

export function renderJuegos(juegos, contenedor, favoritos = []) {
    contenedor.replaceChildren(
        ...juegos.map((juego) => crearTarjeta(juego, favoritos.indexOf(juego.id) !== -1))
    );
}

export function renderCatalogo(juegos, favoritos = []) {
    renderJuegos(juegos, catalogo, favoritos);
}

// Alertas (sweetalert2)
export function alertaFavoritoAgregado(nombre) {
    return Swal.fire({
        icon: "success",
        title: "Agregado a favoritos",
        text: nombre,
    });
}

export async function confirmarQuitarFavorito(nombre) {
    const resultado = await Swal.fire({
        icon: "question",
        title: "¿Quitar de favoritos?",
        text: nombre,
        showCancelButton: true,
        confirmButtonText: "Si, quitar",
        cancelButtonText: "Cancelar",
    });
    return resultado.isConfirmed;
}

export function alertaError(texto) {
    return Swal.fire({ icon: "error", title: "Algo salió mal", text: texto });
}

export function activarFavoritos(contenedor, favoritos, sesionIniciada, apiFavoritos) {
        contenedor.addEventListener("click", async (e) => {
        const boton = e.target.closest("[data-accion='favorito']");
        if (!boton) return;

        if (!sesionIniciada()) {
            alertaError("Inicia sesión para agregar juegos a favoritos.");
            return;
        }

        const tarjeta = boton.closest(".juego");
        const id = Number(tarjeta.dataset.id);
        const nombre = tarjeta.querySelector("h3").textContent;
        const i = favoritos.indexOf(id);

        try {
            if (i === -1) {
                const respuesta = await fetch(apiFavoritos, {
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

                const respuesta = await fetch(apiFavoritos, {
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

        } catch (error) {
            console.error(error);
            alertaError("No pudimos actualizar tus favoritos. Inténtalo de nuevo.");
        }
    });
}
