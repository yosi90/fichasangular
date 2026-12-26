// Después de compilar: la página del creador incrustado, la misma que `index.html` sin Yosiftadísticas.
import { readFileSync, writeFileSync } from 'node:fs';
import { PAGINA_INCRUSTADA, htmlIncrustado } from './incrustado.mjs';

const raiz = new URL('../', import.meta.url);
const publica = new URL(`${JSON.parse(readFileSync(new URL('firebase.json', raiz), 'utf8')).hosting.public}/`, raiz);
writeFileSync(new URL(`.${PAGINA_INCRUSTADA}`, publica), htmlIncrustado(readFileSync(new URL('index.html', publica), 'utf8')));
