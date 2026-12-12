import { Clase } from 'src/app/interfaces/clase';
import { Personaje } from 'src/app/interfaces/personaje';
import { PersonajeCreateNivelDto, PersonajeCreateNivelEleccionDto, PersonajeCreateRequestDto } from 'src/app/interfaces/personajes-api';
import { textoAtaqueBase } from './ataque-base';
import { sacarDoteDeLaFicha, sacarPrimero } from './correccion-ficha';
import { origenDeNivelDeClase } from './niveles-creacion';
import { detalleConSustituciones, sustitucionesDeLaClase } from './niveles-sustitucion';
import { extraComparable, primerEntero, toInt } from './normalizacion';
import { ordenConocido } from './perder-nivel';
import { ExClaseDelPersonaje } from './prerrequisitos-evaluacion';
import { cabeEnNivelGuardado, nivelMaximoDeClase } from './progresion-epica';
import { otorgadasSegunExClaseEnNivel } from './totales-ficha';

/*
 * Intercambiar niveles de una ex clase por niveles de otra (reglas épicas, tanda 8f; guía `docs/publica/EPICOS_FRONT.md` y
 * contrato `personajes.md`, «Intercambiar niveles de una ex clase»): el paladín caído de 11.º nivel o más que intercambia niveles de
 * paladín por niveles de guardia negro (*Guía del DM*, pág. 190), el samurái que se hace ronin. La regla es de los datos
 * (`Intercambio_ex_clase` de la clase). La web parte de la `entrada` de la sesión abierta y manda a
 * `POST /personajes/{id}/niveles/intercambio` la ficha con el cambio, con `niveles` en el orden de después, como la API
 * (`utils/intercambio_ex_clase.py`): los niveles más altos de la ex clase pasan a ser de la otra clase en su sitio, y los
 * de la otra clase se numeran de nuevo. Su nivel de personaje, sus PG, su NEP y sus PX no cambian.
 */

/** Las elecciones que son de la clase del nivel: se van con él (como `_ELECCIONES_DE_LA_CLASE` de la API). */
const ELECCIONES_DE_LA_CLASE: ReadonlySet<string> = new Set(['especial', 'conjuro', 'conjuro_olvidado', 'dominio', 'aumento_lanzador', 'aumento_moldeador']);
const HUECOS_DE_LA_CLASE: ReadonlySet<string> = new Set(['adicional', 'epica']);
const SALVACIONES = [['fortaleza', 'Fortaleza'], ['reflejos', 'Reflejos'], ['voluntad', 'Voluntad']] as const;

/** Un cambio que puede hacer: la clase, la ex clase, desde cuántos niveles de ella y cuántos puede cambiar como mucho. */
export interface IntercambioPosible {
    idClase: number;
    nombreClase: string;
    idClaseEx: number;
    nombreClaseEx: string;
    /** Los niveles de la ex clase que pide la regla (`Nivel_ex`). */
    nivelExMinimo: number;
    /** Sus niveles de ahora en la ex clase y en la otra. */
    nivelEx: number;
    nivelClase: number;
    /**
     * Los que puede intercambiar como mucho (y los que propone): los de la ex clase sin pasar del nivel máximo de la otra
     * ni de su tabla fuera de un nivel épico (`maximoDelIntercambio`).
     */
    maximo: number;
}

/**
 * Con qué sabe el máximo: los niveles guardados en su orden con su marca de nivel épico (`niveles` de la entrada; el
 * máximo exacto) o, sin ellos (el historial, que tiene la ficha y no la entrada), cuántos niveles épicos de clase tiene
 * (`Personaje.Epico.nivelesEpicos`), con lo que el máximo es una cota: la pestaña lo afina con los niveles.
 */
export interface NivelesDelIntercambio {
    niveles?: ReadonlyArray<PersonajeCreateNivelDto> | null;
    nivelesEpicos?: number | null;
}

/**
 * Cuántos niveles de la ex clase puede intercambiar como mucho por los de la clase (C1 de la revisión del máster de la
 * tanda 8f), con la regla de la progresión épica (`cabeEnNivelGuardado`, la de `motivoNivelDeClase` con un nivel ya
 * ganado): los niveles conservan su marca de nivel épico, así que la otra clase solo pasa de su tabla en niveles épicos
 * (el paladín 12 que no es épico, 10 de guardia negro; el 22 con el 21.º y el 22.º épicos, 12; si ya tiene guardia negro
 * 10 sin niveles épicos, ninguno). Con `niveles`, prueba de más a menos con los niveles de después (`nivelesTrasElCambio`);
 * sin ellos, con cuántos niveles épicos tiene. 0 si no puede ninguno.
 */
