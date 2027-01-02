import { Personaje, PersonajeTotales } from 'src/app/interfaces/personaje';
import { PersonajeParteDto, PersonajeTipoParteDto, PersonajeTotalDto } from 'src/app/interfaces/personajes-api';
import { modificadorConEquipo } from 'src/app/services/utils/caracteristicas-con-equipo';
import { textoConSigno, textoTipoBonificador } from 'src/app/services/utils/equipo-texto';
import { primerEntero, toArray, toNullableText, toNumber } from 'src/app/services/utils/normalizacion';
import { caracteristicasPerdidasDe } from 'src/app/services/utils/caracteristicas';
import { tamanoQueCuenta } from 'src/app/services/utils/tamano-efectivo';
import { partesDeSiempreDeRaciales } from 'src/app/services/utils/habilidades-raciales';
import { deCaracteristicaACifras, deCaracteristicaASalvacion } from 'src/app/services/utils/modificadores-de-caracteristica';
import { ORIGEN_EPICO } from 'src/app/services/utils/niveles-epicos';

export type TipoSalvacion = 'fortaleza' | 'reflejos' | 'voluntad';

const ETIQUETA_TIPO: Record<PersonajeTipoParteDto, string> = {
    caracteristica: 'Característica',
    ataqueBase: 'Ataque base',
    tamano: 'Tamaño',
    clase: 'Clase',
    epico: ORIGEN_EPICO,
    varios: 'Varios',
    rangos: 'Rangos',
    rangosGratuitos: 'Rangos gratuitos',
    rangosVarios: 'Rangos varios',
    sinergia: 'Sinergia',
    armadura: 'Penalizador de armadura',
    equipo: 'Equipo',
    base: 'Base',
    bonificador: 'Bonificador',
};

/**
 * Los totales de la ficha (iniciativa, presa y salvaciones): los que da hechos la API (`Totales`) o, en el borrador de
 * la creación, que aún no está en la API, calculados con su misma regla («Cómo se calcula cada total» en
 * `docs/publica/endpoints/personajes.md`).
 */
export function totalesPersonaje(pj: Personaje | null | undefined): PersonajeTotales {
    return pj?.Totales ?? totalesDelBorrador(pj);
}

/**
 * Los totales con el borrador del motor (`totalesDelBorrador`: características, clase, épico, tamaño y varios, con su
 * misma regla) y el equipo de los de la ficha (`previos`, las partes `equipo` de la API, que el motor no calcula): la
 * subida, desde que aplica el nivel nuevo, cuando los de la API son los de antes. Rehacerlos otra vez da lo mismo.
 */
export function totalesConElBorrador(pj: Personaje, previos: PersonajeTotales): PersonajeTotales {
    const borrador = totalesDelBorrador(pj);
    return {
        iniciativa: conElEquipo(borrador.iniciativa, previos.iniciativa),
        presa: borrador.presa ? conElEquipo(borrador.presa, previos.presa) : null,
        salvaciones: {
            fortaleza: conElEquipo(borrador.salvaciones.fortaleza, previos.salvaciones?.fortaleza),
            reflejos: conElEquipo(borrador.salvaciones.reflejos, previos.salvaciones?.reflejos),
            voluntad: conElEquipo(borrador.salvaciones.voluntad, previos.salvaciones?.voluntad),
        },
    };
}

/** El total del borrador con las partes `equipo` del de la ficha (las que suman y las condicionales). */
function conElEquipo(borrador: PersonajeTotalDto, previo: PersonajeTotalDto | null | undefined): PersonajeTotalDto {
    const equipo = partesDe(previo, 'equipo');
    const condicionales = [...toArray<PersonajeParteDto>(borrador.condicionales),
        ...toArray<PersonajeParteDto>(previo?.condicionales).filter((parte) => parte?.tipo === 'equipo')];
    const total: PersonajeTotalDto = sumar([...borrador.desglose, ...equipo]);
    if (condicionales.length > 0)
        total.condicionales = condicionales;
    return total;
}

