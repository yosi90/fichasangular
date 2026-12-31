// Después de `ng build --configuration production,qa-publicada`: la web de QA de `https://qa-rol.yosiftware.es`, lista para
// publicar. Deja en `dist/qa/` la página del creador incrustado, y en `dist/firebase.qa.json`, las mismas reglas de
// firebase.json con los servicios de QA y con quién enmarca el creador en QA. No lleva Firestore ni la RTDB: solo la web.
//   npx firebase-tools deploy --config dist/firebase.qa.json --project yosiftware-fichas-qa --only hosting
import { readFileSync, writeFileSync } from 'node:fs';
import { RUTA_INCRUSTADA, crearPaginaIncrustada, cspIncrustada, origenesDelMarco } from './incrustado.mjs';

const CSP = 'Content-Security-Policy';
const raiz = new URL('../', import.meta.url);
const { hosting } = JSON.parse(readFileSync(new URL('firebase.json', raiz), 'utf8'));

/** `https://fichas-api.yosiftware.es` → `https://qa-fichas-api.yosiftware.es`, y lo mismo con las cuentas y los WebSocket. */
const aQa = (csp) => csp.replace(/(https|wss):\/\/((?:cuentas|fichas)(?:-api|-ws)?\.yosiftware\.es)/g, '$1://qa-$2');

const general = hosting.headers.find((regla) => regla.source === '**');
const csp = aQa(general.headers.find((cabecera) => cabecera.key === CSP).value);
for (const regla of hosting.headers)
    for (const cabecera of regla.headers)
        if (cabecera.key === CSP)
            cabecera.value = regla.source === RUTA_INCRUSTADA ? cspIncrustada(csp, origenesDelMarco('environment.qa.ts')) : csp;
general.headers.push({ key: 'X-Robots-Tag', value: 'noindex, nofollow' });

crearPaginaIncrustada(new URL('dist/qa/', raiz));
writeFileSync(new URL('dist/firebase.qa.json', raiz), `${JSON.stringify({ hosting: { ...hosting, public: 'qa' } }, null, 2)}\n`);
