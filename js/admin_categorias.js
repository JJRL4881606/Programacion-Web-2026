
import Swal from "./lib/sweetalert2.esm.all.js";

const API_CATEGORIAS = "../api/admin_categorias.php";
const API_SUBIR_IMAGEN = "../api/subir_imagen_categoria.php";

const form = document.querySelector("#form-categoria-admin");
const inputNombre = document.querySelector("#nombre-categoria-admin");
const inputImagen = document.querySelector("#imagen-categoria-admin");
const vistaPrevia = document.querySelector("#vista-previa-categoria");
const imagenActualTexto = document.querySelector("#imagen-actual-categoria");
const tbody = document.querySelector("#tbody-categorias");
const titulo = document.querySelector("#titulo-formulario-categoria");
const btnGuardar = document.querySelector("#btn-guardar-categoria");
const btnCancelar = document.querySelector("#btn-cancelar-categoria");

let categoriaEditando = null;
let imagenActual = "";
let categorias = [];

async function cargarCategorias() {
    try {
        const respuesta = await fetch(API_CATEGORIAS);
        const datos = await respuesta.json();

        if (!respuesta.ok) {
            throw new Error(datos.error || "No se pudieron cargar las categorías");
        }

        categorias = datos.categorias;
        tbody.innerHTML = "";

        if (categorias.length === 0) {
            const fila = document.createElement("tr");
            const celda = document.createElement("td");
            celda.colSpan = 4;
            celda.textContent = "No hay categorías registradas";
            fila.appendChild(celda);
            tbody.appendChild(fila);
            return;
        }

        categorias.forEach(categoria => {
            const fila = document.createElement("tr");

            const celdaId = document.createElement("td");
            celdaId.textContent = categoria.id;

            const celdaImagen = document.createElement("td");
            const imagen = document.createElement("img");
            imagen.src = `../${categoria.image}`;
            imagen.alt = categoria.name;
            imagen.style.width = "65px";
            imagen.style.height = "45px";
            imagen.style.objectFit = "cover";
            imagen.style.borderRadius = "6px";
            celdaImagen.appendChild(imagen);

            const celdaNombre = document.createElement("td");
            celdaNombre.textContent = categoria.name;

            const celdaAcciones = document.createElement("td");

            const btnEditar = document.createElement("button");
            btnEditar.type = "button";
            btnEditar.className = "boton";
            btnEditar.textContent = "Editar";
            btnEditar.dataset.accion = "editar";
            btnEditar.dataset.id = categoria.id;

            const btnEliminar = document.createElement("button");
            btnEliminar.type = "button";
            btnEliminar.className = "boton boton--secundario";
            btnEliminar.textContent = "Eliminar";
            btnEliminar.dataset.accion = "eliminar";
            btnEliminar.dataset.id = categoria.id;

            celdaAcciones.append(btnEditar, btnEliminar);
            fila.append(celdaId, celdaImagen, celdaNombre, celdaAcciones);
            tbody.appendChild(fila);
        });

    } catch (error) {
        Swal.fire("Error", error.message, "error");
    }
}

function cancelarEdicion() {
    categoriaEditando = null;
    imagenActual = "";

    form.reset();
    inputImagen.required = true;
    vistaPrevia.src = "";
    vistaPrevia.hidden = true;
    imagenActualTexto.textContent = "";

    titulo.textContent = "Registrar categoría";
    btnGuardar.textContent = "Registrar categoría";
    btnCancelar.hidden = true;
}

inputImagen.addEventListener("change", () => {
    const archivo = inputImagen.files[0];

    if (!archivo) {
        return;
    }

    vistaPrevia.src = URL.createObjectURL(archivo);
    vistaPrevia.hidden = false;
    imagenActualTexto.textContent = "Nueva imagen seleccionada";
});

form.addEventListener("submit", async (e) => {
    e.preventDefault();

    try {
        const nombre = inputNombre.value.trim();
        const archivoImagen = inputImagen.files[0];

        const payload = {
            name: nombre,
            image: imagenActual
        };

        if (archivoImagen) {
            const formData = new FormData();
            formData.append("image", archivoImagen);

            const respuestaImagen = await fetch(API_SUBIR_IMAGEN, {
                method: "POST",
                body: formData
            });

            const datosImagen = await respuestaImagen.json();

            if (!respuestaImagen.ok) {
                throw new Error(datosImagen.error || "No se pudo subir la imagen");
            }

            payload.image = datosImagen.ruta;
        }

        const metodo = categoriaEditando ? "PUT" : "POST";

        if (categoriaEditando) {
            payload.id = categoriaEditando;
        }

        const respuesta = await fetch(API_CATEGORIAS, {
            method: metodo,
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(payload)
        });

        const datos = await respuesta.json();

        if (!respuesta.ok) {
            throw new Error(datos.error || "No se pudo guardar la categoría");
        }

        await Swal.fire("Correcto", datos.mensaje, "success");

        cancelarEdicion();
        cargarCategorias();

    } catch (error) {
        Swal.fire("Error", error.message, "error");
    }
});

btnCancelar.addEventListener("click", cancelarEdicion);

tbody.addEventListener("click", async (e) => {
    const boton = e.target.closest("button[data-accion]");

    if (!boton) {
        return;
    }

    const id = Number(boton.dataset.id);
    const categoria = categorias.find(cat => Number(cat.id) === id);

    if (!categoria) {
        return;
    }

    if (boton.dataset.accion === "editar") {
        categoriaEditando = id;
        imagenActual = categoria.image;

        inputNombre.value = categoria.name;
        inputImagen.required = false;

        vistaPrevia.src = `../${categoria.image}`;
        vistaPrevia.hidden = false;

        imagenActualTexto.textContent = "Imagen actual";

        titulo.textContent = "Editar categoría";
        btnGuardar.textContent = "Guardar cambios";
        btnCancelar.hidden = false;

        form.scrollIntoView({ behavior: "smooth" });
        return;
    }

    if (boton.dataset.accion === "eliminar") {
        const confirmacion = await Swal.fire({
            title: "¿Eliminar categoría?",
            text: `Se eliminará la categoría "${categoria.name}".`,
            icon: "warning",
            showCancelButton: true,
            confirmButtonText: "Eliminar",
            cancelButtonText: "Cancelar"
        });

        if (!confirmacion.isConfirmed) {
            return;
        }

        try {
            const respuesta = await fetch(API_CATEGORIAS, {
                method: "DELETE",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ id })
            });

            const datos = await respuesta.json();

            if (!respuesta.ok) {
                throw new Error(datos.error || "No se pudo eliminar la categoría");
            }

            await Swal.fire("Correcto", datos.mensaje, "success");
            cargarCategorias();

        } catch (error) {
            Swal.fire("Error", error.message, "error");
        }
    }
});

cargarCategorias();
