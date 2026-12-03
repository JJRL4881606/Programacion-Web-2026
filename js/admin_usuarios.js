
import Swal from "./lib/sweetalert2.esm.all.js";
import { alertaError } from "./ui.js";

const API_USUARIOS = "../api/admin_usuarios.php";

const formUsuario = document.querySelector("#form-usuario-admin");
const tbodyUsuarios = document.querySelector("#tbody-usuarios");
const tituloFormulario = document.querySelector("#titulo-formulario-usuario");
const btnGuardar = document.querySelector("#btn-guardar-usuario");
const btnCancelar = document.querySelector("#btn-cancelar-usuario");
const inputPassword = document.querySelector("#password-admin");
const ayudaPassword = document.querySelector("#ayuda-password");

let usuarioEditando = null;
let usuarios = [];

async function cargarUsuarios() {
    try {
        const res = await fetch(API_USUARIOS);
        const datos = await res.json();

        if (!res.ok) {
            throw new Error(datos.error || "No se pudieron cargar los usuarios.");
        }

        usuarios = datos.usuarios;
        renderUsuarios();

    } catch (err) {
        console.error(err);
        alertaError(err.message);
    }
}

function renderUsuarios() {
    tbodyUsuarios.replaceChildren();

    if (usuarios.length === 0) {
        const fila = document.createElement("tr");
        const celda = document.createElement("td");

        celda.colSpan = 6;
        celda.textContent = "No hay usuarios registrados.";

        fila.append(celda);
        tbodyUsuarios.append(fila);
        return;
    }

    usuarios.forEach((usuario) => {
        const fila = document.createElement("tr");

        const datos = [
            usuario.id,
            usuario.username,
            usuario.email,
            usuario.role === "admin" ? "Administrador" : "Usuario",
            usuario.created_at || "Sin fecha"
        ];

        datos.forEach((dato) => {
            const celda = document.createElement("td");
            celda.textContent = dato;
            fila.append(celda);
        });

        const celdaAcciones = document.createElement("td");
        celdaAcciones.className = "acciones-tabla";

        const btnEditar = document.createElement("button");
        btnEditar.type = "button";
        btnEditar.className = "boton";
        btnEditar.textContent = "Editar";
        btnEditar.dataset.accion = "editar";

        const btnEliminar = document.createElement("button");
        btnEliminar.type = "button";
        btnEliminar.className = "boton boton--secundario";
        btnEliminar.textContent = "Eliminar";
        btnEliminar.dataset.accion = "eliminar";

        celdaAcciones.append(btnEditar, btnEliminar);
        fila.append(celdaAcciones);

        fila.dataset.id = usuario.id;
        tbodyUsuarios.append(fila);
    });
}

function prepararEdicion(usuario) {
    usuarioEditando = usuario.id;

    formUsuario.querySelector("#usuario-admin").value = usuario.username;
    formUsuario.querySelector("#correo-admin").value = usuario.email;
    formUsuario.querySelector("#nacimiento-admin").value = usuario.nacimiento;
    formUsuario.querySelector("#pais-admin").value = usuario.pais || "";
    formUsuario.querySelector("#sistema-admin").value = usuario.sistema_operativo || "";
    formUsuario.querySelector("#rol-admin").value = usuario.role;

    inputPassword.value = "";
    inputPassword.required = false;

    ayudaPassword.textContent = "Déjala vacía para conservar la contraseña actual.";

    tituloFormulario.textContent = "Editar usuario";
    btnGuardar.textContent = "Guardar cambios";
    btnCancelar.hidden = false;

    formUsuario.scrollIntoView({ behavior: "smooth" });
}

function cancelarEdicion() {
    usuarioEditando = null;
    formUsuario.reset();

    inputPassword.required = true;
    ayudaPassword.textContent = "Mínimo 8 caracteres.";

    tituloFormulario.textContent = "Registrar usuario";
    btnGuardar.textContent = "Registrar usuario";
    btnCancelar.hidden = true;
}

formUsuario.addEventListener("submit", async (e) => {
    e.preventDefault();

    const datos = {
        username: formUsuario.querySelector("#usuario-admin").value.trim(),
        email: formUsuario.querySelector("#correo-admin").value.trim(),
        password: inputPassword.value,
        nacimiento: formUsuario.querySelector("#nacimiento-admin").value,
        pais: formUsuario.querySelector("#pais-admin").value.trim(),
        sistema_operativo: formUsuario.querySelector("#sistema-admin").value,
        role: formUsuario.querySelector("#rol-admin").value
    };

    if (usuarioEditando !== null) {
        datos.id = usuarioEditando;
    }

    try {
        const res = await fetch(API_USUARIOS, {
            method: usuarioEditando !== null ? "PUT" : "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(datos)
        });

        const resultado = await res.json();

        if (!res.ok) {
            throw new Error(resultado.error || "No se pudo guardar el usuario.");
        }

        await Swal.fire({
            icon: "success",
            title: usuarioEditando !== null ? "Usuario actualizado" : "Usuario registrado",
            text: resultado.mensaje
        });

        cancelarEdicion();
        await cargarUsuarios();

    } catch (err) {
        alertaError(err.message);
    }
});

btnCancelar.addEventListener("click", cancelarEdicion);

tbodyUsuarios.addEventListener("click", async (e) => {
    const btn = e.target.closest("button[data-accion]");

    if (!btn) return;

    const fila = btn.closest("tr");
    const id = Number(fila.dataset.id);
    const usuario = usuarios.find((u) => Number(u.id) === id);

    if (!usuario) return;

    if (btn.dataset.accion === "editar") {
        prepararEdicion(usuario);
    }

    if (btn.dataset.accion === "eliminar") {
        const confirmacion = await Swal.fire({
            icon: "warning",
            title: "¿Eliminar usuario?",
            text: `Se eliminará la cuenta de ${usuario.username}. Esta acción no se puede deshacer.`,
            showCancelButton: true,
            confirmButtonText: "Sí, eliminar",
            cancelButtonText: "Cancelar"
        });

        if (!confirmacion.isConfirmed) return;

        try {
            const res = await fetch(API_USUARIOS, {
                method: "DELETE",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ id })
            });

            const resultado = await res.json();

            if (!res.ok) {
                throw new Error(resultado.error || "No se pudo eliminar el usuario.");
            }

            await Swal.fire({
                icon: "success",
                title: "Usuario eliminado",
                text: resultado.mensaje
            });

            await cargarUsuarios();

        } catch (err) {
            alertaError(err.message);
        }
    }
});

cargarUsuarios();
