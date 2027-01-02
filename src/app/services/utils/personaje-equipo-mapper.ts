import { QuienHace } from 'src/app/interfaces/comercio';
import {
    DanoExtraDto,
    FortificacionDto,
    IncrementoDistanciaDto,
    MejoraPorPoderDto,
    PersonajeAtaqueConArmaDto,
    PersonajeDefensaTotalesDto,
    PersonajeDineroDto,
    ConsumoDePieza,
    PersonajeEquipoPiezaDto,
    PersonajeModificadorEquipoDto,
    PersonajeNombreIdDto,
    PersonajeTipoPiezaDto,
} from 'src/app/interfaces/personajes-api';
import { textosNoVacios, toArray, toBoolean, toNullableText, toNumber, toNumberOrNull, toText } from 'src/app/services/utils/normalizacion';
import { normalizarPartes, normalizarTotal, totalVacio } from 'src/app/services/utils/personaje-totales';

/*
 * El equipo de la ficha que da la API (`equipo`, `modificadoresEquipo`, `defensa`, `pesoEquipo` y `dinero` de
 * `PersonajeDetalle`; `docs/publica/endpoints/personajes.md`, «El equipo de la ficha»).
 */

const TIPOS_PIEZA: ReadonlySet<string> = new Set(['arma', 'armadura', 'objeto', 'municion']);

function ref(raw: any): PersonajeNombreIdDto | null {
    if (!raw || typeof raw !== 'object')
        return null;
    return { id: toNumber(raw.id), nombre: toText(raw.nombre) };
}

function elementoBase(raw: any): PersonajeEquipoPiezaDto['elementoBase'] {
    const base = ref(raw);
    if (!base)
        return null;
    return { ...base, tipo: `${raw?.tipo ?? ''}` === 'armadura' ? 'armadura' : 'arma' };
}

function normalizarConsumo(raw: any): ConsumoDePieza | null {
    const como = `${raw?.como ?? ''}`;
    return como === 'efecto' || como === 'cargas' || como === 'unidad'
        ? { como, cargas: toNumberOrNull(raw.cargas), condicion: toNullableText(raw.condicion) } : null;
}

/** Quién hace un encargo; también lo leen los del comercio (`comercio-mapper`). */
export function leerQuienHace(raw: unknown): QuienHace {
    return raw === 'personaje' ? 'personaje' : 'poblacion';
}

function encargoDeLaPieza(raw: any): PersonajeEquipoPiezaDto['encargo'] {
    return raw && typeof raw === 'object'
        ? {
            id: toNumber(raw.id), nombre: toText(raw.nombre), quien: leerQuienHace(raw.quien),
            lugar: toNullableText(raw.lugar), diaEntrega: toNumber(raw.diaEntrega), listo: toBoolean(raw.listo),
        }
        : null;
}

