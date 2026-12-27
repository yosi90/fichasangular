import { nombreDeManual } from 'src/app/components/detalles/ficha/ficha';
import { CampaignPurchasePolicy } from 'src/app/interfaces/campaign-management';
import { Manual } from 'src/app/interfaces/manual';
import { TipoDeMascota } from 'src/app/interfaces/sesiones';
import { normalizarTexto, toInt } from './normalizacion';

/** Lo que hace falta de un elemento para saber de qué manual es: su referencia (con id) o, en la raza y el conjuro, su nombre con la página. */
export interface ConManual {
    Nombre?: string;
    Manual?: string | { Id?: number | null; Nombre?: string | null; } | null;
}

/** La marca de lo que es de otro manual, para quien puede elegirlo igualmente. */
export const MARCA_MANUAL_NO_ADMITIDO = 'Manual no admitido';

/**
 * Los manuales de los que puede salir lo de un personaje (`politicaCreacion.manualesAdmitidos`), con la misma regla que la
 * API (`utils/manuales_de_campana.py`, `400 manual_no_admitido`): cuenta todo lo que se elige y tiene manual, oficial o no;
 * lo que no lo tiene, no. Es el único filtro por manual: lo miran la creación, las sesiones y el motor.
 */
export class ManualesDeLaCampana {
    private readonly admitidos: ReadonlySet<number>;
    private readonly idPorNombre: ReadonlyMap<string, number>;
    private readonly filtradas = new WeakMap<readonly ConManual[], readonly ConManual[]>();

    /** `saltable`, para el máster de la campaña: se salta sus reglas y ve marcado lo que ella no admite. */
    constructor(ids: readonly number[], private readonly catalogo: readonly Pick<Manual, 'Id' | 'Nombre'>[], readonly saltable: boolean) {
        this.admitidos = new Set(ids.map((id) => toInt(id)));
        this.idPorNombre = new Map(catalogo.map((manual) => [normalizarTexto(manual.Nombre, true), toInt(manual.Id)]));
    }

    admite(elemento: ConManual | null | undefined): boolean {
        const id = this.idDelManual(elemento?.Manual);
        return id <= 0 || this.admitidos.has(id);
    }

    /** Lo que sale de varios a la vez, por sus `idManual`: una pieza con su material y sus aptitudes. */
    admiteTodos(ids: readonly number[]): boolean {
        return ids.every((id) => this.admite({ Manual: { Id: id } }));
    }

    /** Si se le ofrece a quien crea el personaje. */
    ofrece(elemento: ConManual | null | undefined): boolean {
        return this.saltable || this.admite(elemento);
    }

    /** Lo que se ofrece de una lista (la misma lista mientras no cambie, para las que se leen al pintar). */
    ofrecidos<T extends ConManual>(lista: readonly T[]): T[] {
        if (this.saltable)
            return lista as T[];
        const guardada = this.filtradas.get(lista);
        if (guardada)
            return guardada as T[];
        const ofrecidos = lista.filter((elemento) => this.admite(elemento));
        this.filtradas.set(lista, ofrecidos);
        return ofrecidos;
    }

    marca(elemento: ConManual | null | undefined): string {
        return this.admite(elemento) ? '' : MARCA_MANUAL_NO_ADMITIDO;
    }

    /** Con los de esos elementos también, y sin poder saltárselos: lo que consigue quien ya usa esos manuales (la compra). */
    con(elementos: readonly (ConManual | null | undefined)[]): ManualesDeLaCampana {
        return new ManualesDeLaCampana([...this.admitidos, ...elementos.map((uno) => this.idDelManual(uno?.Manual))], this.catalogo, false);
    }

    private idDelManual(manual: ConManual['Manual']): number {
        const id = typeof manual === 'object' ? toInt(manual?.Id) : 0;
        if (id > 0)
            return id;
        const nombre = nombreDeManual(manual);
        return nombre ? this.idPorNombre.get(normalizarTexto(nombre, true)) ?? 0 : 0;
    }
}

/**
 * Los de un personaje guardado, para lo que consigue después: los que admite su campaña y los que ya usa, que le valen
 * igual. `null`, cualquiera. `saltable`, si apunta el máster.
 */
export function manualesDelPersonaje(politica: Partial<Pick<CampaignPurchasePolicy, 'manualesAdmitidos' | 'manualesQueUsa'>> | null | undefined,
    catalogo: readonly Pick<Manual, 'Id' | 'Nombre'>[], saltable: boolean): ManualesDeLaCampana | null {
    const admitidos = politica?.manualesAdmitidos;
    return admitidos?.length ? new ManualesDeLaCampana([...admitidos, ...(politica?.manualesQueUsa ?? [])], catalogo, saltable) : null;
}

export function unirMarcas(...marcas: (string | undefined)[]): string {
    return marcas.filter(Boolean).join(' · ');
}

/** Qué mascotas se ofrecen y cuáles van marcadas para quien se puede saltar la regla. */
export interface LimiteDeMascotas {
    ofrece(criatura: ConManual): boolean;
    marca(criatura: ConManual): string;
}

/**
 * El familiar y el compañero cuentan por su manual y por el de su plantilla. La montura no cuenta, como en la API: `null`,
 * como sin manuales que mirar.
 */
export function limiteDeMascotas(tipo: TipoDeMascota, manuales: ManualesDeLaCampana | null,
    plantillas: readonly (ConManual & { Id: number; })[]): LimiteDeMascotas | null {
    if (!manuales || tipo === 'montura')
        return null;
    const porId = new Map(plantillas.map((plantilla) => [toInt(plantilla.Id), plantilla]));
    const suPlantilla = (criatura: ConManual) => porId.get(toInt((criatura as { Plantilla?: { Id?: number; }; }).Plantilla?.Id));
    return {
        ofrece: (criatura) => manuales.ofrece(criatura) && manuales.ofrece(suPlantilla(criatura)),
        marca: (criatura) => manuales.marca(criatura) || manuales.marca(suPlantilla(criatura)),
    };
}

/** Los `manualesAdmitidos` de una política: ids sin repetir, o `null` (cualquiera) sin dato o sin ninguno. */
export function normalizarManualesAdmitidos(valor: unknown): number[] | null {
    if (!Array.isArray(valor))
        return null;
    const ids = Array.from(new Set(valor.map((id) => toInt(id)).filter((id) => id > 0)));
    return ids.length > 0 ? ids : null;
}

/** Los nombres de esos manuales, en el orden del catálogo; los que no estén en él no salen. */
export function nombresDeManuales(ids: readonly number[] | null | undefined, catalogo: readonly Pick<Manual, 'Id' | 'Nombre'>[]): string[] {
    const elegidos = new Set(ids ?? []);
    return catalogo.filter((manual) => elegidos.has(toInt(manual.Id))).map((manual) => manual.Nombre);
}