export function maximoDelIntercambio(clase: Clase, idClaseEx: number, nivelClase: number, nivelEx: number,
    datos: NivelesDelIntercambio = {}): number {
    const idClase = toInt(clase?.Id);
    const tope = Math.max(0, Math.min(nivelEx, nivelMaximoDeClase(clase) - nivelClase));
    const niveles = datos.niveles;
    if (!niveles) {
        // Los niveles de la clase por encima de su tabla (todos, en una de prestigio épica) ya ocupan niveles épicos.
        const soloEpica = clase?.Solo_epica === true;
        const tabla = soloEpica ? 0 : toInt(clase?.Nivel_max_claseo);
        const libres = Math.max(0, toInt(datos.nivelesEpicos) - Math.max(0, nivelClase - tabla));
        return Math.min(tope, Math.max(0, tabla - nivelClase) + libres);
    }
    for (let cuantos = tope; cuantos > 0; cuantos--) {
        let despues: PersonajeCreateNivelDto[];
        try {
            despues = nivelesTrasElCambio(niveles, idClase, idClaseEx, cuantos).niveles;
        } catch {
            // Un nivel de sustitución que cambiaría de número: lo dice la pestaña al ver el cambio.
            return cuantos;
        }
        if (despues.every((n, i) => toInt(n.idClase) !== idClase || cabeEnNivelGuardado(clase, toInt(n.nivelClase), !!niveles[i]?.epico)))
            return cuantos;
    }
    return 0;
}

/**
 * Los cambios que puede hacer el personaje con el catálogo de clases: cada regla `Intercambio_ex_clase` de una clase que no
 * es ex suya, con su ex clase (`desgloseClases[].Ex`) en `Nivel_ex` niveles o más y sitio en la otra (`maximoDelIntercambio`
 * mayor que 0; si no, no sale).
 */
export function intercambiosPosibles(clases: ReadonlyArray<Clase> | null | undefined,
    desglose: Personaje['desgloseClases'] | null | undefined, datos: NivelesDelIntercambio = {}): IntercambioPosible[] {
    const suyas = desglose ?? [];
    const nivelDe = (id: number) => toInt(suyas.find((c) => toInt(c?.Id) === id)?.Nivel);
    const esEx = (id: number) => !!suyas.find((c) => toInt(c?.Id) === id)?.Ex;
    const salida: IntercambioPosible[] = [];
    (clases ?? []).forEach((clase) => {
        const idClase = toInt(clase?.Id);
        if (idClase < 1 || esEx(idClase))
            return;
        (clase.Intercambio_ex_clase ?? []).forEach((regla) => {
            const idClaseEx = toInt(regla?.Clase_ex?.Id);
            const nivelEx = nivelDe(idClaseEx);
            if (idClaseEx < 1 || !esEx(idClaseEx) || nivelEx < Math.max(1, toInt(regla?.Nivel_ex)))
                return;
            const nivelClase = nivelDe(idClase);
            const maximo = maximoDelIntercambio(clase, idClaseEx, nivelClase, nivelEx, datos);
            if (maximo < 1)
                return;
            salida.push({
                idClase, nombreClase: `${clase.Nombre ?? ''}`.trim(), idClaseEx, nombreClaseEx: `${regla.Clase_ex?.Nombre ?? ''}`.trim(),
                nivelExMinimo: toInt(regla.Nivel_ex), nivelEx, nivelClase, maximo,
            });
        });
    });
    return salida;
}

/** Las elecciones de un nivel sin las de su clase (las que se quedan en un nivel que cambia; `elecciones_del_personaje`). */
export function eleccionesDelPersonaje(elecciones: ReadonlyArray<PersonajeCreateNivelEleccionDto> | null | undefined,
    origenDeLaClase?: string): PersonajeCreateNivelEleccionDto[] {
    return (elecciones ?? []).filter((e) => !ELECCIONES_DE_LA_CLASE.has(e.tipo)
        && !(e.tipo === 'dote' && (HUECOS_DE_LA_CLASE.has(`${e.hueco ?? ''}`) || (!!origenDeLaClase && e.origen === origenDeLaClase))))
        .map((e) => ({ ...e }));
}

