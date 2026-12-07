
import Swal from "./lib/sweetalert2.esm.all.js";
import { alertaError } from "./ui.js";

const API_ADMIN = "../api/admin.php";

const estadoEl = document.querySelector("#estado-admin");
const panelEl = document.querySelector("#panel-admin");
const tbodyJuegos = document.querySelector("#tbody-juegos");
const contenedorCategorias = document.querySelector("#contenedor-categorias");
const contenedorPlataformas = document.querySelector("#contenedor-plataformas");
const formNuevo = document.querySelector("#form-nuevo-juego");
const tituloFormulario = document.querySelector("#titulo-formulario");
const btnGuardar = document.querySelector("#btn-guardar-juego");
const btnCancelar = document.querySelector("#btn-cancelar-edicion");

const inputImagen = document.querySelector("#cover_image");
const imagenActualEl = document.querySelector("#imagen-actual");
const vistaPrevia = document.querySelector("#vista-previa");
const API_SUBIR_IMAGEN = "../api/subir_imagen_juego.php";

let imagenActual = "";

let juegoEditando = null;

function renderOpciones(contenedor, opciones, nombre) {
    contenedor.replaceChildren(
        ...opciones.map((opcion) => {
            const label = document.createElement("label");
            label.className = "chip-check";

            const input = document.createElement("input");
            input.type = "checkbox";
            input.name = nombre;
            input.value = opcion.id;

            label.append(input, document.createTextNode(` ${opcion.name}`));
            return label;
        })
    );
}

function renderJuegos(juegos) {
    if (!juegos.length) {
        tbodyJuegos.innerHTML = `<tr><td colspan="6">No hay juegos registrados.</td></tr>`;
        return;
    }

    tbodyJuegos.innerHTML = juegos.map((j) => `
        <tr data-id="${j.id}">
            <td>${j.id}</td>
            <td>${j.title}</td>
            <td>${j.categories}</td>
            <td>${j.platforms || "Sin plataforma"}</td>
            <td>$${Number(j.price).toFixed(2)}</td>
            <td class="acciones-tabla">
                <button type="button" class="boton" data-accion="editar">
                    Editar
                </button>
                <button type="button" class="boton boton--secundario" data-accion="eliminar">
                    Eliminar
                </button>
            </td>
        </tr>
    `).join("");
}

function seleccionarOpciones(nombre, seleccionados) {
    document.querySelectorAll(`input[name="${nombre}"]`).forEach((input) => {
        input.checked = seleccionados.includes(Number(input.value));
    });
}

function prepararEdicion(juego) {
    juegoEditando = juego.id;

    formNuevo.querySelector("#title").value = juego.title || "";
    formNuevo.querySelector("#developer").value = juego.developer || "";
    formNuevo.querySelector("#price").value = juego.price;
    formNuevo.querySelector("#release_date").value = juego.release_date || "";

    imagenActual = juego.cover_image || "";
    inputImagen.required = false;

    imagenActualEl.textContent = "Portada actual:";
    vistaPrevia.src = `../${imagenActual}`;
    vistaPrevia.hidden = !imagenActual;

    formNuevo.querySelector("#description").value = juego.description || "";
    formNuevo.querySelector("#destacado").checked = Number(juego.destacado) === 1;
    formNuevo.querySelector("#single_player").checked = Number(juego.single_player) === 1;
    formNuevo.querySelector("#multiplayer").checked = Number(juego.multiplayer) === 1;

    seleccionarOpciones("categories", juego.category_ids || []);
    seleccionarOpciones("platforms", juego.platform_ids || []);

    tituloFormulario.textContent = "Editar videojuego";
    btnGuardar.textContent = "Guardar cambios";
    btnCancelar.hidden = false;

    formNuevo.scrollIntoView({ behavior: "smooth" });
}

function cancelarEdicion() {
    juegoEditando = null;
    formNuevo.reset();

    tituloFormulario.textContent = "Agregar nuevo videojuego";
    btnGuardar.textContent = "Guardar videojuego";
    btnCancelar.hidden = true;

    imagenActual = "";
    inputImagen.required = true;
    imagenActualEl.textContent = "";
    vistaPrevia.src = "";
    vistaPrevia.hidden = true;
}

inputImagen.addEventListener("change", () => {
    const archivo = inputImagen.files[0];

    if (archivo) {
        vistaPrevia.src = URL.createObjectURL(archivo);
        vistaPrevia.hidden = false;
        imagenActualEl.textContent = "Nueva portada seleccionada:";
    }
});

async function cargarPanel() {
    try {
        const res = await fetch(API_ADMIN);

        if (res.status === 401) {
            window.location.href = "login.html";
            return;
        }

        if (res.status === 403) {
            window.location.href = "profile.html";
            return;
        }

        if (!res.ok) throw new Error("Error al cargar panel");

        const datos = await res.json();

        renderOpciones(contenedorCategorias, datos.categorias || [], "categories");
        renderOpciones(contenedorPlataformas, datos.plataformas || [], "platforms");
        renderJuegos(datos.juegos || []);

        estadoEl.hidden = true;
        panelEl.hidden = false;

    } catch (err) {
        console.error(err);
        estadoEl.textContent = "No se pudo cargar el panel administrativo.";
        alertaError("Error al conectar con el servidor.");
    }
}