/** Un total de la API (`{ total, desglose }`), o `null` si no viene. Las partes del equipo traen su `bonificador`. */
export function normalizarTotal(raw: any): PersonajeTotalDto | null {
    if (!raw || typeof raw !== 'object')
        return null;
    const total: PersonajeTotalDto = {
        total: toNumber(raw.total),
        desglose: toArray<PersonajeParteDto>(raw.desglose).map(normalizarParte),
    };
    // Lo condicional de las salvaciones y de las habilidades (`condicionales`) no se suma.
    const condicionales = toArray<PersonajeParteDto>(raw.condicionales).map(normalizarParte);
    if (condicionales.length > 0)
        total.condicionales = condicionales;
    return total;
}

/** Las partes de una cifra que llegan sueltas, sin su total. */
export const normalizarPartes = (raw: unknown): PersonajeParteDto[] => toArray<PersonajeParteDto>(raw).map(normalizarParte);

function normalizarParte(parte: any): PersonajeParteDto {
    const normalizada: PersonajeParteDto = {
        tipo: parte?.tipo,
        origen: toNullableText(parte?.origen),
        valor: toNumber(parte?.valor),
    };
    const bonificador = toNullableText(parte?.bonificador);
    if (bonificador !== null)
        normalizada.bonificador = bonificador;
    const condicion = toNullableText(parte?.condicion);
    if (condicion !== null)
        normalizada.condicion = condicion;
    return normalizada;
}

export function totalVacio(): PersonajeTotalDto {
    return { total: 0, desglose: [] };
}

/**
 * Lo que suman las partes de un `tipo` (la de clase, la de varios…), para enseñarlas por separado; con varios, las de
 * todos (la hoja en PDF, que junta la parte «Épico» con la de clase o con la de varios).
 */
export function sumarPartes(total: PersonajeTotalDto | null | undefined, ...tipos: PersonajeTipoParteDto[]): number {
    return tipos.reduce((suma, tipo) => suma + partesDe(total, tipo).reduce((acc, parte) => acc + toNumber(parte?.valor), 0), 0);
}

/** Los orígenes conocidos de las partes de un `tipo` («Clérigo nivel 5», «Gran fortaleza»…). */
export function origenesDePartes(total: PersonajeTotalDto | null | undefined, tipo: PersonajeTipoParteDto): string[] {
    return partesDe(total, tipo)
        .map((parte) => `${parte?.origen ?? ''}`.trim())
        .filter((origen) => origen.length > 0);
}

/** Las partes de un `tipo` como los modificadores `{ valor, origen }` de la ficha (origen vacío si no se sabe). */
export function modificadoresDePartes(
    total: PersonajeTotalDto | null | undefined,
    tipo: PersonajeTipoParteDto,
): { valor: number; origen: string; }[] {
    return partesDe(total, tipo).map((parte) => ({
        valor: toNumber(parte?.valor),
        origen: `${parte?.origen ?? ''}`.trim(),
    }));
}

/**
 * El desglose en una línea por parte («Destreza +1», «Cota de mallas +5 (armadura)», sin nada si no tiene tipo); si la parte no dice su origen, se
 * nombra por su tipo. Con otro `separador` (« · »), todo en una línea.
 */
export function textoDesglose(total: PersonajeTotalDto | null | undefined, separador = '\n'): string {
    const linea = (parte: PersonajeParteDto, entreParentesis: string) => {
        const origen = `${parte?.origen ?? ''}`.trim() || ETIQUETA_TIPO[parte?.tipo] || 'Varios';
        return `${origen} ${textoConSigno(toNumber(parte?.valor))}${entreParentesis.length > 0 ? ` (${entreParentesis})` : ''}`;
    };
    // Lo condicional va detrás, con su condición, y no cuenta en el total.
    return [
        ...toArray<PersonajeParteDto>(total?.desglose).map((parte) => linea(parte, textoTipoBonificador(parte?.bonificador))),
        ...toArray<PersonajeParteDto>(total?.condicionales).map((parte) => linea(parte, `solo ${`${parte?.condicion ?? ''}`.trim().toLowerCase()}`)),
    ].join(separador);
}

/**
 * Los rangos de una habilidad que cuentan como rangos (el total, las sinergias, los prerrequisitos y la hoja): los
 * comprados (`Rangos`) y los gratuitos por DG de sus rasgos (`Rangos_gratuitos`: el dragón zafiro, Trepar), que no se
 * guardan ni cuentan para el máximo por nivel.
 */
