import { unirLista } from 'src/app/components/detalles/ficha/ficha';
import { Clase, ClaseEspecialMascota, ClaseEspecialNivel } from 'src/app/interfaces/clase';
import { Dote } from 'src/app/interfaces/dote';
import { Id_nombre } from 'src/app/interfaces/genericas';
import { ManualCitado } from 'src/app/interfaces/manual';
import {
    EspecialContextualMonstruo,
    MascotaAptitudNivel,
    MonstruoDetalle,
    MonstruoNivelClase,
    MonstruoOrigenRef,
    PersonajeRefMonstruo,
} from 'src/app/interfaces/monstruo';
import { Personaje } from 'src/app/interfaces/personaje';
import { TipoDeMascota } from 'src/app/interfaces/sesiones';
import { textoConSigno } from 'src/app/services/utils/equipo-texto';
import { nivelesDeLinea } from 'src/app/services/utils/lineas-de-sangre';
import { normalizeManualOpcional } from 'src/app/services/utils/manual-mapper';
import { idsUnicosOrdenados, normalizarTexto, primerEntero, toBoolean, toInt, toNumber } from 'src/app/services/utils/normalizacion';
import { doteDeNivelClase, idPlantillaDeNivel } from 'src/app/services/utils/nivel-clase-monstruo';
import { detalleConSustituciones, NivelSustitucionTomado, sustitucionesDeLaClase } from 'src/app/services/utils/niveles-sustitucion';
import { compararTexto, porNombre } from 'src/app/services/utils/orden-texto';

/*
 * Lo común de las mascotas, el compañero animal (`companero-reglas.ts`) y el familiar (`familiar-reglas.ts`), de los datos
 * (contrato: `docs/publica/endpoints/catalogos.md`, «El compañero animal, de los datos» y «El familiar, de los datos»; la
 * API lo comprueba al guardar con las mismas reglas, `utils/mascotas.py`). Sin ids ni nombres fijos:
 * - **las fuentes**: las clases del personaje cuya tabla da una aptitud con `Otorga_companero` u `Otorga_familiar`, desde
 *   el nivel en que la da y, en un grupo opcional, solo si la eligió; cada una aporta máx(0, ⌊nivel / `Divisor`⌋ +
 *   `Ajuste`) de su `Mascota` y elige de la lista de `Mascota.Lista`. **El nivel efectivo** es la suma. La tabla va con
 *   sus niveles de sustitución (R8, tanda 1b; catalogos.md, «Las mascotas de los niveles de sustitución»): sin lo que
 *   quitan (el explorador kóbold no gana el compañero animal de 4.º) y con lo que dan (su comadreja terrible);
 * - **el cupo**: una mascota de cada clase por personaje, aunque la den varias clases;
 * - **la lista**: las filas de `Niveles_clase` de esas listas con la plantilla de la mascota, la dote que la abre, el
 *   nivel mínimo y, si la fila lo pide, el ataque base del personaje (`resolverFilaMascota`), y el catálogo de la creación, una entrada por monstruo y plantilla con las filas
 *   de esa mascota (`Mascota` de cada fila: `filasPorPlantilla`). Una fila con `Especial` solo vale si el personaje tiene
 *   esa aptitud, y la fuente con `Mascota.Solo_lista_propia` solo elige de las de su aptitud (`esFilaDeSusListas`);
 * - **lo que da cada nivel** (`mascota_aptitudes`): al amo, a la mascota o a los dos (`aptitudesMascotaDelNivel`), sin las
 *   filas que excluye una aptitud del personaje (`Sin_aptitudes_de_mascota`: el explorador gnomo no comparte conjuros con
 *   su compañero; `filasExcluidasDeLaMascota`), y la fila de una tabla por nivel (`filaDelNivel`).
 */

/**
 * Lo que dicen la ficha y la hoja de una mascota inactiva (`Inactiva`, contrato: `personajes.md`, «La mascota inactiva, y
 * la mascota en los cambios de la ficha»): la ficha no trae el motivo, que sí dice «Lo que cambia» de la vía que la deja así.
 */
export const NOTA_MASCOTA_INACTIVA = 'inactivo hasta que vuelva a cumplir lo que pide su fila';
export const AYUDA_MASCOTA_INACTIVA = 'No cumple lo que pide su fila de la lista (el nivel efectivo, la clase que la da, la dote que la abre o el ataque base de su amo): vale la criatura tal cual, sin lo que le da el nivel de su amo, y el amo pierde lo que le daba. Vuelve a estar activo, sin ceremonia, cuando vuelva a cumplir.';

/** La columna de `Especial` que dice que una aptitud da cada mascota (el nombre de la columna del contrato, no un dato). */
export type OtorgaMascota = 'Otorga_companero' | 'Otorga_familiar' | 'Otorga_montura';

/** La mascota que da cada columna de `Especial`. */
/**
 * El subtítulo del selector de una mascota: sus cupos, si le quedan, y la cita de la aptitud que se la da (tanda 8l,
 * `TextosMascotaEnLaSesion.cita`): «Cupos disponibles: 1 · (Manual del jugador, pág. 35)».
 */
export function subtituloDelSelectorDeMascota(cuposDisponibles: number, cita: string | null | undefined): string {
    return [toInt(cuposDisponibles) > 0 ? `Cupos disponibles: ${toInt(cuposDisponibles)}` : '', `${cita ?? ''}`.trim()]
        .filter((parte) => parte.length > 0).join(' · ');
}

export const MASCOTA_DE_LA_COLUMNA: Record<OtorgaMascota, TipoDeMascota> = {
    Otorga_companero: 'companero',
    Otorga_familiar: 'familiar',
    Otorga_montura: 'montura',
};

/** La columna de `Especial` que dice que una aptitud da esa mascota (la de `MASCOTA_DE_LA_COLUMNA`). */
export function columnaDeLaMascota(mascota: TipoDeMascota): OtorgaMascota {
    return (Object.keys(MASCOTA_DE_LA_COLUMNA) as OtorgaMascota[]).find((columna) => MASCOTA_DE_LA_COLUMNA[columna] === mascota) ?? 'Otorga_familiar';
}

/** Una clase del personaje que le da la mascota (el familiar o el compañero animal), con su nivel. */
export interface MascotaFuenteClase {
    idClase: number;
    nombreClase: string;
    nivelActual: number;
}

/** Las clases que dan la mascota y su cupo. */
export interface CupoMascota {
    fuentes: MascotaFuenteClase[];
    fuentesClaseIds: number[];
    fuentesTotales: number;
    cuposConsumidos: number;
    cuposDisponibles: number;
}