// Crear o editar juego
formNuevo.addEventListener("submit", async (e) => {
    e.preventDefault();

    const fd = new FormData(formNuevo);

    const payload = {
        title: fd.get("title").trim(),
        developer: fd.get("developer").trim(),
        price: Number(fd.get("price")),
        release_date: fd.get("release_date") || null,
        cover_image: imagenActual,
        description: fd.get("description").trim(),
        destacado: formNuevo.querySelector("#destacado").checked,
        single_player: formNuevo.querySelector("#single_player").checked,
        multiplayer: formNuevo.querySelector("#multiplayer").checked,
        categories: fd.getAll("categories").map(Number),
        platforms: fd.getAll("platforms").map(Number)
    };

    const archivoImagen = fd.get("cover_image");

    if (
        !payload.developer ||
        !payload.release_date ||

        //al crear un juego pide una imagen nueva
        // al editar, permite conservar la portada anterior
        ((!archivoImagen || archivoImagen.size === 0) && !payload.cover_image) ||

        !payload.description ||
        payload.categories.length === 0 ||
        payload.platforms.length === 0 ||
        (!payload.single_player && !payload.multiplayer)
    ) {
        alertaError("Completa todos los campos y selecciona al menos una categoría, plataforma y modo de juego.");
        return;
    }

    if (juegoEditando !== null) {
        payload.id = juegoEditando;
    }

    try {
        // Subir la imagen si se seleccionó una nueva
        if (archivoImagen && archivoImagen.size > 0) {
            const fdImagen = new FormData();
            fdImagen.append("cover_image", archivoImagen);

            const resImagen = await fetch(API_SUBIR_IMAGEN, {
                method: "POST",
                body: fdImagen
            });

            const dataImagen = await resImagen.json();

            if (!resImagen.ok) {
                throw new Error(dataImagen.error || "No se pudo subir la imagen");
            }

            payload.cover_image = dataImagen.ruta;
        }

        // Guardar los datos del juego
        const res = await fetch(API_ADMIN, {
            method: juegoEditando !== null ? "PUT" : "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        });

        const data = await res.json();

        if (!res.ok) throw new Error(data.error || "No se pudo guardar");

        await Swal.fire({
            icon: "success",
            title: juegoEditando !== null ? "Juego actualizado" : "Juego creado",
            text: data.mensaje
        });

        cancelarEdicion();
        await cargarPanel();

    } catch (err) {
        alertaError(err.message);
    }
});

// Cancelar edición
btnCancelar.addEventListener("click", cancelarEdicion);

// Editar o eliminar juego
tbodyJuegos.addEventListener("click", async (e) => {
    const btn = e.target.closest("button[data-accion]");
    if (!btn) return;

    const fila = btn.closest("tr");
    const id = Number(fila.dataset.id);
    const accion = btn.dataset.accion;

    if (accion === "editar") {
        try {
            const res = await fetch(`${API_ADMIN}?id=${id}`);
            const data = await res.json();

            if (!res.ok) throw new Error(data.error || "No se pudo consultar el juego");

            prepararEdicion(data.juego);
        } catch (err) {
            alertaError(err.message);
        }
    }

    if (accion === "eliminar") {
        const conf = await Swal.fire({
            icon: "warning",
            title: "¿Eliminar juego?",
            text: "Esta acción no se puede deshacer.",
            showCancelButton: true,
            confirmButtonText: "Sí, eliminar",
            cancelButtonText: "Cancelar"
        });

        if (!conf.isConfirmed) return;

        try {
            const res = await fetch(API_ADMIN, {
                method: "DELETE",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ id })
            });

            const data = await res.json();

            if (!res.ok) throw new Error(data.error || "No se pudo eliminar");

            await Swal.fire({
                icon: "success",
                title: "Juego eliminado",
                text: data.mensaje
            });

            await cargarPanel();

        } catch (err) {
            alertaError(err.message);
        }
    }
});

// Prueba de mínimo privilegio (DDL bloqueado)
const btnTestDdl = document.getElementById("btn-test-ddl");

if (btnTestDdl) {
    btnTestDdl.addEventListener("click", async () => {
        try {
            const res = await fetch(API_ADMIN, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ accion: "test_ddl" })
            });

            const data = await res.json();

            Swal.fire({
                icon: data.bloqueado ? "success" : "warning",
                title: data.bloqueado ? "Mínimo privilegio activo" : "Permisos excesivos",
                text: data.mensaje
            });
        } catch (err) {
            alertaError("No se pudo ejecutar la prueba DDL.");
        }
    });
}

cargarPanel();