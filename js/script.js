import { guardar, leer } from "./storage.js";

// 1. menú hamburguesa
const btnMenu = document.querySelector("#btn-menu");
const menu = document.querySelector("#menu");
const fondoMenu = document.querySelector("#fondo-menu");

function marcarPaginaActual() {
    const paginaActual = window.location.pathname.endsWith("/")
        ? window.location.pathname + "index.html"
        : window.location.pathname;

    menu.querySelectorAll("a[href]").forEach(enlace => {
        const rutaEnlace = new URL(enlace.getAttribute("href"), window.location.href).pathname;

        if (rutaEnlace === paginaActual) {
            enlace.setAttribute("aria-current", "page");
        }
    });
}

marcarPaginaActual();

function abrirMenu() {
    menu.classList.add("abierto");
    fondoMenu.hidden = false;
    btnMenu.setAttribute("aria-expanded", "true");
}

function cerrarMenu() {
    menu.classList.remove("abierto");
    fondoMenu.hidden = true;
    btnMenu.setAttribute("aria-expanded", "false");
}

btnMenu.addEventListener("click", () => {
    if (menu.classList.contains("abierto")) {
        cerrarMenu();
    } else {
        abrirMenu();
    }
});

fondoMenu.addEventListener("click", cerrarMenu);

menu.addEventListener("click", (evento) => {
    if (evento.target.closest("a")) {
        cerrarMenu();
    }
});

document.addEventListener("keydown", (evento) => {
    if (evento.key === "Escape") {
        cerrarMenu();
    }
});

// 2. modo claro / oscuro
const btnTema = document.querySelector("#btn-tema");

// al cargar aplica la preferencia guardada (false si nunca eligió)
if (leer("invertido", false)) {
    document.body.classList.add("invertido");
}

btnTema.addEventListener("click", () => {
    document.body.classList.toggle("invertido");
    guardar("invertido", document.body.classList.contains("invertido"));
});

// 3. opciones de navegación según la sesión
const navCuenta = document.querySelector("#nav-cuenta");

const desdePages = window.location.pathname.includes("/pages/");
const ruta = desdePages ? "" : "pages/";
const assets = desdePages ? "../" : "";

async function actualizarSesion() {
    try {
        const respuesta = await fetch(new URL("../api/auth.php", import.meta.url));

        if (respuesta.ok) {
            const resultado = await respuesta.json();
            const usuario = resultado.usuario;
            const nombre = usuario.nombre;
            const menuPrincipal = document.querySelector("#menu");

            navCuenta.insertAdjacentHTML("afterbegin", `
                <div class="cuenta-menu">
                    <button type="button" class="btn-header" id="btn-cuenta" aria-expanded="false">
                        Hola, <span id="nombre-saludo"></span>!
                    </button>
                    <div class="cuenta-menu__opciones" id="opciones-cuenta" hidden>
                        <a href="${ruta}profile.html">
                            <img class="icono-header" src="${assets}assets/icons/icon-user.webp" alt="">
                            Mi cuenta
                        </a>
                        <button type="button" id="btn-cerrar-sesion">
                            <img class="icono-header" src="${assets}assets/icons/icon-logout.webp" alt="">
                            Cerrar sesión
                        </button>
                    </div>
                </div>
            `);

            document.querySelector("#nombre-saludo").textContent = usuario.nombre;

            const cuentaMenu = document.querySelector(".cuenta-menu");
            const btnCuenta = document.querySelector("#btn-cuenta");
            const opcionesCuenta = document.querySelector("#opciones-cuenta");

            function mostrarOpcionesCuenta() {
                opcionesCuenta.hidden = false;
                btnCuenta.setAttribute("aria-expanded", "true");
            }

            function ocultarOpcionesCuenta() {
                opcionesCuenta.hidden = true;
                btnCuenta.setAttribute("aria-expanded", "false");
            }

            cuentaMenu.addEventListener("mouseenter", mostrarOpcionesCuenta);
            cuentaMenu.addEventListener("mouseleave", ocultarOpcionesCuenta);

            btnCuenta.addEventListener("click", () => {
                if (opcionesCuenta.hidden) {
                    mostrarOpcionesCuenta();
                } else {
                    ocultarOpcionesCuenta();
                }
            });

            document.querySelector("#btn-cerrar-sesion").addEventListener("click", async () => {
                try {
                    const respuesta = await fetch(new URL("../api/auth.php", import.meta.url), {
                        method: "DELETE"
                    });

                    if (!respuesta.ok) throw new Error("No se pudo cerrar la sesión");

                    window.location.href = ruta + "login.html";
                } catch (error) {
                    console.error("Error al cerrar sesión:", error);
                    alert("No pudimos cerrar la sesión. Inténtalo de nuevo.");
                }
            });

            if (usuario?.role === "admin") {
                menuPrincipal.insertAdjacentHTML("beforeend", `
                    <a href="${ruta}admin.html">⚙ Admin</a>
                `);

                marcarPaginaActual();
            }

        } else {
            navCuenta.insertAdjacentHTML("afterbegin", `
                <a class="btn-header" href="${ruta}login.html">
                    <img class="icono-header" src="${assets}assets/icons/icon-login.webp" alt="">
                    Iniciar sesión
                </a>
            `);
        }

    } catch (error) {
        console.error("Error al consultar la sesión:", error);
        navCuenta.insertAdjacentHTML("afterbegin", `
            <a class="btn-header" href="${ruta}login.html">
                <img class="icono-header" src="${assets}assets/icons/icon-login.webp" alt="">
                Iniciar sesión
            </a>
        `);
    }
}

actualizarSesion();

// 4. Acceso a secciones que requieren sesión
document.addEventListener("click", async (evento) => {
    const enlace = evento.target.closest("a[href]");

    if (!enlace) return;

    const requiereSesion = /(?:favorites|cart|payment|library|admin|profile|confirmation)\.html/.test(enlace.getAttribute("href"));

    if (!requiereSesion) return;

    evento.preventDefault();

    const desdePages = window.location.pathname.includes("/pages/");
    const login = desdePages ? "login.html" : "pages/login.html";

    try {
        const respuesta = await fetch(new URL("../api/auth.php", import.meta.url));

        if (respuesta.ok) {
            window.location.href = enlace.href;
        } else {
            window.location.href = login;
        }
    } catch (error) {
        console.error("Error al comprobar la sesión:", error);
        window.location.href = login;
    }
}, true);