/** Una clase del personaje que le da la mascota, con lo que aporta a su nivel efectivo y la lista de la que elige. */
export interface FuenteMascota {
    idClase: number;
    nombreClase: string;
    nivelActual: number;
    /** La aptitud de su tabla (o de un nivel de sustitución suyo) que da la mascota. */
    idEspecial: number;
    /** Su nombre («Montura especial», «Siervo infernal»), para llamar a la mascota como su aptitud (`textosDeLaMascota`). */
    nombreEspecial?: string;
    /** El manual en el que viene esa aptitud y su página, para citarla (`citaDelManual`; tanda 8l). `null` o sin dato, sin cita. */
    manualEspecial?: ManualCitado | null;
    /** El nivel de la clase en que la da (el explorador, 4): de él sale lo menos que aporta al darla (`aportaAlDarla`). */
    nivelInicio: number;
    divisor: number;
    ajuste: number;
    /** máx(0, ⌊nivel / divisor⌋ + ajuste). */
    aporta: number;
    lista: { id: number; nombre: string; };
    /** Solo elige entre las filas de su lista con su aptitud (`Mascota.Solo_lista_propia`: el explorador kóbold). */
    soloListaPropia: boolean;
    /** La `Mascota` de su aptitud tal cual (lo de la montura: su tabla, sus incrementos, `Solo_mejora`…). */
    datos?: ClaseEspecialMascota;
    /** Los niveles de la línea de sangre del amo, si cuentan en esta clase (`conLaLinea`). */
    deLinea?: number;
}

/** Las fuentes de la mascota, su cupo, su nivel efectivo (la suma de lo que aportan) y las listas de las que elige. */
export interface EstadoMascota extends CupoMascota {
    /** El nivel efectivo: el de druida del compañero (MJ, pág. 36) o el del amo del familiar (MJ, pág. 44). */
    nivelEfectivo: number;
    fuentesMascota: FuenteMascota[];
    /** Las clases de cuyas filas de `Niveles_clase` elige (las `Mascota.Lista` de sus fuentes). */
    listasIds: number[];
    /**
     * Las aptitudes que tiene de las tablas de sus clases y de sus niveles de sustitución (a su nivel y, si son de un grupo
     * opcional, elegidas): las que abren las filas de la lista con `Especial` (el sabueso élfico del explorador elfo).
     */
    aptitudesQueAbren: number[];
    /**
     * Las filas de la tabla de la mascota (`Aptitudes[].Id`) que no gana nadie por una aptitud del personaje
     * (`Sin_aptitudes_de_mascota`: el «Compañero animal excavador» del explorador gnomo quita compartir conjuros), como la
     * API (`utils/mascotas.aptitudes_excluidas`).
     */
    sinAptitudes: number[];
    /**
     * El ataque base del personaje, el primero de su `Ataque_base` («+7/+2» → 7; sin número, 0), como la API: el que mira
     * una fila de la lista con `Ataque_base_minimo`.
     */
    ataqueBase: number;
    /**
     * Lo que le suman las dotes del amo a `nivelEfectivo` (`nivelConLasDotes`: *Vínculo natural*, +3 sin pasar de su
     * nivel de personaje): `[{ dote, valor }]`, ya en `nivelEfectivo`. `[]` si nada.
     */
    sumasDeDotes?: SumaDeDoteAlNivel[];
}

/** Lo que suma una dote del amo al nivel efectivo de su mascota. */
export interface SumaDeDoteAlNivel {
    dote: string;
    valor: number;
}

/**
 * Lo que mira de las dotes del amo el nivel efectivo de la mascota: sus dotes (del catálogo, con
 * `Mascota_nivel_efectivo`; las que puede usar) y su nivel de personaje (sus DG, el tope de *Vínculo natural*; sin él,
 * sin tope).
 */
export interface DotesDelAmo {
    dotes?: readonly Pick<Dote, 'Nombre' | 'Mascota_nivel_efectivo'>[] | null;
    nivelPersonaje?: number | null;
}

/**
 * El nivel efectivo de la mascota (`nivel`, el de sus clases) con lo que le suman las dotes del amo, y lo que suma cada
 * una. Solo si ya tiene la mascota (`nivel` > 0). Una suma con `Hasta_nivel_personaje` no deja el nivel por encima del
 * nivel de personaje del amo: un druida 6 con *Vínculo natural* cuenta como druida 6; un explorador 8 (druida efectivo
 * 4), como druida 7 (*El aventurero completo*, pág. 112). La misma regla que la API (`utils/mascotas.nivel_con_las_dotes`).
 */
export function nivelConLasDotes(nivel: number, mascota: TipoDeMascota, delAmo: DotesDelAmo | null | undefined): { nivel: number; sumas: SumaDeDoteAlNivel[]; } {
    const sumas: SumaDeDoteAlNivel[] = [];
    let total = Math.max(0, toInt(nivel));
    if (total <= 0)
        return { nivel: total, sumas };
    const tope = delAmo?.nivelPersonaje === null || delAmo?.nivelPersonaje === undefined ? null : toInt(delAmo.nivelPersonaje);
    [...(delAmo?.dotes ?? [])]
        .sort((a, b) => compararTexto(`${a?.Nombre ?? ''}`, `${b?.Nombre ?? ''}`))
        .forEach((dote) => (dote?.Mascota_nivel_efectivo ?? [])
            .filter((fila) => fila?.Mascota === mascota)
            .forEach((fila) => {
                let valor = toInt(fila.Suma);
                if (fila.Hasta_nivel_personaje && tope !== null)
                    valor = Math.min(valor, Math.max(0, tope - total));
                if (valor > 0) {
                    total += valor;
                    sumas.push({ dote: `${dote?.Nombre ?? ''}`.trim(), valor });
                }
            }));
    return { nivel: total, sumas };
}

/** Lo que dicen las frases de la lista de una mascota. */
export interface TextosMascota {
    /** «compañero animal», «familiar», «montura». */
    mascota: string;
    /** Si se dice en femenino (la montura: «La montura», «una montura», «tenerla»). */
    femenino?: boolean;
    /** La lista: «compañeros animales», «familiares». */
    listaDe: string;
    /** El nombre de la lista si la fila no lo trae («druida», «hechicero»). */
    listaPorDefecto: string;
}

/** La fila de la lista con la que el personaje tiene esa mascota y el nivel de su tabla. */
export interface FilaMascotaResuelta {
    /** `null` si no puede tenerla (con `razones`). */
    fila: MonstruoNivelClase | null;
    /** Su nivel efectivo más el ajuste de su fila (0 o menos: aún no se puede elegir). */
    nivelTabla: number;
    nivelMinimo: number | null;
    ajuste: number;
    razones: string[];
    /**
     * Lo que no cumple, dicho de la mascota que ya tiene (la que queda inactiva), con las frases de la API sin el punto
     * (`utils/mascotas.py`, `frase_de_inactiva`; contrato: `personajes.md`, «Las frases de "queda inactivo"»): «El
     * compañero animal «Bisonte» pide un nivel efectivo de druida 4, y el personaje tiene 3». Vacío si puede tenerla.
     */
    motivo: string;
}

/**
 * Lo que da la tabla de una mascota a un nivel: lo que tiene el amo y lo que tiene (y no tiene) la mascota. `A`, las
 * aptitudes de su tabla (las del compañero, con su alternativa; las del familiar, con su nota).
 */
