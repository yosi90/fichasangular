import { FilaNombrada } from 'src/app/components/shared/insercion-marco/filas-repetibles';
import { Conjuro } from 'src/app/interfaces/conjuro';
import { MonstruoLanzamientoDeClaseRequest, MonstruoLanzamientoRequest } from 'src/app/interfaces/monstruo';
import { LanzamientoCriatura, LanzamientoRaza, OtraClaseLanzamiento } from 'src/app/interfaces/raza';
import { nivelesDeClaseDelConjuro, nivelesDeDominioDelConjuro } from './niveles-de-conjuro';
import { idsUnicosOrdenados, toInt, toPositiveInt } from './normalizacion';

// Con qué clases lanza un monstruo, en su alta y su edición (`lanzamiento` del cuerpo; contrato, `catalogos.md`, «El
// lanzamiento de un monstruo»): las filas del formulario, su relleno desde la lectura y el cuerpo que se manda.

export interface FilaDominioLanzamiento extends FilaNombrada {
    /** Una candidata: el monstruo elige entre ellas (`cuantosElige`). */
    aElegir: boolean;
    /** De las que se eligen, una de las del ejemplar del manual. */
    habitual: boolean;
}

export interface FilaConjuroHabitual extends FilaNombrada {
    nivel: number;
    /** Las que lo tiene preparado; 0, en su libro sin preparar. */
    veces: number;
    deDominio: boolean;
}

/** Una clase con la que lanza. La primera es la principal. */
export interface FilaLanzamiento {
    uid: string;
    idClase: number;
    nivel: number;
    /** En vez de la principal, o además de ella (en la principal no cuenta). */
    alternativa: boolean;
    listasDeClase: FilaNombrada[];
    dominios: FilaDominioLanzamiento[];
    cuantosElige: number;
    deLaDeidad: boolean;
    poderesDeDominio: boolean;
    /** 0: la de la clase. */
    idCaracteristicaCd: number;
    componentes: number[];
    descriptores: number[];
    conjuros: FilaConjuroHabitual[];
}

export function filaLanzamientoNueva(uid: string, idClase: number): FilaLanzamiento {
    return {
        uid, idClase: toInt(idClase), nivel: 1, alternativa: false, listasDeClase: [], dominios: [], cuantosElige: 0, deLaDeidad: false,
        poderesDeDominio: false, idCaracteristicaCd: 0, componentes: [], descriptores: [], conjuros: [],
    };
}

/** Las filas de un lanzamiento que ya existe, la principal primero; sin él, ninguna. */
export function filasDeLanzamiento(lanzamiento: LanzamientoRaza | null | undefined, uid: () => string): FilaLanzamiento[] {
    if (!lanzamiento)
        return [];
    const fila = (item: LanzamientoCriatura | OtraClaseLanzamiento): FilaLanzamiento => {
        const nombrada = (ref: { Id: number; Nombre: string; }): FilaNombrada => ({ uid: uid(), id: toInt(ref.Id), nombre: ref.Nombre });
        const elegibles = item.Listas_a_elegir?.Listas ?? [];
        return {
            ...filaLanzamientoNueva(uid(), item.Clase.Id),
            nivel: toInt(item.Nivel),
            alternativa: 'Alternativa' in item && item.Alternativa === true,
            listasDeClase: item.Listas.filter((lista) => lista.Tipo === 'clase').map(nombrada),
            dominios: [
                ...item.Listas.filter((lista) => lista.Tipo === 'dominio').map((lista) => ({ ...nombrada(lista), aElegir: false, habitual: false })),
                ...elegibles.map((lista) => ({ ...nombrada(lista), aElegir: true, habitual: lista.Habitual === true })),
            ],
            cuantosElige: toInt(item.Listas_a_elegir?.Cantidad),
            deLaDeidad: item.Listas_a_elegir?.De_la_deidad === true,
            poderesDeDominio: item.Poderes_de_dominio === true,
            idCaracteristicaCd: toInt(item.Caracteristica_cd?.Id),
            componentes: idsUnicosOrdenados((item.Componentes_innecesarios ?? []).map((ref) => ref.Id)),
            descriptores: idsUnicosOrdenados((item.Descriptores_vetados ?? []).map((ref) => ref.Id)),
            conjuros: (item.Conjuros_habituales?.Conjuros ?? [])
                .map((conjuro) => ({ ...nombrada(conjuro), nivel: conjuro.Nivel, veces: conjuro.Veces, deDominio: conjuro.De_dominio })),
        };
    };
    return [lanzamiento, ...(lanzamiento.Otras_clases ?? [])].map(fila);
}