export function rangosConGratuitos(habilidad: { Rangos?: unknown; Rangos_gratuitos?: unknown; } | null | undefined): number {
    return toNumber(habilidad?.Rangos) + toNumber(habilidad?.Rangos_gratuitos);
}

/** «1 rango gratuito» o «N rangos gratuitos»: los de los rasgos de una habilidad, con su concordancia. */
export function textoRangosGratuitos(cantidad: number): string {
    return cantidad === 1 ? '1 rango gratuito' : `${cantidad} rangos gratuitos`;
}

/**
 * El total de una habilidad: el de la API o, en el borrador, sus rangos con los gratuitos (`rangosConGratuitos`) + rangos
 * varios + modificador de su característica + sus sinergias (`Bonos`).
 */
export function totalHabilidad(
    habilidad: {
        Total?: number; Mod_car?: number; Rangos?: number; Rangos_gratuitos?: number; Rangos_varios?: number; Bonos?: PersonajeParteDto[];
    } | null | undefined,
): number {
    if (habilidad?.Total !== undefined && habilidad?.Total !== null)
        return toNumber(habilidad.Total);
    return rangosConGratuitos(habilidad) + toNumber(habilidad?.Rangos_varios) + toNumber(habilidad?.Mod_car)
        + toArray<PersonajeParteDto>(habilidad?.Bonos).reduce((acc, parte) => acc + toNumber(parte?.valor), 0);
}

/**
 * Lo que suma a una habilidad además de sus rangos y su característica: sus rangos varios, las sinergias, el equipo, el
 * penalizador de la armadura… (la casilla «varios» de la hoja: así cuadra con su total).
 */
export function variosDeHabilidad(habilidad: Parameters<typeof totalHabilidad>[0]): number {
    return totalHabilidad(habilidad) - rangosConGratuitos(habilidad) - toNumber(habilidad?.Mod_car);
}

/** Si puede elegir 10 con ella aunque lo amenacen o lo distraigan, para su nota («elige 10 siempre»; con condición, cuándo). */
export function textoElegir10(habilidad: { Elegir_10?: { condicion: string | null; }[]; } | null | undefined): string {
    const suyas = habilidad?.Elegir_10 ?? [];
    if (suyas.length === 0)
        return '';
    return suyas.some((s) => !s.condicion) ? 'elige 10 siempre' : `elige 10 ${suyas.map((s) => s.condicion).join('; ')}`;
}

/** Los bonos de una habilidad en texto («Sinergia (Saltar) +2», «… +2 (solo para seguir rastros)»), para su nota. */
export function textoBonosHabilidad(habilidad: { Bonos?: PersonajeParteDto[]; Bonos_condicionales?: PersonajeParteDto[]; } | null | undefined): string {
    return textoDesglose({ total: 0, desglose: toArray(habilidad?.Bonos), condicionales: toArray(habilidad?.Bonos_condicionales) }, ' · ');
}

function partesDe(total: PersonajeTotalDto | null | undefined, tipo: PersonajeTipoParteDto): PersonajeParteDto[] {
    return toArray<PersonajeParteDto>(total?.desglose).filter((parte) => parte?.tipo === tipo);
}

