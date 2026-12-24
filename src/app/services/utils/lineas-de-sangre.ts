import { unirLista } from 'src/app/components/detalles/ficha/ficha';
import { LineaDeSangreCatalogo, LineaDeSangreFicha, LineaDeSangreRasgo, RasgoDeLineaCatalogo } from 'src/app/interfaces/linea-de-sangre';
import { RacialDetalle } from 'src/app/interfaces/racial';
import { ClaseConNivel, ClaseConTabla, esClaseDeLinea } from 'src/app/services/utils/clase-niveles';
import { toInt } from 'src/app/services/utils/normalizacion';
import { compararTexto } from 'src/app/services/utils/orden-texto';

/**
 * Las líneas de sangre (*Arcanos desenterrados*, págs. 19-31; `docs/publica/LINEAS_DE_SANGRE_FRONT.md`), con la misma regla
 * que la API (`utils/lineas_de_sangre.py`) y los mismos casos en sus pruebas.
 *
 * - El **nivel de la línea** es el NEP sin sus niveles de línea: con él llegan sus rasgos y se miran los plazos.
 * - El **plazo** de cada nivel de línea es el nivel antes del que hay que tenerlo. Llegan los rasgos hasta uno menos que
 *   el primer plazo que falta (`alcance`); al llegar a él, además, gana un 20 % menos de PX, una sola vez.
 * - Un nivel de línea cuenta para el NEP, los rangos máximos y el nivel de lanzador, manifestador, moldeador y de la
 *   mascota; no da DG ni cuenta para las dotes, los aumentos ni la multiclase.
 *
 * Qué rasgo es una línea y qué clase da sus niveles lo dicen los datos (`Linea_de_sangre`), nunca un nombre ni un id.
 */

/** Lo que deja de ganar de PX quien va fuera de plazo (por ciento). */
export const PENALIZACION_DE_LINEA = 20;

/** El `Origen` del rasgo que es la línea: no es de su raza. */
export const ORIGEN_LINEA_DE_SANGRE = 'Línea de sangre';

/** Los niveles de cada clase del personaje, por su id. */
export type NivelesPorClase = Readonly<Record<number, number>>;

export function nivelDeLaLinea(nep: number, nivelesDeLinea: number): number {
    return Math.max(0, toInt(nep) - Math.max(0, toInt(nivelesDeLinea)));
}

/** El nivel de la línea antes del que hay que tener el siguiente de sus niveles; `null` si ya los tiene todos. */
export function proximoPlazo(plazos: readonly number[] | null | undefined, nivelesDeLinea: number): number | null {
    return (plazos ?? [])[Math.max(0, toInt(nivelesDeLinea))] ?? null;
}

export function fueraDePlazo(plazos: readonly number[] | null | undefined, nep: number, nivelesDeLinea: number): boolean {
    const plazo = proximoPlazo(plazos, nivelesDeLinea);
    return plazo !== null && nivelDeLaLinea(nep, nivelesDeLinea) >= plazo;
}

/** Hasta qué nivel tiene los rasgos de su línea. */
export function alcanceDeLaLinea(plazos: readonly number[] | null | undefined, nep: number, nivelesDeLinea: number): number {
    const nivel = nivelDeLaLinea(nep, nivelesDeLinea);
    const plazo = proximoPlazo(plazos, nivelesDeLinea);
    return plazo === null ? nivel : Math.min(nivel, plazo - 1);
}

/** Los niveles que tiene de la clase de esa línea. */
function nivelesDe(linea: LineaDeSangreRasgo, clases: NivelesPorClase | null | undefined): number {
    return toInt(clases?.[toInt(linea.Clase?.Id)]);
}

/** El `alcanceDeLaLinea` de un rasgo; 0 si no es una línea de sangre. */
export function alcanceDelRasgo(racial: RacialDetalle | null | undefined, nep: number, clases: NivelesPorClase | null | undefined): number {
    const linea = racial?.Linea_de_sangre;
    return linea ? alcanceDeLaLinea(linea.Plazos, nep, nivelesDe(linea, clases)) : 0;
}

