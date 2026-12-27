import {
    CabeceraPoblacion, ConsultaConjuro, ConsultaEncargo, ConsultaVentas, DatosDelMaster, DatosPoblacion, DetalleMercancia, Encargo, EncargosCampana, FilaMercancia,
    MotivoComercio, OpcionEncargo, OpcionesPoblacion, PaginaMercancia, PasoDelTiempo, PiezaMaldita, PoblacionDetalle, PoblacionResumen,
    PoblacionesCampana, QuienPoblacion, TiendaPoblacion,
} from 'src/app/interfaces/comercio';
import {
    idNombreFicha, textosNoVacios, toArray, toBoolean, toInt, toIntOrNull, toNullableText, toNumber, toNumberOrNull, toText,
} from 'src/app/services/utils/normalizacion';
import { leerReglasIgnoradas } from 'src/app/services/utils/reglas-ignoradas';
import { leerAlcanceDelArma, leerDanosExtra, leerFortificacion, leerMunicion, leerQuienHace } from './personaje-equipo-mapper';

/*
 * Lo que responden las rutas de las poblaciones, las ventas y los encargos (`docs/publica/POBLACIONES_FRONT.md`), a los
 * tipos de `interfaces/comercio.ts`.
 */

const ids = (raw: unknown): number[] => toArray(raw).map((id) => toInt(id)).filter((id) => id > 0);

export function leerOpciones(raw: any): OpcionesPoblacion {
    return {
        mezclas: textosNoVacios(raw?.mezclas),
        razas: textosNoVacios(raw?.razas),
        tamanos: toArray(raw?.tamanos).map((t: any) => ({
            id: toInt(t?.id), nombre: toText(t?.nombre), habitantesMinimo: toInt(t?.habitantesMinimo),
            habitantesMaximo: toIntOrNull(t?.habitantesMaximo), limitePo: toNumber(t?.limitePo),
        })),
        mercancias: toArray(raw?.mercancias).map((m: any) => ({ clave: toText(m?.clave), nombre: toText(m?.nombre), magica: toBoolean(m?.magica) })),
    };
}

export function leerPoblaciones(raw: any): PoblacionesCampana {
    return {
        idCampana: toInt(raw?.idCampana),
        dia: toInt(raw?.dia),
        puedeCambiarlas: toBoolean(raw?.puedeCambiarlas),
        permitirTiendaGeneral: toBoolean(raw?.permitirTiendaGeneral, true),
        poblaciones: toArray(raw?.poblaciones).map((p: any): PoblacionResumen => ({
            id: toInt(p?.id), nombre: toNullableText(p?.nombre), tamano: toText(p?.tamano), habitantes: toInt(p?.habitantes),
            puerto: toBoolean(p?.puerto), limitePo: toNumberOrNull(p?.limitePo), visible: toBoolean(p?.visible), grupo: toBoolean(p?.grupo),
            revision: toInt(p?.revision),
        })),
    };
}

function cabecera(raw: any): CabeceraPoblacion {
    return {
        id: toInt(raw?.id), idCampana: toInt(raw?.idCampana), nombre: toNullableText(raw?.nombre), visible: toBoolean(raw?.visible),
        grupo: toBoolean(raw?.grupo), revision: toInt(raw?.revision), dia: toInt(raw?.dia),
    };
}

function tiendas(raw: unknown): TiendaPoblacion[] {
    return toArray(raw).map((t: any) => ({
        clave: toText(t?.clave), nombre: toText(t?.nombre), establecimientos: toInt(t?.establecimientos), magicas: toInt(t?.magicas),
        corrientes: toInt(t?.corrientes),
    }));
}

function quien(raw: any): QuienPoblacion | null {
    return raw && typeof raw === 'object'
        ? { idClase: toIntOrNull(raw.idClase), clase: toText(raw.clase), nivel: toInt(raw.nivel), nivelLanzador: toIntOrNull(raw.nivelLanzador) }
        : null;
}

function datosPoblacion(p: any): DatosPoblacion {
    return {
        tamano: toText(p?.tamano), habitantes: toInt(p?.habitantes), puerto: toBoolean(p?.puerto), conjurosSeguros: toIntOrNull(p?.conjurosSeguros),
        razas: toArray(p?.razas).map((raza: any) => toText(typeof raza === 'string' ? raza : raza?.raza)),
        dineroAOjo: typeof p?.dinero === 'string' ? p.dinero : '',
    };
}