export interface AptitudesMascotaDelNivel<A extends MascotaAptitudNivel = MascotaAptitudNivel> {
    /** Las aptitudes del amo (`amo` y `ambos`) que tiene a ese nivel. */
    delAmo: Id_nombre[];
    /** Las dotes del amo (`amo` y `ambos`) que tiene a ese nivel, con su fila de la tabla (Alerta y su nota). */
    dotesDelAmo: A[];
    /** Las aptitudes de la mascota (`mascota` y `ambos`) a ese nivel, con la alternativa de una dote que no cumple. */
    especiales: Id_nombre[];
    /** Las dotes adicionales que gana la mascota a ese nivel (las que cumple y su monstruo no tiene ya). */
    dotes: Id_nombre[];
    /** Las aptitudes y dotes de la tabla que la mascota no tiene a ese nivel (de un nivel que no ha alcanzado o excluidas). */
    especialesQueNo: number[];
    dotesQueNo: number[];
    /** Las aptitudes del amo (`amo` y `ambos`) de las filas excluidas: no las tiene, aunque las llevara de antes. */
    delAmoQueNo: number[];
}

interface AptitudMascotaDeClase {
    idEspecial: number;
    /** Su nombre («Siervo infernal»): el de la mascota en los textos de la web (E3 de la revisión de la 8k). */
    nombre: string;
    /** El manual en el que viene (el `Manual` del especial del nivel; tanda 8l). */
    manual: ManualCitado | null;
    nivel: number;
    opcional: boolean;
    mascota: ClaseEspecialMascota;
}

/** Los ids de las clases que dan la mascota (`CupoMascota.fuentesClaseIds`), como conjunto y sin los que no son ids. */
export function idsClasesFuente(fuentesClaseIds: readonly unknown[] | null | undefined): Set<number> {
    return new Set((fuentesClaseIds ?? []).map((id) => toNumber(id)).filter((id) => id > 0));
}

/** La clase del catálogo de una entrada del desglose del personaje, por su nombre. */
function claseDelDesglose(clases: Clase[], nombreClase: string): Clase | undefined {
    return clases.find((item) => normalizarTexto(item?.Nombre ?? '') === normalizarTexto(nombreClase));
}

/** Cada clase una vez, con su nivel más alto. */
function sinFuentesRepetidas(fuentes: MascotaFuenteClase[]): MascotaFuenteClase[] {
    const byClassId = new Map<number, MascotaFuenteClase>();
    fuentes.forEach((fuente) => {
        const idClase = toNumber(fuente?.idClase);
        if (idClase <= 0)
            return;
        if (!byClassId.has(idClase)) {
            byClassId.set(idClase, {
                idClase,
                nombreClase: `${fuente?.nombreClase ?? ''}`.trim(),
                nivelActual: Math.max(0, toNumber(fuente?.nivelActual)),
            });
            return;
        }
        const previa = byClassId.get(idClase)!;
        if (toNumber(fuente?.nivelActual) > toNumber(previa?.nivelActual))
            byClassId.set(idClase, { ...previa, nivelActual: Math.max(0, toNumber(fuente?.nivelActual)) });
    });
    return Array.from(byClassId.values());
}

/**
 * Las clases del personaje que le dan la mascota (`otorgaFuente`) y su cupo: una sola mascota de cada clase de mascota por
 * personaje (MJ, cap. 3), aunque la den varias clases; sus niveles se suman para ella. `mascotas`, las que ya tiene.
 */
export function resolverCupoMascota(
    personaje: Personaje,
    catalogoClases: Clase[],
    otorgaFuente: (clase: Clase | undefined, nivelActual: number) => boolean,
    mascotas: readonly unknown[] | null | undefined
): CupoMascota {
    const desglose = Array.isArray(personaje?.desgloseClases) ? personaje.desgloseClases : [];
    const clases = Array.isArray(catalogoClases) ? catalogoClases : [];

    const fuentesRaw: MascotaFuenteClase[] = desglose.map((entrada) => {
        const nombreClase = `${entrada?.Nombre ?? ''}`.trim();
        const nivelActual = Math.max(0, toInt(entrada?.Nivel));
        const clase = claseDelDesglose(clases, nombreClase);
        if (!otorgaFuente(clase, nivelActual))
            return null;
        return {
            idClase: toNumber(clase?.Id),
            nombreClase: `${clase?.Nombre ?? nombreClase}`.trim(),
            nivelActual,
        };
    }).filter((item): item is MascotaFuenteClase => !!item);

    const fuentes = sinFuentesRepetidas(fuentesRaw);
    const fuentesClaseIds = fuentes
        .map((fuente) => toNumber(fuente?.idClase))
        .filter((id) => id > 0);
    const fuentesTotales = fuentesClaseIds.length;
    const cuposConsumidos = (mascotas ?? []).length;
    const cuposDisponibles = Math.max(0, (fuentesTotales > 0 ? 1 : 0) - cuposConsumidos);

    return { fuentes, fuentesClaseIds, fuentesTotales, cuposConsumidos, cuposDisponibles };
}

/** Una aptitud de la tabla de una clase, con el nivel de la clase en que se gana. */
interface AptitudDeLaTabla {
    especialNivel: ClaseEspecialNivel;
    nivel: number;
}

/**
 * Las aptitudes de la tabla de una clase, cada una con el nivel de la clase en que se gana: con sus niveles de sustitución
 * (`tomados`), la tabla sin lo que quitan y con lo que dan, al nivel en que se toman (`detalleConSustituciones`, el mismo
 * motor que la subida); sin ellos, la tabla tal cual.
 */
function aptitudesDeLaTabla(clase: Clase | null | undefined, tomados: readonly NivelSustitucionTomado[]): AptitudDeLaTabla[] {
    return (clase?.Desglose_niveles ?? []).flatMap((detalle) => {
        const nivelFila = toInt(detalle?.Nivel);
        const fila = clase && tomados.length > 0 ? detalleConSustituciones(clase, nivelFila, tomados) ?? detalle : detalle;
        return (fila?.Especiales ?? []).map((especialNivel) => ({
            especialNivel, nivel: Math.max(1, toInt(especialNivel?.Nivel ?? nivelFila)),
        }));
    });
}

/**
 * Las aptitudes de la tabla de una clase que dan la mascota (`otorga`), cada una con el nivel en que la da (el primero),
 * si es de un grupo opcional y cómo cuenta (`Mascota`; sin él, divisor 1, ajuste 0 y la lista de la clase). Con sus
 * niveles de sustitución (`tomados`): sin la que quiten y con la que den (el explorador kóbold de 4.º, «Compañero
 * comadreja terrible» en lugar de «Compañero animal»).
 */
