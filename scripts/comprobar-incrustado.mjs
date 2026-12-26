// Antes de compilar: en firebase.json, el creador incrustado solo lo enmarca quien dice `environment.ts`, y el resto de Rol,
// nadie; y se sirve su propia página, sin Yosiftadísticas. Firebase aplica la última cabecera que casa y la primera
// dirección: la suya va después de la general en `headers` y antes en `rewrites`.
import { readFileSync } from 'node:fs';
import { PAGINA_INCRUSTADA, RUTA_INCRUSTADA, cspIncrustada, htmlIncrustado, origenesDelMarco } from './incrustado.mjs';

const CSP = 'Content-Security-Policy';
const leer = (archivo) => readFileSync(new URL(`../${archivo}`, import.meta.url), 'utf8');
const { headers, rewrites } = JSON.parse(leer('firebase.json')).hosting;
const reglas = headers
    .map((regla) => ({ ruta: regla.source, csp: regla.headers.find((cabecera) => cabecera.key === CSP)?.value }))
    .filter((regla) => regla.csp);
const fallos = [];
const [general, incrustada] = reglas;
if (reglas.length !== 2 || general.ruta !== '**' || incrustada?.ruta !== RUTA_INCRUSTADA)
    fallos.push(`firebase.json tiene que llevar dos ${CSP}, en este orden: la de «**» y la de «${RUTA_INCRUSTADA}».`);
else {
    if (!general.csp.includes("frame-ancestors 'self'"))
        fallos.push('El resto de Rol no se puede enmarcar: la regla «**» lleva frame-ancestors \'self\'.');
    const esperada = cspIncrustada(general.csp, origenesDelMarco('environment.ts'));
    if (incrustada.csp !== esperada)
        fallos.push(`La ${CSP} de «${RUTA_INCRUSTADA}» no es la general con los orígenes de environment.ts. Tiene que ser:\n${esperada}`);
}
if (rewrites[0]?.source !== RUTA_INCRUSTADA || rewrites[0]?.destination !== PAGINA_INCRUSTADA)
    fallos.push(`La primera de «rewrites» de firebase.json tiene que llevar «${RUTA_INCRUSTADA}» a ${PAGINA_INCRUSTADA}.`);
try {
    htmlIncrustado(leer('src/index.html'));
} catch (error) {
    fallos.push(error.message);
}
if (fallos.length > 0) {
    console.error(fallos.join('\n'));
    process.exit(1);
}
