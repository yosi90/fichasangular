// Después de compilar: la página del creador incrustado, la misma que `index.html` sin Yosiftadísticas.
import { readFileSync } from 'node:fs';
import { crearPaginaIncrustada } from './incrustado.mjs';

const raiz = new URL('../', import.meta.url);
crearPaginaIncrustada(new URL(`${JSON.parse(readFileSync(new URL('firebase.json', raiz), 'utf8')).hosting.public}/`, raiz));
