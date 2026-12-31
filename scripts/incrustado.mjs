// La página y la cabecera Content-Security-Policy del creador incrustado (docs/publica/CREADOR_INCRUSTADO.md): las de
// siempre, con quién lo puede enmarcar y sin Yosiftadísticas (estadisticas-kit/IMPLANTACION.md, punto 3: lo incrustado no
// se mide). Quién puede sale de un solo sitio, `creadorIncrustado.origenes` de `src/environments/`: lo usan la web, el
// servidor de QA y firebase.json.
import { readFileSync, writeFileSync } from 'node:fs';

export const RUTA_INCRUSTADA = '/incrustado/nuevo-personaje';
/** El documento que se sirve en esa ruta: lo crea `npm run build` a partir de `index.html`. */
export const PAGINA_INCRUSTADA = '/incrustado.html';
const ESTADISTICAS = 'https://estadisticas.yosiftware.es';

/** Los orígenes de un entorno (`environment.ts`, `environment.qa.ts`). */
export function origenesDelMarco(archivo) {
    const codigo = readFileSync(new URL(`../src/environments/${archivo}`, import.meta.url), 'utf8');
    const lista = /creadorIncrustado:\s*\{\s*origenes:\s*\[([^\]]*)\]/.exec(codigo)?.[1] ?? '';
    const origenes = [...lista.matchAll(/'([^']+)'/g)].map((uno) => uno[1]);
    if (origenes.length < 1)
        throw new Error(`${archivo} no dice quién puede enmarcar el creador (creadorIncrustado.origenes).`);
    return origenes;
}

/** `index.html` sin el script de Yosiftadísticas. */
export function htmlIncrustado(html) {
    const sinEl = html.replace(new RegExp(`\\s*<script[^>]*src="${ESTADISTICAS}/s\\.js"[^>]*></script>`), '');
    if (sinEl === html || sinEl.includes(ESTADISTICAS))
        throw new Error('index.html ya no lleva el script de Yosiftadísticas como se esperaba (una sola vez).');
    return sinEl;
}

/** Deja en `carpeta` (la URL de lo compilado) la página incrustada, sacada de su `index.html`. */
export function crearPaginaIncrustada(carpeta) {
    writeFileSync(new URL(`.${PAGINA_INCRUSTADA}`, carpeta), htmlIncrustado(readFileSync(new URL('index.html', carpeta), 'utf8')));
}

export function cspIncrustada(csp, origenes) {
    return csp.split(';').map((directiva) => directiva.trim()).filter(Boolean)
        .map((directiva) => directiva.startsWith('frame-ancestors ')
            ? `frame-ancestors ${origenes.join(' ')}`
            : directiva.split(' ').filter((valor) => valor !== ESTADISTICAS).join(' '))
        .join('; ');
}