function datosDelMaster(raw: any): DatosDelMaster | null {
    const p = raw?.poblacion;
    // La del jugador lleva el dinero en palabras y no dice cómo se hizo.
    if (!p?.dinero || typeof p.dinero !== 'object')
        return null;
    const paso = raw?.ultimoPaso;
    return {
        limitePo: toNumber(p.limitePo),
        dinero: { total: toNumber(p.dinero.total), disponible: toNumber(p.dinero.disponible) },
        mezcla: toText(p.mezcla),
        razas: toArray(p.razas).map((r: any) => ({ raza: toText(r?.raza), cuantos: toInt(r?.cuantos) })),
        centrosDePoder: toArray(p.centrosDePoder).map((c: any) => ({ tipo: toText(c?.tipo), alineamiento: toText(c?.alineamiento) })),
        condestable: toBoolean(p.condestable?.hay) ? toText(p.condestable?.quien) : '',
        guardias: toInt(p.guardias), milicia: toInt(p.milicia),
        gente: toArray(p.gente).map((g: any) => ({
            idClase: toInt(g?.idClase), clase: toText(g?.clase),
            niveles: toArray(g?.niveles).map((n: any) => ({ nivel: toInt(n?.nivel), cuantos: toInt(n?.cuantos) })),
        })),
        lanzan: toArray(p.lanzan).map((l: any) => ({ ...quien(l)!, conjurosHasta: toIntOrNull(l?.conjurosHasta) })),
        crean: toArray(p.crean).map((c: any) => ({ ...quien(c)!, idDote: toInt(c?.idDote), dote: toText(c?.dote) })),
        semilla: toText(raw?.semilla), manuales: ids(raw?.manuales), sobra: textosNoVacios(raw?.sobra), falta: textosNoVacios(raw?.falta),
        malditos: toNumber(raw?.malditos),
        tiradas: { huecos: toInt(raw?.tiradas?.huecos), demasiadoCaras: toInt(raw?.tiradas?.descartes?.por_encima_del_limite) },
        ultimoPaso: paso ? { dias: toInt(paso.dias), nuevas: toInt(paso.nuevas), retiradas: toInt(paso.retiradas) } : null,
    };
}

export function leerPoblacion(raw: any): PoblacionDetalle {
    return { ...cabecera(raw), datos: datosPoblacion(raw?.poblacion), tiendas: tiendas(raw?.tiendas), master: datosDelMaster(raw) };
}

function detalleMercancia(raw: any): DetalleMercancia | null {
    if (!raw)
        return null;
    const { arma, armadura } = raw;
    return {
        encantamientos: toArray(raw.encantamientos).map((e: any) => ({ ...idNombreFicha(e), cabeza: toInt(e?.cabeza, 1) })),
        material: raw.material ? idNombreFicha(raw.material) : null,
        tamano: raw.tamano ? idNombreFicha(raw.tamano) : null,
        conjuro: raw.conjuro ? idNombreFicha(raw.conjuro) : null,
        arma: arma ? {
            dano: toNullableText(arma.dano), critico: toNullableText(arma.critico), ataque: toInt(arma.ataque), ataque2: toIntOrNull(arma.ataque2),
            danosExtra: leerDanosExtra(arma.danosExtra), ...leerAlcanceDelArma(arma),
        } : null,
        armadura: armadura ? {
            esEscudo: toBoolean(armadura.esEscudo), ca: toInt(armadura.ca), bonDes: toIntOrNull(armadura.bonDes), penalizador: toInt(armadura.penalizador),
            falloArcano: toInt(armadura.falloArcano),
        } : null,
        municion: leerMunicion(raw.municion),
        fortificacion: leerFortificacion(raw.fortificacion),
    };
}

export function leerMercancia(raw: any): PaginaMercancia {
    return {
        ...cabecera(raw),
        total: toInt(raw?.total),
        tiendas: tiendas(raw?.tiendas),
        mercancia: toArray(raw?.mercancia).map((m: any): FilaMercancia => ({
            ids: textosNoVacios(m?.ids), seCompraCon: m?.seCompraCon, pieza: m?.pieza && typeof m.pieza === 'object' ? m.pieza : null, detalle: detalleMercancia(m?.detalle),
            nombre: toText(m?.nombre),
            precio: toNumber(m?.precio), peso: toNumberOrNull(m?.peso), manuales: ids(m?.manuales), tiendas: textosNoVacios(m?.tiendas), magica: toBoolean(m?.magica), unidades: toIntOrNull(m?.unidades),
            nueva: toBoolean(m?.nueva), precioOriginal: toNumberOrNull(m?.precioOriginal), notas: textosNoVacios(m?.notas),
            maldita: m?.maldita ? { nombre: toText(m.maldita.nombre) } : null, seVaElDia: toIntOrNull(m?.seVaElDia),
        })),
    };
}