export function aptitudesMascotaDeLaClase(clase: Clase | null | undefined, otorga: OtorgaMascota,
    tomados: readonly NivelSustitucionTomado[] = []): AptitudMascotaDeClase[] {
    const porEspecial = new Map<number, AptitudMascotaDeClase>();
    aptitudesDeLaTabla(clase, tomados).forEach(({ especialNivel, nivel }) => {
        if (!toBoolean(especialNivel?.Especial?.[otorga]))
            return;
        const idEspecial = toInt(especialNivel?.Especial?.['Id']);
        const opcional = toInt(especialNivel?.Opcional) > 0;
        const mascota: ClaseEspecialMascota = especialNivel?.Mascota ?? {
            Divisor: 1, Ajuste: 0, Lista: { Id: toInt(clase?.Id), Nombre: `${clase?.Nombre ?? ''}` }, Solo_lista_propia: false,
        };
        const previa = porEspecial.get(idEspecial);
        if (!previa) {
            porEspecial.set(idEspecial, {
                idEspecial, nombre: `${especialNivel?.Especial?.['Nombre'] ?? ''}`.trim(), manual: normalizeManualOpcional(especialNivel?.Especial?.['Manual']),
                nivel, opcional, mascota,
            });
            return;
        }
        previa.nivel = Math.min(previa.nivel, nivel);
        previa.opcional = previa.opcional || opcional;
    });
    return Array.from(porEspecial.values());
}

/**
 * Los niveles de sustitución que tomó de esa clase: los de su entrada del desglose (`Niveles_sustitucion`, en la ficha y en
 * la creación) o, sin ellos, los de su orden de niveles (`Orden_niveles`).
 */
function tomadosDeLaClase(personaje: Personaje, entrada: Personaje['desgloseClases'][number], clase: Clase): NivelSustitucionTomado[] {
    const delDesglose = (entrada?.Niveles_sustitucion ?? [])
        .map((n) => ({ nivelClase: toInt(n?.nivelClase), idNivelSustitucion: toInt(n?.id) }))
        .filter((t) => t.nivelClase > 0 && t.idNivelSustitucion > 0);
    return delDesglose.length > 0 ? delDesglose : sustitucionesDeLaClase(personaje?.Orden_niveles, toInt(clase?.Id));
}

/** Lo que aporta una clase a su nivel al nivel efectivo de la mascota: máx(0, ⌊nivel / `Divisor`⌋ + `Ajuste`) de su `Mascota`. */
export function aportaDeLaClase(nivelClase: number, mascota: Pick<ClaseEspecialMascota, 'Divisor' | 'Ajuste'>): number {
    return Math.max(0, Math.floor(Math.max(0, toInt(nivelClase)) / Math.max(1, toInt(mascota?.Divisor, 1))) + toInt(mascota?.Ajuste));
}

/**
 * Lo que aporta la fuente al nivel efectivo de la mascota en el nivel de su clase en que se la da (`nivelInicio`: el druida
 * 1, 1; el explorador 4, 2; el filo aojador 4, 1; el explorador kóbold con su comadreja de 4.º, 2), como la API
 * (`Fuente.aporta_al_darla`). El reciclaje no baja de él (`reciclaje-mascota.ts`).
 */
export function aportaAlDarla(fuente: Pick<FuenteMascota, 'nivelInicio' | 'divisor' | 'ajuste'>): number {
    return aportaDeLaClase(fuente.nivelInicio, { Divisor: fuente.divisor, Ajuste: fuente.ajuste });
}

/**
 * Las aptitudes que ha perdido por una ex clase (el ex druida pierde «Compañero animal», MJ pág. 37), con los nombres de
 * esas ex clases (`Perdida_por` de sus `Claseas`).
 */
function perdidasPorEx(personaje: Personaje): Map<number, Set<string>> {
    const perdidaPor = new Map<number, Set<string>>();
    (personaje?.Claseas ?? []).forEach((especial) => {
        const nombres = (especial?.Perdida_por ?? []).map((n) => normalizarTexto(n ?? '')).filter((n) => n.length > 0);
        if (nombres.length > 0 && toInt(especial?.Id) > 0)
            perdidaPor.set(toInt(especial.Id), new Set([...(perdidaPor.get(toInt(especial.Id)) ?? []), ...nombres]));
    });
    return perdidaPor;
}

/**
 * Si perdió la aptitud de la clase de esa entrada por su ex clase: con los ids de su ex clase (`Ex.Especiales`, aunque otra
 * clase siga dándola); sin ellos (una ficha de antes), con `Perdida_por` (solo si todas las clases que la dan son ex).
 */
function laPerdioPorEx(entrada: Personaje['desgloseClases'][number], idEspecial: number, perdidaPor: ReadonlyMap<number, ReadonlySet<string>>): boolean {
    const ex = normalizarTexto(`${entrada?.Ex?.Nombre ?? ''}`);
    return Array.isArray(entrada?.Ex?.Especiales)
        ? entrada.Ex.Especiales.some((id) => toInt(id) === idEspecial)
        : ex.length > 0 && !!perdidaPor.get(idEspecial)?.has(ex);
}

/**
 * Las aptitudes que tiene el personaje de las tablas de sus clases, con sus niveles de sustitución (a su nivel de clase y,
 * si son de un grupo opcional, elegidas; sin las que perdió por una ex clase), como las mira la API
 * (`utils/mascotas._filas_de_sus_tablas` y `_las_que_tiene`).
 */
function aptitudesQueTieneDeSusTablas(personaje: Personaje, catalogoClases: Clase[]): ClaseEspecialNivel[] {
    const clases = Array.isArray(catalogoClases) ? catalogoClases : [];
    const elegidas = new Set((personaje?.Claseas ?? []).map((especial) => toInt(especial?.Id)).filter((id) => id > 0));
    const perdidaPor = perdidasPorEx(personaje);
    const tiene: ClaseEspecialNivel[] = [];
    (personaje?.desgloseClases ?? []).forEach((entrada) => {
        const nivelActual = Math.max(0, toInt(entrada?.Nivel));
        const clase = claseDelDesglose(clases, `${entrada?.Nombre ?? ''}`.trim());
        if (!clase || nivelActual < 1)
            return;
        aptitudesDeLaTabla(clase, tomadosDeLaClase(personaje, entrada, clase)).forEach(({ especialNivel, nivel }) => {
            const idEspecial = toInt(especialNivel?.Especial?.['Id']);
            if (idEspecial > 0 && nivelActual >= nivel && (toInt(especialNivel?.Opcional) <= 0 || elegidas.has(idEspecial))
                && !laPerdioPorEx(entrada, idEspecial, perdidaPor))
                tiene.push(especialNivel);
        });
    });
    return tiene;
}

/**
 * De las aptitudes que tiene el personaje de las tablas de sus clases (`aptitudesQueTieneDeSusTablas`), las que abren las
 * filas de las listas con `Especial` (el sabueso élfico del explorador elfo, los excavadores del explorador gnomo), como la
 * API (`utils/mascotas.aptitudes_que_abren`).
 */
export function aptitudesQueAbrenFilas(personaje: Personaje, catalogoClases: Clase[]): number[] {
    return idsUnicosOrdenados(aptitudesQueTieneDeSusTablas(personaje, catalogoClases).map((e) => e?.Especial?.['Id']));
}