export function normalizarPiezasEquipo(raw: any): PersonajeEquipoPiezaDto[] {
    return toArray(raw).map((pieza: any) => {
        const tipo = `${pieza?.tipo ?? ''}`;
        return {
            id: toNumber(pieza?.id),
            orden: toNumber(pieza?.orden),
            tipo: (TIPOS_PIEZA.has(tipo) ? tipo : 'objeto') as PersonajeTipoPiezaDto,
            elemento: ref(pieza?.elemento),
            nombre: toText(pieza?.nombre),
            cantidad: Math.max(1, toNumber(pieza?.cantidad, 1)),
            equipado: toBoolean(pieza?.equipado),
            llevado: pieza?.llevado !== false,
            ranura: ref(pieza?.ranura),
            empunadura: ref(pieza?.empunadura),
            tamano: ref(pieza?.tamano),
            material: ref(pieza?.material),
            granCalidad: toBoolean(pieza?.granCalidad),
            bonificadorMejora: toNumber(pieza?.bonificadorMejora),
            bonificadorMejora2: toNumberOrNull(pieza?.bonificadorMejora2),
            indiceFuerza: toNumberOrNull(pieza?.indiceFuerza),
            encantamientos: toArray(pieza?.encantamientos).map((enc: any) => ({
                id: toNumber(enc?.id),
                nombre: toText(enc?.nombre),
                cabeza: toNumber(enc?.cabeza, 1),
            })),
            conjuro: ref(pieza?.conjuro),
            nivelConjuro: toNumberOrNull(pieza?.nivelConjuro),
            nivelLanzador: toNumberOrNull(pieza?.nivelLanzador),
            sumaAlConjuro: pieza?.sumaAlConjuro && typeof pieza.sumaAlConjuro === 'object'
                ? {
                    cd: toNumber(pieza.sumaAlConjuro.cd),
                    nivelLanzador: toNumber(pieza.sumaAlConjuro.nivelLanzador),
                    segunSalvacion: toBoolean(pieza.sumaAlConjuro.segunSalvacion),
                }
                : null,
            cargasRestantes: toNumberOrNull(pieza?.cargasRestantes),
            consumo: normalizarConsumo(pieza?.consumo),
            notas: toNullableText(pieza?.notas),
            encargo: encargoDeLaPieza(pieza?.encargo),
            poderes: toArray(pieza?.poderes).map(ref).filter((poder): poder is PersonajeNombreIdDto => poder !== null),
            peso: toNumberOrNull(pieza?.peso),
            elementoBase: elementoBase(pieza?.elementoBase),
            arma: pieza?.arma && typeof pieza.arma === 'object'
                ? {
                    dano: toNullableText(pieza.arma.dano),
                    critico: toNullableText(pieza.arma.critico),
                    ataques: toArray(pieza.arma.ataques).map(normalizarAtaqueConArma),
                    ...leerAlcanceDelArma(pieza.arma),
                }
                : null,
            municion: leerMunicion(pieza?.municion),
            fortificacion: leerFortificacion(pieza?.fortificacion),
            armadura: pieza?.armadura && typeof pieza.armadura === 'object'
                ? {
                    esEscudo: toBoolean(pieza.armadura.esEscudo),
                    ca: toNumber(pieza.armadura.ca),
                    bonDes: toNumberOrNull(pieza.armadura.bonDes),
                    penalizador: toNumber(pieza.armadura.penalizador),
                    falloArcano: toNumber(pieza.armadura.falloArcano),
                }
                : null,
        };
    });
}

/** Los dados que añaden las aptitudes de un arma o de una munición (`danosExtra`). */
export function leerDanosExtra(raw: any): DanoExtraDto[] {
    return toArray(raw).map((extra: any) => ({
        dados: toText(extra?.dados), tipoDano: toNullableText(extra?.tipoDano?.nombre), condicion: toNullableText(extra?.condicion),
        ...(toNumberOrNull(extra?.cabeza) === null ? {} : { cabeza: toNumber(extra.cabeza) }),
    }));
}

/** Lo que una munición añade al arma que la dispara; `null` en lo demás. */
export function leerMunicion(raw: any): { danosExtra: DanoExtraDto[]; } | null {
    return raw ? { danosExtra: leerDanosExtra(raw.danosExtra) } : null;
}

/** El incremento de distancia y la mejora por puntos de poder de un arma (`PersonajeArmaAlcance`), en la ficha y en una tienda. */
export function leerAlcanceDelArma(arma: any): { incrementoDistancia: IncrementoDistanciaDto | null; mejoraPorPoder: MejoraPorPoderDto | null; } {
    const incremento = arma?.incrementoDistancia;
    const poder = arma?.mejoraPorPoder;
    return {
        incrementoDistancia: incremento ? {
            pies: toNumber(incremento.pies), maximo: toNumber(incremento.maximo), origenes: textosNoVacios(incremento.origenes),
            condicionales: toArray(incremento.condicionales).map((c: any) => ({
                origen: toText(c?.origen), condicion: toText(c?.condicion), pies: toNumber(c?.pies), maximo: toNumber(c?.maximo),
            })),
        } : null,
        mejoraPorPoder: poder ? {
            origen: toText(poder.origen), puntos: toNumber(poder.puntos), mejora: toNumber(poder.mejora),
            tramos: toArray(poder.tramos).map((t: any) => ({ desde: toNumber(t?.desde), mejora: toNumber(t?.mejora) })),
        } : null,
    };
}