function totalesDelBorrador(pj: Personaje | null | undefined): PersonajeTotales {
    const ataqueBase = primerEntero(pj?.Ataque_base);
    const tamano = tamanoQueCuenta(pj);
    return {
        iniciativa: sumar([
            parte('caracteristica', 'Destreza', modificadorConEquipo(pj, 'Destreza')),
            ...partesVarias('varios', pj?.Iniciativa_varios),
            ...partesDeSiempreDeRaciales(pj?.Raciales, 'iniciativa'),
            ...deCaracteristicaACifras(pj, 'iniciativa'),
        ]),
        presa: ataqueBase === null
            ? null
            : sumar([
                parte('ataqueBase', 'Ataque base', ataqueBase),
                // Sin Fuerza (el incorporal), la Destreza (Manual de monstruos, págs. 306-307), como la API.
                caracteristicasPerdidasDe(pj).Fuerza
                    ? parte('caracteristica', 'Destreza', modificadorConEquipo(pj, 'Destreza'))
                    : parte('caracteristica', 'Fuerza', modificadorConEquipo(pj, 'Fuerza')),
                // El bonificador épico de ataque: la presa es una tirada de ataque (Guía del DM, pág. 206), como la API.
                ...partesVarias('epico', [{ valor: pj?.Epico?.bonificadorAtaque, origen: ORIGEN_EPICO }]),
                // El tamaño que cuenta: el de la raza movido por sus aptitudes (`Tamano_efectivo`), como la ficha de la API.
                ...partesVarias('tamano', [{ valor: tamano?.modificadorPresa, origen: `Tamaño (${tamano?.nombre ?? ''})` }]),
                ...partesVarias('varios', pj?.Presa_varios),
                ...partesDeSiempreDeRaciales(pj?.Raciales, 'presa', 'ataque'),
                ...deCaracteristicaACifras(pj, 'presa', 'ataque'),
            ]),
        salvaciones: {
            fortaleza: salvacionDelBorrador('Constitución', modificadorConEquipo(pj, 'Constitucion'), pj?.Salvaciones?.fortaleza, pj?.Epico?.bonificadorSalvacion, deCaracteristicaASalvacion(pj, 'fortaleza')),
            reflejos: salvacionDelBorrador('Destreza', modificadorConEquipo(pj, 'Destreza'), pj?.Salvaciones?.reflejos, pj?.Epico?.bonificadorSalvacion, deCaracteristicaASalvacion(pj, 'reflejos')),
            voluntad: salvacionDelBorrador('Sabiduría', modificadorConEquipo(pj, 'Sabiduria'), pj?.Salvaciones?.voluntad, pj?.Epico?.bonificadorSalvacion, deCaracteristicaASalvacion(pj, 'voluntad')),
        },
    };
}

function salvacionDelBorrador(
    caracteristica: string,
    modificador: number | undefined,
    mods: { modsClaseos?: unknown; modsVarios?: unknown; } | undefined,
    epico: number | null | undefined,
    deCaracteristica: ReturnType<typeof deCaracteristicaASalvacion>,
): PersonajeTotalDto {
    const varios = toArray<any>(mods?.modsVarios);
    const esCondicional = (mod: any) => toNullableText(mod?.condicion) !== null;
    const total = sumar([
        parte('caracteristica', caracteristica, modificador),
        ...partesVarias('clase', mods?.modsClaseos),
        // El bonificador épico de salvación (Guía del DM, pág. 206), como la parte «Épico» de la API.
        ...partesVarias('epico', [{ valor: epico, origen: ORIGEN_EPICO }]),
        ...partesVarias('varios', varios.filter((mod) => !esCondicional(mod))),
        ...deCaracteristica.partes,
    ]);
    const condicionales = [...varios.filter(esCondicional)
        .map((mod) => ({ ...partesVarias('varios', [mod])[0], condicion: toNullableText(mod.condicion) }))
        .filter((item) => item.valor !== undefined), ...deCaracteristica.condicionales];
    if (condicionales.length > 0)
        total.condicionales = condicionales;
    return total;
}

function parte(tipo: PersonajeTipoParteDto, origen: string, valor: unknown): PersonajeParteDto {
    return { tipo, origen, valor: toNumber(valor) };
}

/** Los modificadores del borrador (`{ valor, origen }` o `{ Valor, Origen }`) que no valen 0, como partes de un `tipo`. */
function partesVarias(tipo: PersonajeTipoParteDto, mods: unknown): PersonajeParteDto[] {
    return toArray<any>(mods)
        .map((mod) => ({
            tipo,
            origen: `${mod?.origen ?? mod?.Origen ?? ''}`.trim() || null,
            valor: toNumber(mod?.valor ?? mod?.Valor),
        }))
        .filter((item) => item.valor !== 0);
}

function sumar(desglose: PersonajeParteDto[]): PersonajeTotalDto {
    return {
        total: desglose.reduce((acc, item) => acc + item.valor, 0),
        desglose,
    };
}
