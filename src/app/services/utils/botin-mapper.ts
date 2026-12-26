import {
    BotinDelGrupo, ConjuroQueIdentifica, DineroCogido, MotivoDelBotin, ObjetoCogido, ObjetoDelBotin, ObjetoDelTesoro, PartesIguales, PersonajeBreve,
    PersonajeDelBotin, SinIdentificarDeCampana, SinIdentificarDeFicha, TesoroTirado,
} from 'src/app/interfaces/botin';
import { idNombreFicha, textosNoVacios, toArray, toBoolean, toInt, toIntOrNull, toNullableText, toNumber, toNumberOrNull, toText } from './normalizacion';

/* Lo que responden las rutas del tesoro y del botín (`docs/publica/POBLACIONES_FRONT.md`), a los tipos de `interfaces/botin.ts`. */

const personaje = (raw: any): PersonajeBreve | null => raw ? idNombreFicha(raw) : null;

const motivo = (raw: any): MotivoDelBotin | null => raw ? { codigo: toText(raw.codigo), mensaje: toText(raw.mensaje) } : null;

function objetoTirado(raw: any): ObjetoDelTesoro {
    const { maldita, pieza } = raw ?? {};
    return {
        categoria: toText(raw?.categoria), pieza: pieza && typeof pieza === 'object' ? pieza : null, nombre: toText(raw?.nombre), valor: toNumber(raw?.valor),
        cantidad: toInt(raw?.cantidad, 1), magica: toBoolean(raw?.magica), notas: textosNoVacios(raw?.notas), parece: toText(raw?.parece),
        maldita: maldita ? { id: toInt(maldita.pieza?.id), nombre: toText(maldita.nombre) } : null,
    };
}

export function leerTesoro(raw: any): TesoroTirado {
    const m = raw?.monedas;
    return {
        semilla: toText(raw?.semilla),
        monedas: { pc: toNumber(m?.pc), pp: toNumber(m?.pp), po: toNumber(m?.po), ppt: toNumber(m?.ppt) },
        bienes: toArray(raw?.bienes).map((b: any) => ({ tipo: toText(b?.tipo), nombre: toText(b?.nombre), valor: toNumber(b?.valor) })),
        objetos: toArray(raw?.objetos).map(objetoTirado), avisos: textosNoVacios(raw?.avisos),
    };
}

/** Uno del botín o de lo que alguien lleva sin identificar; lo que es de verdad solo le llega al máster. */
export function leerObjetoDelBotin(raw: any): ObjetoDelBotin {
    return {
        id: toInt(raw?.id), sinIdentificar: toBoolean(raw?.sinIdentificar), parece: toNullableText(raw?.parece), nombre: toNullableText(raw?.nombre),
        cantidad: toInt(raw?.cantidad, 1), tesoro: toNullableText(raw?.tesoro), personaje: personaje(raw?.personaje), conSorbo: toBoolean(raw?.conSorbo),
        loDejo: personaje(raw?.loDejo),
        master: raw && 'descubierta' in raw ? {
            valor: toNumberOrNull(raw.valor), maldita: raw.maldita ? idNombreFicha(raw.maldita) : null, descubierta: toBoolean(raw.descubierta),
            tamano: toNullableText(raw.tamano), cargas: toIntOrNull(raw.pieza?.cargasRestantes),
        } : null,
    };
}

export function leerComoSeIdentifica(raw: unknown): ConjuroQueIdentifica[] {
    return toArray(raw).map((c: any) => ({
        idConjuro: toInt(c?.idConjuro), nombre: toText(c?.nombre), tiempo: toText(c?.tiempo), costePo: toNumber(c?.costePo), focoPo: toNumber(c?.focoPo),
        descubreLaMaldicion: c?.descubreLaMaldicion
            ? { porcentaje: toNumber(c.descubreLaMaldicion.porcentaje), porNivelDeLanzador: toBoolean(c.descubreLaMaldicion.porNivelDeLanzador) } : null,
    }));
}

export function leerBotin(raw: any): BotinDelGrupo {
    return {
        po: toNumber(raw?.po), puedeCambiarlo: toBoolean(raw?.puedeCambiarlo), objetos: toArray(raw?.objetos).map(leerObjetoDelBotin),
        personajes: toArray(raw?.personajes).map((p: any): PersonajeDelBotin => ({
            ...idNombreFicha(p), pnj: toBoolean(p?.pnj), sesionAbierta: toIntOrNull(p?.sesionAbierta), mio: toBoolean(p?.mio),
        })),
        cogido: {
            dinero: toArray(raw?.cogido?.dinero).map((d: any): DineroCogido => ({
                personaje: personaje(d?.personaje), mio: toBoolean(d?.mio), po: toNumber(d?.po), devolvible: toNumber(d?.devolvible), motivo: motivo(d?.motivo),
            })),
            objetos: toArray(raw?.cogido?.objetos).map((o: any): ObjetoCogido => ({
                id: toInt(o?.id), sinIdentificar: toBoolean(o?.sinIdentificar), parece: toNullableText(o?.parece), nombre: toNullableText(o?.nombre),
                cantidad: toInt(o?.cantidad, 1), tesoro: toNullableText(o?.tesoro), personaje: personaje(o?.personaje), mio: toBoolean(o?.mio),
                devolvibles: toInt(o?.devolvibles), motivo: motivo(o?.motivo),
            })),
        },
        comoSeIdentifica: leerComoSeIdentifica(raw?.comoSeIdentifica),
    };
}

export function leerSinIdentificarDeCampana(raw: any): SinIdentificarDeCampana {
    return { objetos: toArray(raw?.sinIdentificar).map(leerObjetoDelBotin), comoSeIdentifica: leerComoSeIdentifica(raw?.comoSeIdentifica) };
}

/** `sinIdentificar` de la ficha; `null` si no lleva nada. */
export function leerSinIdentificarDeFicha(raw: any): SinIdentificarDeFicha | null {
    const objetos = toArray(raw?.objetos).map((o: any) => ({
        id: toInt(o?.id), parece: toText(o?.parece), cantidad: toInt(o?.cantidad, 1), tesoro: toNullableText(o?.tesoro), conSorbo: toBoolean(o?.conSorbo),
    }));
    return objetos.length > 0 ? { objetos, comoSeIdentifica: leerComoSeIdentifica(raw?.comoSeIdentifica) } : null;
}

export function leerPartesIguales(raw: any): PartesIguales {
    return {
        po: toNumber(raw?.po),
        partes: toArray(raw?.partes).map((p: any) => ({ personaje: personaje(p?.personaje), po: toNumber(p?.po), seLoLleva: toBoolean(p?.seLoLleva) })),
    };
}