/** Lo que protege de los críticos y de los ataques furtivos, en la defensa, en una pieza y en una tienda; `null`, nada. */
export function leerFortificacion(raw: any): FortificacionDto | null {
    if (!raw)
        return null;
    const suya = (p: any) => ({
        origen: toText(p?.origen), porcentaje: toNumber(p?.porcentaje), solo: p?.solo === 'criticos' || p?.solo === 'furtivos' ? p.solo : null,
    });
    return {
        criticos: toNumber(raw.criticos), furtivos: toNumber(raw.furtivos),
        origenes: toArray(raw.origenes).map((p: any) => ({ ...suya(p), cuenta: toBoolean(p?.cuenta) })),
        condicionales: toArray(raw.condicionales).map((p: any) => ({ ...suya(p), condicion: toText(p?.condicion) })),
    };
}

/** Un ataque de un arma del equipo (`arma.ataques`) o de un arma natural (`Ataques`). */
export function normalizarAtaqueConArma(raw: any): PersonajeAtaqueConArmaDto {
    const dano = normalizarTotal(raw?.dano);
    return {
        uso: raw?.uso,
        cabeza: toNumberOrNull(raw?.cabeza),
        texto: toNullableText(raw?.texto),
        ataque: normalizarTotal(raw?.ataque),
        dano: dano && { ...dano, texto: toText(raw.dano.texto), minimo: toNumberOrNull(raw.dano.minimo) },
        critico: leerCritico(raw?.critico),
        danosExtra: leerDanosExtra(raw?.danosExtra),
        condicionales: { ataque: normalizarPartes(raw?.condicionales?.ataque), dano: normalizarPartes(raw?.condicionales?.dano) },
    };
}

/** El crítico de un ataque o de un arma natural; `null` si no hace críticos. */
export function leerCritico(raw: any): PersonajeAtaqueConArmaDto['critico'] {
    return raw ? {
        texto: toText(raw.texto), origenes: textosNoVacios(raw.origenes),
        condicionales: toArray(raw.condicionales).map((c: any) => ({ condicion: toText(c?.condicion), texto: toText(c?.texto) })),
    } : null;
}

export function normalizarModificadoresEquipo(raw: any): PersonajeModificadorEquipoDto[] {
    return toArray(raw).map((mod: any) => {
        const tipo = ref(mod?.tipoBonificador);
        return {
            origen: toText(mod?.origen),
            objetivo: ref(mod?.objetivo),
            tipoBonificador: tipo ? { ...tipo, apila: toBoolean(mod?.tipoBonificador?.apila) } : null,
            valor: toNumber(mod?.valor),
            caracteristica: ref(mod?.caracteristica),
            habilidad: ref(mod?.habilidad),
            extra: ref(mod?.extra),
            habilidadCustom: ref(mod?.habilidadCustom),
            tipoDano: ref(mod?.tipoDano),
            supera: toNullableText(mod?.supera),
            condicion: toNullableText(mod?.condicion),
            soloSuArma: toBoolean(mod?.soloSuArma),
            ambito: toNullableText(mod?.ambito),
            sumado: toBoolean(mod?.sumado),
        };
    });
}

/** La defensa de la ficha; `null` si la API no la trae (fichas anteriores a la familia 1). */
export function normalizarDefensa(raw: any): PersonajeDefensaTotalesDto | null {
    if (!raw || typeof raw !== 'object')
        return null;
    return {
        ca: normalizarTotal(raw.ca) ?? totalVacio(),
        toque: normalizarTotal(raw.toque) ?? totalVacio(),
        desprevenido: normalizarTotal(raw.desprevenido) ?? totalVacio(),
        destrezaMaxima: toNumberOrNull(raw.destrezaMaxima),
        penalizadorArmadura: toNumber(raw.penalizadorArmadura),
        falloConjuroArcano: toNumber(raw.falloConjuroArcano),
        fortificacion: leerFortificacion(raw.fortificacion),
    };
}

export function normalizarDinero(raw: any): PersonajeDineroDto | null {
    if (!raw || typeof raw !== 'object')
        return null;
    return { po: toNumber(raw.po), dineroInicial: toNumber(raw.dineroInicial) };
}