/**
 * Las filas de la tabla de la mascota (`Aptitudes[].Id`) que no gana nadie por una aptitud que tiene el personaje
 * (`aptitudesQueTieneDeSusTablas`, con su `Sin_aptitudes_de_mascota`): el explorador gnomo con «Compañero animal
 * excavador» no comparte conjuros con su compañero (*Races of Stone*, pág. 150), como la API
 * (`utils/mascotas.aptitudes_excluidas`).
 */
export function filasExcluidasDeLaMascota(personaje: Personaje, catalogoClases: Clase[]): number[] {
    return idsUnicosOrdenados(aptitudesQueTieneDeSusTablas(personaje, catalogoClases)
        .flatMap((e) => e?.Sin_aptitudes_de_mascota ?? []));
}

/**
 * Las clases del personaje que le dan la mascota: las de su tabla (con sus niveles de sustitución) con la aptitud a su
 * nivel o antes y, si es de un grupo opcional, elegida (está entre sus aptitudes, `Claseas`), con lo que aporta cada una.
 */
export function fuentesMascota(personaje: Personaje, catalogoClases: Clase[], otorga: OtorgaMascota): FuenteMascota[] {
    const clases = Array.isArray(catalogoClases) ? catalogoClases : [];
    const elegidas = new Set((personaje?.Claseas ?? []).map((especial) => toInt(especial?.Id)).filter((id) => id > 0));
    // Las aptitudes perdidas por una ex clase: los niveles de esa clase no suman al nivel efectivo de la mascota, y los de
    // otra que da la misma aptitud (el explorador), sí (contrato: personajes.md, «La mascota y el alineamiento»).
    const perdidaPor = perdidasPorEx(personaje);
    const porClave = new Map<string, FuenteMascota>();
    (personaje?.desgloseClases ?? []).forEach((entrada) => {
        const nombreClase = `${entrada?.Nombre ?? ''}`.trim();
        const nivelActual = Math.max(0, toInt(entrada?.Nivel));
        const clase = claseDelDesglose(clases, nombreClase);
        if (!clase || nivelActual < 1)
            return;
        aptitudesMascotaDeLaClase(clase, otorga, tomadosDeLaClase(personaje, entrada, clase)).forEach((aptitud) => {
            if (nivelActual < aptitud.nivel || (aptitud.opcional && !elegidas.has(aptitud.idEspecial))
                || laPerdioPorEx(entrada, aptitud.idEspecial, perdidaPor))
                return;
            const fuente: FuenteMascota = {
                idClase: toInt(clase.Id),
                nombreClase: `${clase.Nombre ?? nombreClase}`.trim(),
                nivelActual,
                idEspecial: aptitud.idEspecial,
                nombreEspecial: aptitud.nombre,
                manualEspecial: aptitud.manual,
                nivelInicio: aptitud.nivel,
                divisor: Math.max(1, toInt(aptitud.mascota.Divisor, 1)),
                ajuste: toInt(aptitud.mascota.Ajuste),
                aporta: aportaDeLaClase(nivelActual, aptitud.mascota),
                lista: {
                    id: toInt(aptitud.mascota.Lista?.Id) || toInt(clase.Id),
                    nombre: `${aptitud.mascota.Lista?.Nombre || clase.Nombre || ''}`.trim(),
                },
                soloListaPropia: !!aptitud.mascota.Solo_lista_propia,
                datos: aptitud.mascota,
            };
            const clave = `${fuente.idClase}:${fuente.idEspecial}`;
            const previa = porClave.get(clave);
            if (!previa || previa.nivelActual < fuente.nivelActual)
                porClave.set(clave, fuente);
        });
    });
    return conLaLinea(Array.from(porClave.values()), nivelesDeLinea((personaje?.desgloseClases ?? [])
        .map((entrada) => ({ clase: claseDelDesglose(clases, `${entrada?.Nombre ?? ''}`.trim()), nivel: toInt(entrada?.Nivel) }))));
}

/**
 * Las fuentes con los niveles de la línea de sangre del amo, una sola vez por mascota: en la clase que la da por sí sola y
 * más aporta por nivel, como la API (`mascotas._con_la_linea`).
 */
function conLaLinea(fuentes: FuenteMascota[], deLinea: number): FuenteMascota[] {
    const suya = deLinea < 1 ? undefined : fuentes.filter((f) => f.datos?.Solo_suma !== true).sort((a, b) =>
        Number(a.datos?.Solo_mejora === true) - Number(b.datos?.Solo_mejora === true)
        || a.divisor - b.divisor || b.nivelActual - a.nivelActual)[0];
    return fuentes.map((f) => f !== suya ? f
        : { ...f, deLinea, aporta: aportaDeLaClase(f.nivelActual + deLinea, { Divisor: f.divisor, Ajuste: f.ajuste }) });
}

/** Los niveles con los que cuenta la clase para la mascota: los suyos y los de la línea de sangre del amo. */
export function nivelQueCuenta(fuente: Pick<FuenteMascota, 'nivelActual' | 'deLinea'>): number {
    return fuente.nivelActual + toInt(fuente.deLinea);
}

/**
 * Las fuentes de la mascota, su cupo (una por personaje), su nivel efectivo y las listas de las que elige. Con
 * `nivelMinimo`, por debajo de él no la da ninguna clase (el familiar, sin nivel del amo: el filo aojador 3).
 */
export function resolverEstadoMascota(
    personaje: Personaje,
    catalogoClases: Clase[],
    otorga: OtorgaMascota,
    mascotas: readonly unknown[] | null | undefined,
    nivelMinimo = 0,
    delAmo: DotesDelAmo | null = null,
): EstadoMascota {
    const todas = fuentesMascota(personaje, catalogoClases, otorga);
    const deSusClases = todas.reduce((total, fuente) => total + fuente.aporta, 0);
    const fuentes = deSusClases < nivelMinimo ? [] : todas;
    // Con lo que le suman las dotes del amo (Vínculo natural; F26), como la API.
    const conLasDotes = nivelConLasDotes(fuentes.length > 0 ? deSusClases : 0, MASCOTA_DE_LA_COLUMNA[otorga], delAmo);
    const nivel = conLasDotes.nivel;
    const idsFuente = new Set(fuentes.map((fuente) => fuente.idClase));
    const cupo = resolverCupoMascota(personaje, catalogoClases, (clase) => idsFuente.has(toInt(clase?.Id)), mascotas);
    return {
        ...cupo,
        nivelEfectivo: fuentes.length > 0 ? nivel : 0,
        fuentesMascota: fuentes,
        listasIds: Array.from(new Set(fuentes.map((fuente) => fuente.lista.id))).filter((id) => id > 0),
        aptitudesQueAbren: fuentes.length > 0 ? aptitudesQueAbrenFilas(personaje, catalogoClases) : [],
        sinAptitudes: fuentes.length > 0 ? filasExcluidasDeLaMascota(personaje, catalogoClases) : [],
        ataqueBase: primerEntero(personaje?.Ataque_base) ?? 0,
        sumasDeDotes: conLasDotes.sumas,
    };
}

