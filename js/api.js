// pide los juegos, si algo falla, lanza el error
export async function obtenerJuegos(url) {
    const res = await fetch(url);
    if (!res.ok) throw new Error(res.status);
    return await res.json();
}

// pide un solo juego. si no existe, lanza error 404
export async function obtenerJuego(url) {
    const res = await fetch(url);
    if (!res.ok) throw new Error(res.status);
    return await res.json();
}