/**
 * Los niveles de después, como la API (`niveles_tras_el_cambio`): los `cuantos` más altos de la ex clase pasan a la otra
 * en su sitio (sin nivel de sustitución) y los de la otra se numeran de nuevo en su orden. `cambiados`, los índices que
 * cambian de clase o de número (sus elecciones las rehace la web); `convertidos`, los que cambian de clase. Un nivel de la
 * otra clase con un nivel de sustitución que cambiaría de número no se puede (lanza el error, como la API con
 * `409 intercambio_nivel_sustitucion`).
 */
export function nivelesTrasElCambio(niveles: ReadonlyArray<PersonajeCreateNivelDto> | null | undefined, idClase: number,
    idClaseEx: number, cuantos: number): { niveles: PersonajeCreateNivelDto[]; cambiados: Set<number>; convertidos: Set<number>; } {
    const salida = (niveles ?? []).map((n) => ({ ...n, elecciones: [...(n.elecciones ?? [])] }));
    const deLaEx = salida.map((n, i) => ({ n, i })).filter(({ n }) => toInt(n.idClase) === idClaseEx)
        .sort((a, b) => toInt(a.n.nivelClase) - toInt(b.n.nivelClase)).map(({ i }) => i);
    const convertidos = new Set(deLaEx.slice(Math.max(0, deLaEx.length - Math.max(0, cuantos))));
    convertidos.forEach((i) => {
        salida[i].idClase = idClase;
        salida[i].idNivelSustitucion = null;
    });
    const cambiados = new Set(convertidos);
    let numero = 0;
    salida.forEach((nivel, i) => {
        if (toInt(nivel.idClase) !== idClase)
            return;
        numero += 1;
        if (!convertidos.has(i) && toInt(nivel.nivelClase) !== numero) {
            if (toInt(nivel.idNivelSustitucion) > 0)
                throw new Error('Un nivel de esa clase con un nivel de sustitución cambiaría de número: no se pueden intercambiar así.');
            cambiados.add(i);
        }
        nivel.nivelClase = numero;
    });
    return { niveles: salida, cambiados, convertidos };
}

export interface DatosIntercambio {
    entrada: PersonajeCreateRequestDto;
    /** La clase que gana los niveles y la ex clase, del catálogo. */
    clase: Clase;
    claseEx: Clase;
    cuantos: number;
    /** Sus clases ex ahora (`desgloseClases[].Ex`): lo que gana según sus niveles en una ex clase (`Segun_ex_clase`). */
    exClases: ReadonlyArray<ExClaseDelPersonaje>;
}

export interface ResultadoIntercambio {
    ficha: PersonajeCreateRequestDto;
    nivelExDespues: number;
    nivelDespues: number;
    ataqueBase: { antes: string; despues: string; };
    salvaciones: Partial<Record<'fortaleza' | 'reflejos' | 'voluntad', { antes: number; despues: number; }>>;
    /** Los ids de las aptitudes y las dotes que se van y las que entran (para los nombres de la vista). */
    quitado: { especiales: number[]; dotes: number[]; };
    anadido: { especiales: number[]; dotes: number[]; };
    /** Lo que la web no sabe hacer sola y conviene revisar con «Corregir la ficha». */
    avisos: string[];
}

/** Lo que dan las tablas de una clase hasta su nivel `n` (0, nada): el ataque base y cada salvación. */
function filaDeLaTabla(clase: Clase, n: number, tomados: ReturnType<typeof sustitucionesDeLaClase>) {
    const detalle = n > 0 ? detalleConSustituciones(clase, n, tomados) : null;
    return {
        ataque: primerEntero(detalle?.Ataque_base) ?? 0,
        salvacion: (campo: 'Fortaleza' | 'Reflejos' | 'Voluntad') => primerEntero(detalle?.Salvaciones?.[campo]) ?? 0,
    };
}

/** Cuántos niveles no épicos de la clase hay (los que suben por su tabla el ataque base y las salvaciones). */
function noEpicos(niveles: ReadonlyArray<PersonajeCreateNivelDto>, marcas: ReadonlyArray<boolean>, idClase: number): number {
    return niveles.filter((n, i) => toInt(n.idClase) === idClase && !marcas[i]).length;
}