/** El nombre de una lista para las frases («nivel efectivo de druida»). */
function nombreDeLista(nombre: string | null | undefined, porDefecto: string): string {
    const texto = `${nombre ?? ''}`.trim();
    return (texto.length > 0 ? texto : porDefecto).toLocaleLowerCase('es');
}

/** De qué listas elige el personaje su mascota (de `EstadoMascota`): sus listas, sus fuentes y las aptitudes que abren filas. */
export type ListasDeLaMascota = Pick<EstadoMascota, 'listasIds'> & Partial<Pick<EstadoMascota, 'fuentesMascota' | 'aptitudesQueAbren'>>;

/**
 * Si una fila de `Niveles_clase` es de las listas de la mascota del personaje, como la API
 * (`utils/mascotas.filas_de_las_fuentes`):
 * - sin `Especial`, de la lista de una fuente sin `Solo_lista_propia`;
 * - con `Especial`, de una de esas listas y con una aptitud que tiene (`aptitudesQueAbren`: el sabueso élfico del
 *   explorador elfo), o de la lista de una fuente con `Solo_lista_propia` y con su aptitud (la comadreja del explorador
 *   kóbold).
 */
export function esFilaDeSusListas(fila: MonstruoNivelClase, de: ListasDeLaMascota | null | undefined): boolean {
    const lista = toInt(fila?.Clase?.Id);
    const especial = toInt(fila?.Especial?.Id);
    const fuentes = de?.fuentesMascota ?? [];
    const propias = fuentes.filter((fuente) => fuente.soloListaPropia);
    // Una lista vale entera si la da una fuente sin lista propia (el druida / explorador kóbold elige de toda la del druida).
    const entera = (id: number) => !propias.some((fuente) => fuente.lista.id === id)
        || fuentes.some((fuente) => !fuente.soloListaPropia && fuente.lista.id === id);
    const enteras = new Set((de?.listasIds ?? []).filter(entera));
    if (especial <= 0)
        return enteras.has(lista);
    return (enteras.has(lista) && (de?.aptitudesQueAbren ?? []).includes(especial))
        || propias.some((fuente) => fuente.lista.id === lista && fuente.idEspecial === especial);
}

/** Las filas de `Niveles_clase` de la mascota en las listas del personaje (`esFilaDeSusListas`) y con su plantilla. */
export function filasDeSusListas(
    mascota: Pick<MonstruoDetalle, 'Niveles_clase'> & { Plantilla?: { Id: number; } | null; },
    de: ListasDeLaMascota | null | undefined,
): MonstruoNivelClase[] {
    const idPlantilla = Math.max(0, toInt(mascota?.Plantilla?.Id));
    return (mascota?.Niveles_clase ?? []).filter((fila) => esFilaDeSusListas(fila, de) && idPlantillaDeNivel(fila) === idPlantilla);
}

/** Si el personaje tiene el ataque base que pide la fila (`Ataque_base_minimo`; sin mínimo, sí). */
export function cumpleAtaqueBaseDeFila(fila: MonstruoNivelClase, ataqueBase: number): boolean {
    const minimo = fila?.Ataque_base_minimo;
    return minimo === null || minimo === undefined || toInt(ataqueBase) >= toInt(minimo);
}

/**
 * Las `filas` de la mascota que le valen al personaje, paso a paso y en el orden de la API (`filas_a_su_nivel`): con la
 * dote que la abre entre sus `dotes`, además a su nivel efectivo y, además, con el ataque base que pida la fila. Lo usan
 * `resolverFilaMascota` (que dice el primer paso que falla) y el alineamiento del familiar (que juzga con el último que
 * tenga filas).
 */
export function filasQueLeValen(
    filas: MonstruoNivelClase[],
    estado: Pick<EstadoMascota, 'nivelEfectivo' | 'ataqueBase'> | null | undefined,
    dotes: ReadonlySet<number>,
): { conDote: MonstruoNivelClase[]; aSuNivel: MonstruoNivelClase[]; conSuAtaque: MonstruoNivelClase[]; } {
    const nivelEfectivo = Math.max(0, toInt(estado?.nivelEfectivo));
    const ataqueBase = toInt(estado?.ataqueBase);
    const conDote = filas.filter((fila) => {
        const dote = doteDeNivelClase(fila);
        return !dote || dotes.has(dote.id);
    });
    const aSuNivel = conDote.filter((fila) => toInt(fila.Nivel) <= nivelEfectivo);
    const conSuAtaque = aSuNivel.filter((fila) => cumpleAtaqueBaseDeFila(fila, ataqueBase));
    return { conDote, aSuNivel, conSuAtaque };
}

/** La fila de menos nivel. */
function filaDeMenosNivel(filas: MonstruoNivelClase[]): MonstruoNivelClase {
    return filas.reduce((a, b) => toInt(b.Nivel) < toInt(a.Nivel) ? b : a);
}

/** El id del monstruo de una mascota: el de su `Monstruo_origen` (la de una ficha) o su `Id` (la del catálogo). */
export function idDelMonstruo(mascota: { Id?: number; Monstruo_origen?: { Id?: number; } | null; } | null | undefined): number {
    return toInt(mascota?.Monstruo_origen?.Id) || toInt(mascota?.Id);
}

/** El nombre de la criatura de una mascota en las frases de la que ya tiene: el de su monstruo, como la API («Lobo»). */
export function criaturaDeLaMascota(mascota: { Nombre?: string; Monstruo_origen?: { Nombre?: string; } | null; }): string {
    return `${mascota?.Monstruo_origen?.Nombre ?? ''}`.trim() || `${mascota?.Nombre ?? ''}`.trim();
}

/**
 * La fila de la lista con la que el personaje tiene a esa mascota (de sus listas, con su plantilla, con la dote que la
 * abre, a su nivel efectivo y, si la fila lo pide, con su ataque base; entre las que valen, la de más nivel de tabla, como
 * la API) y el nivel de la tabla que le toca (su nivel efectivo más el `Ajuste` de la fila: en el familiar, 0). Si no
 * puede tenerla, `fila` es `null`, `razones` dice por qué al elegirla, en el orden de la API (la lista, la dote, el nivel
 * y el ataque base), y `motivo`, lo mismo de la que ya tiene. `sinPrerrequisitos`, las dotes que tiene sin sus
 * prerrequisitos (no van en `dotesPersonaje`): si es la de la fila, el `motivo` lo dice.
 */