/** Los dominios entre los que elige. */
export function dominiosQueElige(fila: FilaLanzamiento): FilaDominioLanzamiento[] {
    return fila.dominios.filter((dominio) => dominio.aElegir);
}

/** El nivel de un conjuro en la lista de una clase (o, si no lo tiene, en sus dominios): el que se propone al añadirlo; si no, 0. */
export function nivelPropuestoDelConjuro(conjuro: Pick<Conjuro, 'Nivel_clase' | 'Nivel_dominio'> | null | undefined, fila: FilaLanzamiento): number {
    const [deClase, deDominio] = [nivelesDeClaseDelConjuro(conjuro), nivelesDeDominioDelConjuro(conjuro)];
    const enClase = (id: number) => deClase.find((item) => item.id === id)?.nivel;
    const enDominio = (id: number) => deDominio.find((item) => item.id === id)?.nivel;
    const niveles = [
        enClase(fila.idClase),
        ...fila.listasDeClase.map((lista) => enClase(lista.id)),
        ...fila.dominios.map((dominio) => enDominio(dominio.id)),
    ];
    return toInt(niveles.find((nivel) => nivel !== undefined));
}

function lanzamientoDeClase(fila: FilaLanzamiento): MonstruoLanzamientoDeClaseRequest {
    const elige = dominiosQueElige(fila).length > 0;
    return {
        id_clase: toInt(fila.idClase),
        nivel: toInt(fila.nivel),
        listas: [
            ...fila.listasDeClase.map((lista) => ({ id_clase: toInt(lista.id) })),
            ...fila.dominios.map((dominio) => ({
                id_dominio: toInt(dominio.id),
                ...(dominio.aElegir ? { a_elegir: true as const } : {}),
                ...(dominio.aElegir && dominio.habitual ? { habitual: true as const } : {}),
            })),
        ],
        listas_a_elegir: elige ? toInt(fila.cuantosElige) : 0,
        a_elegir_de_la_deidad: elige && fila.deLaDeidad,
        poderes_de_dominio: fila.poderesDeDominio,
        id_caracteristica_cd: toPositiveInt(fila.idCaracteristicaCd),
        componentes_innecesarios: idsUnicosOrdenados(fila.componentes),
        descriptores_vetados: idsUnicosOrdenados(fila.descriptores),
        conjuros_habituales: fila.conjuros.map((conjuro) => ({
            id_conjuro: toInt(conjuro.id), nivel: toInt(conjuro.nivel), veces: toInt(conjuro.veces), de_dominio: conjuro.deDominio,
        })),
    };
}

/** `lanzamiento` del cuerpo del alta y de la edición: la primera fila es la principal; sin filas, `null` (no lanza). */
export function lanzamientoParaGuardar(filas: readonly FilaLanzamiento[]): MonstruoLanzamientoRequest | null {
    const [principal, ...otras] = filas.filter((fila) => toInt(fila.idClase) > 0);
    if (!principal)
        return null;
    return {
        ...lanzamientoDeClase(principal),
        otras_clases: otras.map((fila) => ({ ...lanzamientoDeClase(fila), alternativa: fila.alternativa })),
    };
}
