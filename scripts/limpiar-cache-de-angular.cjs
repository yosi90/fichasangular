// Angular guarda la caché de cada compilación en una carpeta por combinación de opciones y nunca borra las anteriores: en diciembre de 2026 llegó a 321 GB.
// Deja las usadas hace menos de una hora, que puede estar usándolas otra compilación, y hasta completar las cuatro más recientes. Nunca hace fallar la compilación.
const fs = require('fs');
const path = require('path');

const SE_QUEDAN = 4;
const UNA_HORA = 3600 * 1000;

/** La última vez que se escribió algo dentro. */
function ultimoUso(carpeta) {
    return fs.readdirSync(carpeta, { withFileTypes: true }).reduce((ultimo, hijo) => {
        const ruta = path.join(carpeta, hijo.name);
        return Math.max(ultimo, hijo.isDirectory() ? ultimoUso(ruta) : fs.statSync(ruta).mtimeMs);
    }, fs.statSync(carpeta).mtimeMs);
}

function limpiar(raiz = path.join(__dirname, '..', '.angular', 'cache'), ahora = Date.now()) {
    const borradas = [];
    try {
        const carpetas = fs.readdirSync(raiz, { withFileTypes: true }).filter((v) => v.isDirectory())
            .map((v) => path.join(raiz, v.name, 'angular-webpack')).filter((c) => fs.existsSync(c))
            .flatMap((c) => fs.readdirSync(c, { withFileTypes: true }).filter((h) => h.isDirectory()).map((h) => path.join(c, h.name)))
            .map((ruta) => ({ ruta, uso: ultimoUso(ruta) })).sort((a, b) => b.uso - a.uso);
        for (const { ruta } of carpetas.slice(SE_QUEDAN).filter(({ uso }) => ahora - uso > UNA_HORA)) {
            fs.rmSync(ruta, { recursive: true, force: true });
            borradas.push(path.basename(ruta));
        }
    } catch (error) {
        if (error.code !== 'ENOENT')
            console.warn(`No se ha podido limpiar la caché de Angular: ${error.message}`);
    }
    return borradas;
}

module.exports = { limpiar };

if (require.main === module) {
    const borradas = limpiar();
    if (borradas.length > 0)
        console.log(`Caché de Angular: borradas ${borradas.length} carpetas antiguas.`);
}