/** El rasgo que es la línea de sangre del personaje, o `null`. */
export function rasgoDeLinea(raciales: readonly (RacialDetalle | null | undefined)[] | null | undefined): RacialDetalle | null {
    return (raciales ?? []).find((racial) => !!racial?.Linea_de_sangre) ?? null;
}

/** El estado de la línea del personaje con ese NEP y esas clases, como `lineaDeSangre` de la ficha; `null` sin línea. */
export function estadoDeLaLinea(raciales: readonly (RacialDetalle | null | undefined)[] | null | undefined, nep: number,
    clases: NivelesPorClase | null | undefined): LineaDeSangreFicha | null {
    const racial = rasgoDeLinea(raciales);
    const linea = racial?.Linea_de_sangre;
    if (!racial || !linea)
        return null;
    const niveles = nivelesDe(linea, clases);
    const tarde = fueraDePlazo(linea.Plazos, nep, niveles);
    return {
        id: toInt(racial.Id),
        nombre: racial.Nombre,
        origen: linea.Origen,
        fuerza: linea.Fuerza,
        clase: { id: toInt(linea.Clase.Id), nombre: linea.Clase.Nombre },
        niveles,
        nivelesMaximos: linea.Plazos.length,
        nivel: nivelDeLaLinea(nep, niveles),
        alcance: alcanceDeLaLinea(linea.Plazos, nep, niveles),
        proximoPlazo: proximoPlazo(linea.Plazos, niveles),
        fueraDePlazo: tarde,
        penalizacionPx: tarde ? PENALIZACION_DE_LINEA : 0,
    };
}

/** Cuántos de los niveles de esas clases son de una línea de sangre. */
export function nivelesDeLinea(clases: readonly ClaseConNivel[] | null | undefined): number {
    return (clases ?? []).reduce((total, { clase, nivel }) => total + (esClaseDeLinea(clase) ? Math.max(0, toInt(nivel)) : 0), 0);
}

/**
 * Por qué el personaje no puede tomar ahora un nivel de esa clase por las reglas de su línea de sangre; `null` si puede (o
 * si no es una clase de línea). `dgs`: los DG que ya tiene de su raza (los que no cambia por su primer nivel de clase) y de
 * sus demás clases.
 */
export function motivoClaseDeLinea(clase: (ClaseConTabla & { Id?: number; Nombre?: string; }) | null | undefined,
    linea: RacialDetalle | null | undefined, dgs: number): string | null {
    if (!esClaseDeLinea(clase))
        return null;
    if (!linea?.Linea_de_sangre)
        return 'Solo la toma quien tiene una línea de sangre.';
    if (!esLaClaseDeLaLinea(clase, linea))
        return `Los niveles de «${linea.Nombre}» son de la clase «${linea.Linea_de_sangre.Clase.Nombre}».`;
    return toInt(dgs) < 1 ? 'El primer nivel no puede ser de su línea de sangre: no da ningún DG.' : null;
}

/** Si esa clase es la de los niveles de esa línea. */
export function esLaClaseDeLaLinea(clase: { Id?: number; } | null | undefined, linea: RacialDetalle | null | undefined): boolean {
    const id = toInt(linea?.Linea_de_sangre?.Clase?.Id);
    return id > 0 && toInt(clase?.Id) === id;
}

/** «menor», «intermedia», «mayor», en el orden en que se enseñan (el de sus niveles). */
export function porFuerza(a: Pick<LineaDeSangreRasgo, 'Plazos'>, b: Pick<LineaDeSangreRasgo, 'Plazos'>): number {
    return a.Plazos.length - b.Plazos.length;
}

/** «1 nivel de su clase, antes del nivel 12» o «3 niveles de su clase, antes de los niveles 3, 6 y 12». */
export function textoPlazos(plazos: readonly number[] | null | undefined): string {
    const lista = (plazos ?? []).map(String);
    if (lista.length < 2)
        return lista.length < 1 ? '' : `1 nivel de su clase, antes del nivel ${lista[0]}`;
    return `${lista.length} niveles de su clase, antes de los niveles ${unirLista(lista, 'y')}`;
}