export function leerPasoDelTiempo(raw: any): PasoDelTiempo {
    return {
        dia: toInt(raw?.dia),
        poblaciones: toArray(raw?.poblaciones).map((p: any) => ({
            id: toInt(p?.id), nombre: toNullableText(p?.nombre), nuevas: toInt(p?.nuevas), retiradas: toInt(p?.retiradas),
        })),
    };
}

function motivos(raw: unknown): MotivoComercio[] {
    return toArray(raw).map((m: any) => ({ codigo: toText(m?.codigo), mensaje: toText(m?.mensaje), loPermiteElMaster: m?.loPermiteElMaster !== false }))
        .filter((m) => m.mensaje.length > 0);
}

export function leerConsultaConjuro(raw: any): ConsultaConjuro {
    return {
        puede: toBoolean(raw?.puede), motivos: motivos(raw?.motivos), nombre: toText(raw?.nombre), precio: toNumberOrNull(raw?.precio),
        nivelConjuro: toIntOrNull(raw?.nivelConjuro), nivelLanzador: toIntOrNull(raw?.nivelLanzador), loHace: quien(raw?.loHace),
    };
}

export function leerEncargo(raw: any): Encargo {
    return {
        id: toInt(raw?.id), quien: leerQuienHace(raw?.quien), que: raw?.que === 'mejora' ? 'mejora' : 'nueva',
        nombre: toText(raw?.nombre), idPersonajeEquipo: toIntOrNull(raw?.idPersonajeEquipo), idPoblacion: toIntOrNull(raw?.idPoblacion),
        lugar: toNullableText(raw?.lugar), po: toNumber(raw?.po), px: toInt(raw?.px), dias: toInt(raw?.dias), diaEntrega: toInt(raw?.diaEntrega),
        enCurso: raw?.estado === 'en_curso', faltan: Math.max(0, toInt(raw?.faltan)), listo: toBoolean(raw?.listo),
        personaje: raw?.personaje ? idNombreFicha(raw.personaje) : null,
    };
}

export function leerEncargosCampana(raw: any): EncargosCampana {
    return { dia: toInt(raw?.dia), encargos: toArray(raw?.encargos).map(leerEncargo) };
}

function opcion(raw: any): OpcionEncargo {
    return {
        puede: toBoolean(raw?.puede), motivos: motivos(raw?.motivos), po: toNumber(raw?.po), px: toInt(raw?.px), dias: toInt(raw?.dias),
        diaEntrega: toInt(raw?.diaEntrega),
    };
}

export function leerConsultaEncargo(raw: any): ConsultaEncargo {
    const el = raw?.personaje;
    return {
        que: raw?.que === 'mejora' ? 'mejora' : 'nueva', nombre: toText(raw?.nombre), dia: toInt(raw?.dia), precio: toNumber(raw?.precio),
        desglose: { queda: toNumber(raw?.desglose?.queda), yaVale: toNumber(raw?.desglose?.yaVale) },
        poblacion: raw?.poblacion ? { ...opcion(raw.poblacion), loHace: quien(raw.poblacion.loHace) } : null,
        personaje: {
            ...opcion(el),
            requisitos: toArray(el?.requisitos).map((r: any) => ({
                que: toText(r?.que), nombre: toText(r?.nombre), cumple: toBoolean(r?.cumple), tiene: toText(r?.tiene), noBajaDe: toIntOrNull(r?.noBajaDe), conAyuda: !!r?.ayuda,
            })),
            desglose: {
                materiales: toNumber(el?.desglose?.materiales), piezaSinMagia: toNumber(el?.desglose?.piezaSinMagia), ayuda: toNumber(el?.desglose?.ayuda),
            },
            aComprobar: toNullableText(el?.aComprobar),
        },
        reglasIgnoradas: leerReglasIgnoradas(raw?.reglasIgnoradas),
    };
}

export function leerConsultaVentas(raw: any): ConsultaVentas {
    return {
        total: toNumber(raw?.total),
        piezas: toArray(raw?.piezas).map((p: any) => ({
            idPersonajeEquipo: toInt(p?.idPersonajeEquipo), nombre: toText(p?.nombre), cantidad: toInt(p?.cantidad), elegida: toBoolean(p?.elegida),
            daPorUnidad: toNumberOrNull(p?.daPorUnidad), compran: toInt(p?.compran), po: toNumber(p?.po), mensaje: toNullableText(p?.mensaje),
        })),
    };
}

export function leerMalditos(raw: any): PiezaMaldita[] {
    return toArray(raw?.malditos).map((m: any) => ({
        idPersonajeEquipo: toInt(m?.idPersonajeEquipo), personaje: idNombreFicha(m?.personaje), parece: toText(m?.parece), es: idNombreFicha(m?.es),
    }));
}