export function resolverFilaMascota(
    mascota: Pick<MonstruoDetalle, 'Nombre' | 'Niveles_clase'> & { Plantilla?: { Id: number; } | null; Monstruo_origen?: { Nombre?: string; } | null; },
    estado: (Pick<EstadoMascota, 'nivelEfectivo' | 'listasIds' | 'fuentesMascota' | 'ataqueBase'> & ListasDeLaMascota) | null | undefined,
    dotesPersonaje: ReadonlySet<number>,
    textos: TextosMascota,
    sinPrerrequisitos: ReadonlySet<number> = new Set<number>(),
): FilaMascotaResuelta {
    const nivelEfectivo = Math.max(0, toInt(estado?.nivelEfectivo));
    const filas = filasDeSusListas(mascota, estado).filter((fila) => toInt(fila?.Nivel) >= 0);
    const criatura = criaturaDeLaMascota(mascota);
    const la = `${textos.femenino ? 'La' : 'El'} ${textos.mascota} «${criatura}»`;
    const un = textos.femenino ? 'una' : 'un';
    const resultado = (razones: string[], motivo: string, filasMinimo: MonstruoNivelClase[]): FilaMascotaResuelta => {
        const minima = filasMinimo.length > 0 ? filaDeMenosNivel(filasMinimo) : null;
        return {
            fila: null, nivelTabla: 0, razones, motivo,
            nivelMinimo: minima ? Math.max(0, toInt(minima.Nivel)) : null,
            ajuste: minima ? toInt(minima.Ajuste) : 0,
        };
    };
    if (filas.length < 1) {
        const nombres = Array.from(new Set((estado?.fuentesMascota ?? []).map((fuente) => nombreDeLista(fuente.lista.nombre, textos.listaPorDefecto))));
        if (nombres.length < 1)
            return resultado([`Ninguna de tus clases da ${un} ${textos.mascota}.`], `Ninguna clase del personaje le da ya ${un} ${textos.mascota}`, []);
        const conOtraPlantilla = (mascota?.Niveles_clase ?? []).some((fila) => esFilaDeSusListas(fila, estado) && toInt(fila?.Nivel) >= 0);
        return resultado([`No está en la lista de ${textos.listaDe} de tus clases (${nombres.join(', ')}).`],
            conOtraPlantilla
                ? `${la}, con su plantilla, no está en la lista de ${textos.listaDe} de sus clases`
                : `${la} no está en la lista de ${textos.listaDe} de sus clases (${nombres.join(', ')})`, []);
    }
    const { conDote, aSuNivel, conSuAtaque } = filasQueLeValen(filas, estado, dotesPersonaje);
    if (conDote.length < 1) {
        const dotes = unirLista(Array.from(new Set(filas.map((fila) => `«${doteDeNivelClase(fila)?.nombre || 'la dote de su lista'}»`))), 'o');
        const sinLosSuyos = filas.some((fila) => sinPrerrequisitos.has(toInt(doteDeNivelClase(fila)?.id)));
        return resultado([`Hace falta la dote ${dotes} para tener${textos.femenino ? 'la' : 'lo'} como ${textos.mascota}.`],
            sinLosSuyos
                ? `${la} pide la dote ${dotes}, y el personaje la tiene sin sus prerrequisitos`
                : `Para tener «${criatura}» como ${textos.mascota} hace falta la dote ${dotes}`, filas);
    }
    if (aSuNivel.length < 1) {
        const minima = filaDeMenosNivel(conDote);
        const pide = `un nivel efectivo de ${nombreDeLista(minima?.Clase?.Nombre, textos.listaPorDefecto)} ${Math.max(0, toInt(minima.Nivel))}`;
        return resultado([`Pide ${pide}, y tienes ${nivelEfectivo}.`], `${la} pide ${pide}, y el personaje tiene ${nivelEfectivo}`, conDote);
    }
    if (conSuAtaque.length < 1) {
        const minimo = Math.min(...aSuNivel.map((fila) => toInt(fila.Ataque_base_minimo)));
        const ataqueBase = toInt(estado?.ataqueBase);
        return resultado([`Pide un ataque base de ${textoConSigno(minimo)} (tienes ${textoConSigno(ataqueBase)}).`],
            `${la} pide un ataque base de ${textoConSigno(minimo, '−')}, y el personaje tiene ${textoConSigno(ataqueBase, '−')}`, aSuNivel);
    }
    const fila = conSuAtaque.reduce((a, b) => toInt(b.Ajuste) > toInt(a.Ajuste) ? b : a);
    const nivelMinimo = Math.min(...conDote.map((item) => Math.max(0, toInt(item.Nivel))));
    return { fila, nivelTabla: nivelEfectivo + toInt(fila.Ajuste), nivelMinimo, ajuste: toInt(fila.Ajuste), razones: [], motivo: '' };
}

/**
 * Las filas de `Niveles_clase` de un monstruo que son de esa `mascota` (su `Mascota`: las de un familiar no hacen un
 * compañero, ni al revés; el animal celestial de Compañero elevado es de compañero), por plantilla (sin plantilla, 0):
 * cada plantilla es una entrada del catálogo de la creación.
 */
export function filasPorPlantilla(
    monstruo: Pick<MonstruoDetalle, 'Niveles_clase'> | null | undefined,
    mascota: TipoDeMascota,
): Map<number, MonstruoNivelClase[]> {
    const porPlantilla = new Map<number, MonstruoNivelClase[]>();
    (monstruo?.Niveles_clase ?? [])
        .filter((fila) => fila?.Mascota === mascota)
        .forEach((fila) => {
            const idPlantilla = idPlantillaDeNivel(fila);
            porPlantilla.set(idPlantilla, [...(porPlantilla.get(idPlantilla) ?? []), fila]);
        });
    return porPlantilla;
}

/** Lo común de una entrada del catálogo de la creación de una mascota (`catalogoDeMascotaDesdeMonstruos`). */
export type EntradaDeMascota = MonstruoDetalle & {
    Monstruo_origen: MonstruoOrigenRef;
    Vida: number;
    Plantilla: { Id: number; Nombre: string; };
    Niveles_clase: MonstruoNivelClase[];
    Especiales: EspecialContextualMonstruo[];
    Personajes: PersonajeRefMonstruo[];
};

/**
 * El catálogo de la creación de una mascota: una entrada por monstruo que puede serlo (`puedeSerlo`: su `Familiar` o su
 * `Companero`) y plantilla de sus filas de esa `mascota` (`filasPorPlantilla`), con esas filas y el nombre de su plantilla
 * (el primero que no esté vacío; sin plantilla, ninguno: «No aplica» es de relleno), por nombre y plantilla. `conSuId`
 * le pone lo de cada mascota (su `Id_familiar` o su `Id_companero` y, en el compañero, sus DG y trucos adicionales a 0).
 */