/**
 * La ficha con el cambio (ver arriba). Se van las elecciones de la clase de los niveles que cambian (sus aptitudes, sus
 * conjuros conocidos —salvo los de una clase con libro—, sus dominios, sus dotes adicionales o épicas y las de su tabla) y
 * entran, en cada nivel de la otra clase que cambia, las aptitudes y las dotes fijas de su tabla y lo que gana según sus
 * niveles en una ex clase (`Segun_ex_clase`, con los niveles de la ex clase de después: el guardia negro que se queda con
 * paladín 2 ya no gana lo de 9 de paladín). El ataque base y las salvaciones de clase, con los niveles no épicos de cada
 * una (los épicos conservan su marca y sus bonificadores épicos). Lo opcional de la tabla queda para «Corregir la ficha».
 */
export function fichaConElCambio(datos: DatosIntercambio): ResultadoIntercambio {
    const { entrada, clase, claseEx } = datos;
    const idClase = toInt(clase.Id);
    const idClaseEx = toInt(claseEx.Id);
    const cuantos = Math.max(0, toInt(datos.cuantos));
    const nivelesAntes = entrada.niveles ?? [];
    if (nivelesAntes.some((n) => (toInt(n.idClase) === idClase || toInt(n.idClase) === idClaseEx) && !ordenConocido(n)))
        throw new Error('Su ficha no sabe en qué orden ganó sus niveles: corrígela antes.');
    const ficha: PersonajeCreateRequestDto = JSON.parse(JSON.stringify(entrada));
    const col: any = ficha.colecciones = { ...(ficha.colecciones ?? {}) };
    ['dotes', 'especiales', 'dominios', 'conjurosConocidos'].forEach((k) => col[k] = [...(col[k] ?? [])]);
    const avisos: string[] = [];
    const quitado = { especiales: [] as number[], dotes: [] as number[] };
    const anadido = { especiales: [] as number[], dotes: [] as number[] };

    const { niveles, cambiados } = nivelesTrasElCambio(nivelesAntes, idClase, idClaseEx, cuantos);
    const marcas = nivelesAntes.map((n) => !!n.epico);
    const claseDe = (id: number) => id === idClase ? clase : id === idClaseEx ? claseEx : null;
    const nivelAntes = (id: number) => toInt((entrada.colecciones?.clases ?? []).find((c) => toInt(c.idClase) === id)?.nivel);
    const nivelExDespues = nivelAntes(idClaseEx) - cuantos;
    const nivelDespues = nivelAntes(idClase) + cuantos;

    // Las clases.
    col.clases = (col.clases ?? []).map((c: any) => ({ ...c, nivel: toInt(c.nivel) + (toInt(c.idClase) === idClaseEx ? -cuantos : 0) + (toInt(c.idClase) === idClase ? cuantos : 0) }))
        .filter((c: any) => toInt(c.nivel) > 0);
    if (!col.clases.some((c: any) => toInt(c.idClase) === idClase))
        col.clases.push({ idClase, nivel: nivelDespues });

    // Lo que se va: las elecciones de la clase de cada nivel que cambia, con la clase y el número de antes.
    const seQueda = (tipo: 'especial', id: number, idExtra: number) => niveles.some((n, i) => !cambiados.has(i)
        && (n.elecciones ?? []).some((e) => e.tipo === tipo && toInt(e.idElemento) === id && extraComparable(e.idExtra) === idExtra));
    let conjurosOlvidados = false;
    cambiados.forEach((i) => {
        const antes = nivelesAntes[i];
        const suClase = claseDe(toInt(antes.idClase));
        const origen = origenDeNivelDeClase(suClase?.Nombre ?? '', toInt(antes.nivelClase));
        const conLibro = !!suClase?.Conjuros?.Libro;
        (antes.elecciones ?? []).forEach((e) => {
            const id = toInt(e.idElemento);
            const idExtra = extraComparable(e.idExtra);
            if (e.tipo === 'especial') {
                if (!seQueda('especial', id, idExtra) && (sacarPrimero(col.especiales, (x: any) => toInt(x?.idEspecial) === id && extraComparable(x?.idExtra) === idExtra)
                    || sacarPrimero(col.especiales, (x: any) => toInt(x?.idEspecial) === id)))
                    quitado.especiales.push(id);
            } else if (e.tipo === 'dote' && (HUECOS_DE_LA_CLASE.has(`${e.hueco ?? ''}`) || e.origen === origen)) {
                if (sacarDoteDeLaFicha(col.dotes, id, idExtra, e.origen, { cualquierExtra: true }))
                    quitado.dotes.push(id);
            } else if (e.tipo === 'dominio') {
                sacarPrimero(col.dominios, (x: any) => toInt(x?.idDominio) === id);
            } else if (e.tipo === 'conjuro' && !conLibro) {
                sacarPrimero(col.conjurosConocidos, (x: any) => !x?.copiado && toInt(x?.idConjuro) === id
                    && (toInt(x?.idClase) === toInt(e.idExtra) || toInt(x?.idClase) < 1));
            } else if (e.tipo === 'conjuro_olvidado') {
                conjurosOlvidados = true;
            }
        });
        niveles[i].elecciones = eleccionesDelPersonaje(antes.elecciones, origen);
    });
    if (conjurosOlvidados)
        avisos.push('En los niveles que cambian olvidó conjuros a cambio de otros: revisa sus conjuros conocidos con «Corregir la ficha».');

    // Lo que entra: la tabla de la otra clase en cada nivel suyo que cambia, con su número de después.
    const exDespues = datos.exClases.map((ex) => toInt(ex.id) === idClaseEx ? { ...ex, nivel: nivelExDespues } : ex)
        .filter((ex) => toInt(ex.nivel) > 0);
    const tomadosDespues = sustitucionesDeLaClase(niveles, idClase);
    let opcionales = 0;
    let epicos = 0;
    [...cambiados].sort((a, b) => a - b).forEach((i) => {
        const n = toInt(niveles[i].nivelClase);
        const origen = origenDeNivelDeClase(clase.Nombre, n);
        const detalle = detalleConSustituciones(clase, n, tomadosDespues);
        if (!detalle && marcas[i])
            epicos += 1;
        const apuntar = (e: PersonajeCreateNivelEleccionDto) => niveles[i].elecciones = [...(niveles[i].elecciones ?? []), e];
        const ponerEspecial = (idEspecial: number, idExtra: number) => {
            if (idEspecial < 1)
                return;
            if (!col.especiales.some((x: any) => toInt(x?.idEspecial) === idEspecial && extraComparable(x?.idExtra) === idExtra)) {
                col.especiales.push({ idEspecial, idExtra });
                anadido.especiales.push(idEspecial);
            }
            apuntar({ tipo: 'especial', idElemento: idEspecial, idExtra });
        };
        (detalle?.Especiales ?? []).forEach((e) => {
            if (toInt(e?.Opcional) > 0 || e?.Extra_comodin === 'elegir' || e?.Extra_arma_deidad) {
                opcionales += 1;
                return;
            }
            ponerEspecial(toInt((e?.Especial as any)?.Id), extraComparable(e?.Id_extra));
        });
        (detalle?.Dotes ?? []).forEach((d) => {
            const idDote = toInt(d?.Dote?.Id);
            if (idDote < 1)
                return;
            if (toInt(d?.Opcional) > 0 || d?.Extra_comodin === 'elegir' || d?.Extra_arma_deidad) {
                opcionales += 1;
                return;
            }
            const idExtra = extraComparable(d?.Id_extra);
            col.dotes.push({ idDote, idExtra, origen });
            anadido.dotes.push(idDote);
            apuntar({ tipo: 'dote', idElemento: idDote, idExtra, origen });
        });
        otorgadasSegunExClaseEnNivel(clase, n, exDespues)
            .forEach((fila) => ponerEspecial(toInt(fila?.Especial?.Id), extraComparable(fila?.Extra?.Id)));
    });
    if (opcionales > 0)
        avisos.push(`La tabla de ${clase.Nombre} da a elegir en los niveles que cambian: elígelo con «Corregir la ficha».`);
    if (epicos > 0)
        avisos.push(`Los niveles épicos que pasan de la tabla de ${clase.Nombre} dan sus dotes épicas: elígelas con «Corregir la ficha».`);
    if (((entrada.colecciones?.conjurosConocidos ?? []).some((c) => toInt(c.idClase) === idClaseEx) && !claseEx.Conjuros?.Libro)
        || clase.Conjuros?.Conocidos_total || clase.Conjuros?.Conocidos_nivel_a_nivel)
        avisos.push('Revisa sus conjuros conocidos con «Corregir la ficha»: la web no los elige al intercambiar los niveles.');

    // Los aumentos de nivel de lanzador y de clase moldeadora de los niveles que cambian (la API los rechaza si no cuadran).
    const sale = (s: { idClaseAplicada: number; nivelClaseAplicado: number; }) => [...cambiados].some((i) =>
        toInt(nivelesAntes[i].idClase) === toInt(s.idClaseAplicada) && toInt(nivelesAntes[i].nivelClase) === toInt(s.nivelClaseAplicado));
    if (ficha.progresionLanzador?.selecciones)
        ficha.progresionLanzador = { selecciones: ficha.progresionLanzador.selecciones.filter((s) => !sale(s)) };
    if (ficha.progresionMoldeador?.selecciones)
        ficha.progresionMoldeador = { selecciones: ficha.progresionMoldeador.selecciones.filter((s) => !sale(s)) };

    // El ataque base y las salvaciones de clase: lo de las tablas de las dos clases con sus niveles no épicos.
    const tomadosAntes = (id: number) => sustitucionesDeLaClase(nivelesAntes, id);
    const filas = {
        exAntes: filaDeLaTabla(claseEx, noEpicos(nivelesAntes, marcas, idClaseEx), tomadosAntes(idClaseEx)),
        exDespues: filaDeLaTabla(claseEx, noEpicos(niveles, marcas, idClaseEx), sustitucionesDeLaClase(niveles, idClaseEx)),
        antes: filaDeLaTabla(clase, noEpicos(nivelesAntes, marcas, idClase), tomadosAntes(idClase)),
        despues: filaDeLaTabla(clase, noEpicos(niveles, marcas, idClase), tomadosDespues),
    };
    const ataqueAntes = `${entrada.personaje?.ataqueBase ?? '+0'}`;
    const deltaAtaque = filas.exDespues.ataque + filas.despues.ataque - filas.exAntes.ataque - filas.antes.ataque;
    ficha.personaje.ataqueBase = textoAtaqueBase((primerEntero(ataqueAntes) ?? 0) + deltaAtaque);

    // Las salvaciones de clase, un modificador por nivel con su origen («Paladín nivel 12»): fuera los de los niveles de la
    // ex clase que cambian y todos los de la otra clase; y otra vez los de la otra con sus niveles no épicos de después.
    const mods: any = ficha.modificadores = { ...(ficha.modificadores ?? {}), salvaciones: { ...((ficha.modificadores as any)?.salvaciones ?? {}) } };
    const origenesQueSalen = new Set<string>();
    nivelesAntes.forEach((n) => {
        if (toInt(n.idClase) === idClase || (toInt(n.idClase) === idClaseEx && toInt(n.nivelClase) > nivelExDespues))
            origenesQueSalen.add(origenDeNivelDeClase(claseDe(toInt(n.idClase))?.Nombre ?? '', toInt(n.nivelClase)));
    });
    const noEpicosDespues = noEpicos(niveles, marcas, idClase);
    const salvaciones: ResultadoIntercambio['salvaciones'] = {};
    SALVACIONES.forEach(([s, campo]) => {
        const actual = mods.salvaciones[s] = { ...(mods.salvaciones[s] ?? {}), claseos: [...(mods.salvaciones[s]?.claseos ?? [])] };
        actual.claseos = actual.claseos.filter((m: any) => !origenesQueSalen.has(`${m?.origen ?? ''}`));
        for (let n = 1; n <= noEpicosDespues; n++) {
            const delta = filaDeLaTabla(clase, n, tomadosDespues).salvacion(campo) - filaDeLaTabla(clase, n - 1, tomadosDespues).salvacion(campo);
            if (delta !== 0)
                actual.claseos.push({ valor: delta, origen: origenDeNivelDeClase(clase.Nombre, n) });
        }
        const antes = filas.exAntes.salvacion(campo) + filas.antes.salvacion(campo);
        const despues = filas.exDespues.salvacion(campo) + filas.despues.salvacion(campo);
        if (antes !== despues)
            salvaciones[s] = { antes, despues };
    });

    ficha.niveles = niveles;
    return { ficha, nivelExDespues, nivelDespues, ataqueBase: { antes: ataqueAntes, despues: ficha.personaje.ataqueBase }, salvaciones, quitado, anadido, avisos };
}