/** «nivel 5, con 1 de sus 3 niveles». */
export function textoNivelDeLinea(linea: LineaDeSangreFicha): string {
    return `nivel ${linea.nivel}, con ${linea.niveles} de ${linea.nivelesMaximos === 1 ? 'su nivel' : `sus ${linea.nivelesMaximos} niveles`}`;
}

/** Lo siguiente que le toca a su línea: «Toma su 2.º nivel de línea antes del nivel 6.»; `''` si ya los tiene todos. */
export function textoProximoPlazo(linea: LineaDeSangreFicha | null | undefined): string {
    if (!linea || linea.proximoPlazo === null)
        return '';
    const cual = `${linea.niveles + 1}.º nivel de «${linea.clase.nombre}»`;
    return linea.fueraDePlazo
        ? `Le falta el ${cual}: no gana más rasgos de su línea y gana un ${linea.penalizacionPx} % menos de PX hasta tomarlo.`
        : `Toma el ${cual} antes del nivel ${linea.proximoPlazo}.`;
}

/** Los rasgos de un nivel de la línea: cada uno que gana y cada elección entre varios. */
export interface FilaDeRasgosDeLinea {
    nivel: number;
    grupos: { eleccion: boolean; rasgos: RasgoDeLineaCatalogo[]; }[];
}

export function filasDeRasgosDeLinea(niveles: LineaDeSangreCatalogo['Rasgos'] | null | undefined): FilaDeRasgosDeLinea[] {
    return (niveles ?? []).map(({ Nivel, Rasgos }) => {
        const elecciones = new Map<number, RasgoDeLineaCatalogo[]>();
        const grupos: FilaDeRasgosDeLinea['grupos'] = [];
        Rasgos.forEach((rasgo) => {
            const suyos = rasgo.Alternativa ? elecciones.get(rasgo.Alternativa) : undefined;
            if (suyos) {
                suyos.push(rasgo);
                return;
            }
            const rasgos = [rasgo];
            if (rasgo.Alternativa)
                elecciones.set(rasgo.Alternativa, rasgos);
            grupos.push({ eleccion: !!rasgo.Alternativa, rasgos });
        });
        return { nivel: Nivel, grupos };
    });
}

/** Si la campaña deja crear personajes con una línea de sangre (sin campaña o sin el dato, sí). */
export function permiteLineasDeSangre(politica: { permitirLineasDeSangre?: boolean | null; } | null | undefined): boolean {
    return politica?.permitirLineasDeSangre !== false;
}

/** Lo que da un rasgo que es una línea en cada nivel, de su progresión: como `Rasgos` del catálogo. */
export function rasgosPorNivelDeLinea(racial: RacialDetalle | null | undefined): LineaDeSangreCatalogo['Rasgos'] {
    const niveles = new Map<number, RasgoDeLineaCatalogo[]>();
    (racial?.Progresion ?? []).forEach((fila) => {
        if (fila.Medida !== 'linea' || !fila.Gana)
            return;
        niveles.set(fila.Desde, [...(niveles.get(fila.Desde) ?? []), {
            Id: toInt(fila.Gana.Id),
            Nombre: fila.Gana.Nombre,
            Sustituye: fila.Sustituye,
            Alternativa: toInt(fila.Alternativa) || null,
            Condicion: fila.Condicion ?? null,
        }]);
    });
    return [...niveles.entries()].sort(([a], [b]) => a - b).map(([Nivel, Rasgos]) => ({ Nivel, Rasgos }));
}

/** «Titán (mayor)»: una línea en la lista en la que se elige. */
export function nombreCortoDeLinea(linea: Pick<LineaDeSangreRasgo, 'Origen' | 'Fuerza'>): string {
    return `${linea.Origen} (${linea.Fuerza})`;
}

/** Por su origen y, las de uno mismo, de la menor a la mayor. */
export function porOrigenYFuerza(a: LineaDeSangreRasgo, b: LineaDeSangreRasgo): number {
    return compararTexto(a.Origen, b.Origen) || porFuerza(a, b);
}

/** El nombre de un rasgo dentro de su línea, sin el «(línea de sangre)» que lo distingue en el catálogo. */
export function nombreEnSuLinea(nombre: string): string {
    return nombre.replace(/ \(línea de sangre\)$/i, '');
}