export function catalogoDeMascotaDesdeMonstruos<T>(
    monstruos: MonstruoDetalle[],
    mascota: TipoDeMascota,
    puedeSerlo: (monstruo: MonstruoDetalle) => boolean,
    conSuId: (entrada: EntradaDeMascota, id: number) => T,
): T[] {
    const entradas: EntradaDeMascota[] = [];
    (Array.isArray(monstruos) ? monstruos : []).forEach((monstruo) => {
        const id = toInt(monstruo?.Id);
        if (!puedeSerlo(monstruo) || id <= 0)
            return;
        filasPorPlantilla(monstruo, mascota).forEach((filas, idPlantilla) => {
            const nombrePlantilla = idPlantilla > 0
                ? filas.map((fila) => `${fila?.Plantilla?.Nombre ?? ''}`.trim()).find((nombre) => nombre.length > 0) ?? ''
                : '';
            entradas.push({
                ...monstruo,
                Monstruo_origen: { Id: id, Nombre: `${monstruo?.Nombre ?? ''}`.trim() },
                Vida: 0,
                Plantilla: { Id: idPlantilla, Nombre: nombrePlantilla },
                Niveles_clase: filas,
                Especiales: [],
                Personajes: [],
            });
        });
    });
    return entradas
        .sort((a, b) => porNombre(a, b) || toInt(a.Plantilla?.Id) - toInt(b.Plantilla?.Id))
        .map((entrada) => conSuId(entrada, toInt(entrada.Id)));
}

/** La fila de una tabla por nivel que toca a ese nivel: la última que empieza en él o antes; `null` por debajo de la primera. */
export function filaDelNivel<T extends { Nivel: number; }>(filas: readonly T[] | null | undefined, nivel: number): T | null {
    let toca: T | null = null;
    (filas ?? []).forEach((fila) => {
        if (toInt(fila.Nivel) <= toInt(nivel) && (!toca || toInt(fila.Nivel) >= toInt(toca.Nivel)))
            toca = fila;
    });
    return toca;
}

/**
 * Las veces que se gana una fila de la tabla de una mascota a ese nivel: 0 antes del suyo; 1, o una más cada `Repite_cada`
 * niveles por encima (el *Conjuro de familiar* del familiar épico: una al 21, dos al 31…). Como la API
 * (`mascotas.Aptitud.veces_a`).
 */
export function vecesDeLaAptitud(aptitud: Pick<MascotaAptitudNivel, 'Nivel' | 'Repite_cada'>, nivel: number): number {
    const desde = toInt(aptitud?.Nivel);
    if (toInt(nivel) < desde)
        return 0;
    const cada = toInt(aptitud?.Repite_cada);
    return 1 + (cada > 0 ? Math.floor((toInt(nivel) - desde) / cada) : 0);
}

/**
 * Lo que da la tabla de una mascota a ese nivel, como lo comprueba la API: lo del amo, lo de la mascota y lo que aún no le
 * toca. Las de `sinAptitudes` (los `Id` de las filas que excluye su plantilla, el familiar mejorado no se comunica con los
 * animales de su mismo tipo; o una aptitud del amo, `EstadoMascota.sinAptitudes`: el explorador gnomo no comparte conjuros)
 * no las tiene nadie: las del amo van en `delAmoQueNo`. Una dote se gana como dote adicional si la cumple (`cumpleDote`) y
 * su monstruo no la tiene ya; si no la cumple, su `Alternativa`, si la tiene (el lobo de druida 9 gana el segundo mordisco
 * y no Ataque múltiple).
 */
export function aptitudesMascotaDelNivel<A extends MascotaAptitudNivel & { Alternativa?: Id_nombre | null; }>(
    aptitudes: readonly A[] | null | undefined,
    nivel: number,
    opciones: {
        cumpleDote: (idDote: number) => boolean;
        monstruoTieneDote: (idDote: number) => boolean;
        sinAptitudes?: ReadonlySet<number>;
    },
): AptitudesMascotaDelNivel<A> {
    const resultado: AptitudesMascotaDelNivel<A> = {
        delAmo: [], dotesDelAmo: [], especiales: [], dotes: [], especialesQueNo: [], dotesQueNo: [], delAmoQueNo: [],
    };
    (aptitudes ?? []).forEach((aptitud) => {
        const excluida = !!opciones.sinAptitudes?.has(toInt(aptitud.Id));
        const llega = !excluida && toInt(aptitud.Nivel) <= toInt(nivel);
        const alAmo = aptitud.Destinatario === 'amo' || aptitud.Destinatario === 'ambos';
        const aLaMascota = aptitud.Destinatario === 'mascota' || aptitud.Destinatario === 'ambos';
        if (aptitud.Especial) {
            if (alAmo && llega)
                resultado.delAmo.push(aptitud.Especial);
            if (alAmo && excluida)
                resultado.delAmoQueNo.push(toInt(aptitud.Especial.Id));
            if (aLaMascota)
                llega ? resultado.especiales.push(aptitud.Especial) : resultado.especialesQueNo.push(aptitud.Especial.Id);
            return;
        }
        if (!aptitud.Dote)
            return;
        if (alAmo && llega)
            resultado.dotesDelAmo.push(aptitud);
        if (!aLaMascota)
            return;
        const idDote = aptitud.Dote.Id;
        if (!opciones.cumpleDote(idDote)) {
            resultado.dotesQueNo.push(idDote);
            if (aptitud.Alternativa)
                llega ? resultado.especiales.push(aptitud.Alternativa) : resultado.especialesQueNo.push(aptitud.Alternativa.Id);
            return;
        }
        if (aptitud.Alternativa)
            resultado.especialesQueNo.push(aptitud.Alternativa.Id);
        if (!llega)
            resultado.dotesQueNo.push(idDote);
        else if (!opciones.monstruoTieneDote(idDote))
            resultado.dotes.push(aptitud.Dote);
    });
    return resultado;
}

/** Por qué no sale una mascota homebrew con el filtro Homebrew apagado (el selector del familiar y el del compañero). */
export const RAZON_MASCOTA_HOMEBREW = 'Es una opción homebrew y el filtro Homebrew está desactivado.';

/**
 * Lo común de juzgar las criaturas del catálogo de una mascota (`evaluarFamiliaresElegibilidad` y
 * `evaluarCompanerosElegibilidad`): sin las que no tienen id, cada una con su `evaluar` (`null`, la deja fuera), una por
 * `clave` (si se repite, la que vale) y por nombre.
 */
export function evaluarMascotasDelCatalogo<M, E extends { elegible: boolean; }>(
    mascotas: readonly M[] | null | undefined,
    { id, clave, nombre, evaluar }: { id: (m: M) => number; clave: (m: M) => string; nombre: (m: M) => unknown; evaluar: (m: M) => E | null; },
): E[] {
    const porClave = new Map<string, { mascota: M; evaluacion: E; }>();
    (Array.isArray(mascotas) ? mascotas : []).forEach((mascota) => {
        if (id(mascota) <= 0)
            return;
        const evaluacion = evaluar(mascota);
        if (!evaluacion)
            return;
        const k = clave(mascota);
        const previa = porClave.get(k);
        if (!previa || (!previa.evaluacion.elegible && evaluacion.elegible))
            porClave.set(k, { mascota, evaluacion });
    });
    return Array.from(porClave.values())
        .sort((a, b) => compararTexto(nombre(a.mascota), nombre(b.mascota)))
        .map((x) => x.evaluacion);
}
