
const contenedor = document.querySelector("#categorias");
const estado = document.querySelector("#estado-categorias");
const plantilla = document.querySelector("#tpl-categoria");

async function cargarCategorias() {
    try {
        const respuesta = await fetch("../api/categorias.php");

        if (!respuesta.ok) {
            throw new Error("No se pudieron cargar las categorías");
        }

        const categorias = await respuesta.json();

        if (!categorias.length) {
            estado.textContent = "No hay categorías disponibles.";
            return;
        }

        categorias.forEach((categoria) => {
            const clon = plantilla.content.cloneNode(true);

            const enlace = clon.querySelector(".categoria__enlace");
            enlace.href = `category.html?id=${categoria.id}`;

            const imagen = clon.querySelector(".categoria__imagen");
            imagen.src = categoria.imagen.startsWith("../")
                ? categoria.imagen
                : `../${categoria.imagen}`;
            imagen.alt = categoria.nombre;

            clon.querySelector("h3").textContent = categoria.nombre;

            contenedor.append(clon);
        });

        estado.textContent = "";

    } catch (error) {
        console.error(error);
        estado.textContent = "No pudimos cargar las categorías.";
    }
}

cargarCategorias();
