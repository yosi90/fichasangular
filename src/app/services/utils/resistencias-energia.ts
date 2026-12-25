import { ResistenciaEnergiaDato, ResistenciaEnergiaDeAptitud, ResistenciaEnergiaTotal } from 'src/app/interfaces/resistencia-energia';
import { normalizarTexto, toArray, toBoolean, toInt, toText } from 'src/app/services/utils/normalizacion';

/**
 * `Resistencias_energia` de una raza o una plantilla (cachés `razas` 45 y `plantillas` 31; tanda 8h) y de un rasgo racial
 * (cachés `razas` 52, `monstruos` 38 y `plantillas` 33, con `Se_suma`; tanda 8w).
 */
export function normalizarResistenciasEnergia(raw: any): ResistenciaEnergiaDato[] {
    return toArray(raw)
        .map((item: any) => {
            const dato: ResistenciaEnergiaDato = { Id_tipo: toInt(item?.Id_tipo), Tipo: toText(item?.Tipo), Valor: toInt(item?.Valor) };
            if (item?.Dgs_minimos !== undefined && item?.Dgs_minimos !== null)
                dato.Dgs_minimos = Math.max(1, toInt(item.Dgs_minimos, 1));
            if (item?.Se_suma !== undefined && item?.Se_suma !== null)
                dato.Se_suma = toBoolean(item.Se_suma);
            return dato;
        })
        .filter((dato) => dato.Id_tipo > 0 && dato.Valor > 0);
}

/**
 * `Resistencias_energia` de una aptitud de la tabla de una clase (caché `clases` 59, tanda 8w): sin `Id_tipo` (o `null`),
 * `Id_tipo` `null`, la energía que el personaje elige como extra de la aptitud.
 */
export function normalizarResistenciasEnergiaDeAptitud(raw: any): ResistenciaEnergiaDeAptitud[] {
    return toArray(raw)
        .map((item: any) => {
            const dato: ResistenciaEnergiaDeAptitud = {
                Id_tipo: toInt(item?.Id_tipo) > 0 ? toInt(item.Id_tipo) : null,
                Tipo: toText(item?.Tipo),
                Valor: toInt(item?.Valor),
                Se_suma: toBoolean(item?.Se_suma),
                Solo_a_la_natural: toBoolean(item?.Se_suma) && toBoolean(item?.Solo_a_la_natural),
            };
            // Tanda 8y (caché `clases` 61): la inmunidad, sin cifra, y la aptitud cuyo extra da la energía.
            if (toBoolean(item?.Inmune)) {
                dato.Inmune = true;
                dato.Valor = 0;
            }
            if (dato.Id_tipo === null && toInt(item?.Id_especial_energia) > 0)
                dato.Id_especial_energia = toInt(item.Id_especial_energia);
            return dato;
        })
        .filter((dato) => dato.Valor > 0 || dato.Inmune === true);
}

/**
 * «Fuego 5, se suma», «Frío 5, se suma a la natural» o «la energía elegida 10»: una resistencia como dato, para el detalle
 * de un rasgo o una aptitud.
 */
export function textoDeResistenciaDato(dato: { Id_tipo?: number | null; Tipo: string; Valor: number; Se_suma?: boolean; Solo_a_la_natural?: boolean; Inmune?: boolean; }): string {
    const energia = toInt(dato.Id_tipo) > 0 ? `${dato.Tipo ?? ''}`.trim() : 'la energía elegida';
    if (dato.Inmune === true)
        return `inmunidad a ${energia.charAt(0).toLowerCase()}${energia.slice(1)}`;
    const suma = dato.Se_suma ? (dato.Solo_a_la_natural ? ', se suma a la natural' : ', se suma') : '';
    return `${energia} ${dato.Valor}${suma}`;
}

/** `resistenciasEnergia` de la ficha (`GET /personajes/{id}`; tanda 8h). */
export function normalizarResistenciasEnergiaTotales(raw: any): ResistenciaEnergiaTotal[] {
    return toArray(raw)
        .map((item: any) => ({
            idTipo: toInt(item?.idTipo),
            energia: toText(item?.energia),
            total: toInt(item?.total),
            // Tanda 8y: inmune a esa energía (la ficha dice «inmune» en vez del total).
            ...(toBoolean(item?.inmune) ? { inmune: true } : {}),
            origenes: toArray(item?.origenes).map((o: any) => ({
                origen: toText(o?.origen), valor: toInt(o?.valor), cuenta: toBoolean(o?.cuenta),
                ...(toBoolean(o?.inmune) ? { inmune: true } : {}),
                ...(toBoolean(o?.equipo) ? { equipo: true } : {}),
            })),
        }))
        .filter((item) => item.idTipo > 0);
}

/** Si la raza o la plantilla tiene sus resistencias como dato: entonces la ficha las calcula y su texto no se guarda. */
export function tieneResistenciasComoDato(entidad: { Resistencias_energia?: ResistenciaEnergiaDato[] | null; } | null | undefined): boolean {
    return toArray(entidad?.Resistencias_energia).length > 0;
}

/** «Frío 20», el total de una resistencia de la ficha; con una inmunidad (tanda 8y), «Electricidad inmune». */
export function valorDeResistenciaTotal(resistencia: ResistenciaEnergiaTotal): string {
    return `${resistencia.energia} ${resistencia.inmune === true ? 'inmune' : resistencia.total}`.trim();
}

/**
 * «Celestial 10 · Aasimar 5 (no se suma) · Resistencia a la energía 10»: de dónde sale el total; una inmunidad, sin cifra
 * («Inmunidad a la energía (Erudito elemental)»).
 */
export function origenesDeResistenciaTotal(resistencia: ResistenciaEnergiaTotal): string {
    return resistencia.origenes
        .map((o) => o.inmune === true ? o.origen : `${o.origen} ${o.valor}${o.cuenta ? '' : ' (no se suma)'}`)
        .join(' · ');
}

/** Lo que suma una dote a una resistencia (`Resistencia_energia` contra la energía elegida como su extra). */
export interface ResistenciaDeDote {
    nombre: string;
    idExtra: number;
    extra: string;
    valor: number;
}

/**
 * Por energía, la fila de la plantilla con más `Dgs_minimos` que no pasan de los suyos (`dgs`, DG raciales y niveles de
 * clase): la criatura celestial da frío 5 hasta 7 DG y 10 desde 8.
 */
export function resistenciasDeLaPlantillaASusDgs(filas: ResistenciaEnergiaDato[], dgs: number): ResistenciaEnergiaDato[] {
    const porTipo = new Map<number, ResistenciaEnergiaDato>();
    filas.forEach((fila) => {
        const minimo = Math.max(1, toInt(fila.Dgs_minimos, 1));
        if (minimo > Math.max(1, dgs))
            return;
        const previa = porTipo.get(fila.Id_tipo);
        if (!previa || minimo > Math.max(1, toInt(previa.Dgs_minimos, 1)))
            porTipo.set(fila.Id_tipo, fila);
    });
    return [...porTipo.values()];
}

/**
 * Una resistencia de un rasgo racial o de una aptitud de clase (tanda 8w; `otras` de `totales` en la API): su origen (el
 * nombre del rasgo, o «<aptitud> (<clase>)»), la energía y cómo cuenta (`como`):
 * - `natural`: la de un rasgo racial que no se suma; cuenta como la de la raza y las plantillas;
 * - `aptitud`: la de una aptitud de clase que no se suma; cuenta la más alta de todas;
 * - `se_suma`: se suma a todas (la quitina de la dromita);
 * - `se_suma_a_la_natural`: se suma solo a la natural (el acechador invernal de Iborighu; E2 de la revisión del máster de
 *   la 8w).
 */
export type ComoCuentaLaResistencia = 'natural' | 'aptitud' | 'se_suma' | 'se_suma_a_la_natural' | 'inmune';

export interface ResistenciaDeOtraFuente {
    origen: string;
    idTipo: number;
    energia: string;
    valor: number;
    como: ComoCuentaLaResistencia;
}

function comoDeLaAptitud(fila: ResistenciaEnergiaDeAptitud): ComoCuentaLaResistencia {
    if (fila.Inmune === true)
        return 'inmune';
    if (fila.Se_suma !== true)
        return 'aptitud';
    return fila.Solo_a_la_natural === true ? 'se_suma_a_la_natural' : 'se_suma';
}

/**
 * Las resistencias de sus rasgos raciales (`Resistencias_energia` de cada uno; tanda 8w): cada rasgo una vez, aunque lo
 * tenga repetido, con su nombre como origen.
 */
export function resistenciasDeLosRaciales(
    raciales: ReadonlyArray<{ Id?: number; Nombre?: string; Resistencias_energia?: ResistenciaEnergiaDato[]; }> | null | undefined,
): ResistenciaDeOtraFuente[] {
    const vistos = new Set<string>();
    return (raciales ?? []).flatMap((racial) => {
        const nombre = `${racial?.Nombre ?? ''}`.trim();
        const clave = toInt(racial?.Id) > 0 ? `id:${toInt(racial?.Id)}` : `nombre:${normalizarTexto(nombre)}`;
        if (vistos.has(clave))
            return [];
        vistos.add(clave);
        return (racial?.Resistencias_energia ?? [])
            .filter((fila) => toInt(fila?.Id_tipo) > 0 && toInt(fila?.Valor) > 0)
            .map((fila) => ({
                origen: nombre, idTipo: toInt(fila.Id_tipo), energia: `${fila.Tipo ?? ''}`, valor: toInt(fila.Valor),
                como: (fila.Se_suma === true ? 'se_suma' : 'natural') as ComoCuentaLaResistencia,
            }));
    });
}

/** Lo mínimo de una clase para sus resistencias: su id y las aptitudes de cada nivel de su tabla. */
export interface ClaseConResistencias {
    Id?: number;
    Desglose_niveles?: ReadonlyArray<NivelConResistencias>;
}

/** Un nivel de la tabla de una clase (o de uno de sus niveles de sustitución) con las aptitudes que da. */
export interface NivelConResistencias {
    Nivel: number;
    Especiales?: ReadonlyArray<{ Especial?: Record<string, any>; Resistencias_energia?: ResistenciaEnergiaDeAptitud[]; Extra_comodin?: unknown; }>;
}

/** Una energía elegida como extra de una aptitud: con el nivel de la clase en que se eligió, si se sabe (E6, tanda 8y). */
export interface EnergiaElegida {
    idTipo: number;
    energia: string;
    nivel?: number | null;
}

/** Si la fila de la tabla de la clase pone «Elegir» en esa aptitud en ese nivel (E6: la de un nivel en que se elige). */
function eligeEnEseNivel(nivel: NivelConResistencias, idEspecial: number): boolean {
    return (nivel?.Especiales ?? []).some((e) => toInt(e?.Especial?.['Id']) === idEspecial && `${e?.Extra_comodin ?? ''}` === 'elegir');
}

/**
 * Las resistencias de las aptitudes de sus clases (`Resistencias_energia` de cada aptitud de `Desglose_niveles`; tanda 8w),
 * como `de_las_clases` de la API: por clase, aptitud y energía, la fila del nivel más alto que no pasa del que tiene en esa
 * clase (el cantor de tormentas: 5 a nivel 4, 10 a 6). Las de la energía elegida (`Id_tipo` `null`) valen a cada energía
 * que eligió como extra de esa aptitud (o de la de `Id_especial_energia`: la especialidad elemental del erudito; tanda 8y)
 * **con esa clase** (`elegidas`, `energiasElegidasDeLasAptitudes`; tanda 8x, E1 de la revisión del máster de la 8w: un
 * alma predilecta 5 y brujo arcano 10, fuego con la primera y frío con la segunda, tiene fuego 10 y frío 5) y a las que
 * eligió sin clase (las fichas de antes); de ellas, la del nivel más alto que le toca (E6, tanda 8y: la de un nivel en que se
 * elige esa aptitud vale a lo elegido desde ese nivel; las demás, a todo). `Inmune`: la inmunidad, sin cifra. Los niveles de
 * sustitución que tomó (`sustituciones`, con su nivel y sus aptitudes) cuentan como filas de su tabla (el discípulo del
 * Fénix, fuego 5 a 3.º). Origen: «<aptitud> (<clase>)».
 */
export function resistenciasDeLasAptitudesDeClase(
    clases: ReadonlyArray<{ nombre: string; nivel: number; clase: ClaseConResistencias | null; sustituciones?: ReadonlyArray<NivelConResistencias>; }>,
    elegidas: ReadonlyMap<string, ReadonlyArray<EnergiaElegida>>,
): ResistenciaDeOtraFuente[] {
    const salida: ResistenciaDeOtraFuente[] = [];
    clases.forEach(({ nombre, nivel, clase, sustituciones }) => {
        type Fila = { idEspecial: number; nivel: number; aptitud: string; fila: ResistenciaEnergiaDeAptitud; enNivelDeEleccion: boolean; };
        const fijas = new Map<string, Fila>();
        const porAptitud = new Map<number, Fila[]>();
        const niveles = clase?.Desglose_niveles ?? [];
        [...niveles, ...(sustituciones ?? [])].forEach((filaNivel) => {
            const nivelFila = toInt(filaNivel?.Nivel);
            if (nivelFila > nivel)
                return;
            (filaNivel?.Especiales ?? []).forEach((especialNivel) => {
                const idEspecial = toInt(especialNivel?.Especial?.['Id']);
                const aptitud = `${especialNivel?.Especial?.['Nombre'] ?? ''}`.trim();
                (especialNivel?.Resistencias_energia ?? []).forEach((fila) => {
                    const idTipo = toInt(fila?.Id_tipo) > 0 ? toInt(fila.Id_tipo) : null;
                    if (idTipo !== null) {
                        const clave = `${idEspecial}|${idTipo}`;
                        const previa = fijas.get(clave);
                        if (!previa || nivelFila > previa.nivel)
                            fijas.set(clave, { idEspecial, nivel: nivelFila, aptitud, fila, enNivelDeEleccion: false });
                        return;
                    }
                    const fuente = toInt(fila?.Id_especial_energia) > 0 ? toInt(fila.Id_especial_energia) : idEspecial;
                    const enNivelDeEleccion = niveles.filter((n) => toInt(n?.Nivel) === nivelFila).some((n) => eligeEnEseNivel(n, fuente));
                    porAptitud.set(idEspecial, [...(porAptitud.get(idEspecial) ?? []), { idEspecial, nivel: nivelFila, aptitud, fila, enNivelDeEleccion }]);
                });
            });
        });
        const origenDe = (aptitud: string) => `${aptitud} (${nombre.trim()})`.trim();
        [...fijas.values()]
            .sort((a, b) => a.idEspecial - b.idEspecial || toInt(a.fila.Id_tipo) - toInt(b.fila.Id_tipo))
            .forEach(({ aptitud, fila }) => salida.push(resistenciaDeLaFila(origenDe(aptitud), toInt(fila.Id_tipo), `${fila.Tipo ?? ''}`, fila)));
        [...porAptitud.keys()].sort((a, b) => a - b).forEach((idEspecial) => {
            const filas = [...porAptitud.get(idEspecial)!].sort((a, b) => a.nivel - b.nivel);
            const fuente = toInt(filas[0].fila.Id_especial_energia) > 0 ? toInt(filas[0].fila.Id_especial_energia) : idEspecial;
            energiasDeLaClase(elegidas, fuente, toInt(clase?.Id)).forEach(({ idTipo, energia, nivel: nivelEleccion }) => {
                const validas = filas.filter((f) => nivelEleccion === null || nivelEleccion === undefined || !f.enNivelDeEleccion || nivelEleccion >= f.nivel);
                const mejor = validas[validas.length - 1];
                if (mejor)
                    salida.push(resistenciaDeLaFila(origenDe(mejor.aptitud), toInt(idTipo), energia, mejor.fila));
            });
        });
    });
    return salida;
}

function resistenciaDeLaFila(origen: string, idTipo: number, energia: string, fila: ResistenciaEnergiaDeAptitud): ResistenciaDeOtraFuente {
    return { origen, idTipo, energia, valor: fila.Inmune === true ? 0 : toInt(fila.Valor), como: comoDeLaAptitud(fila) };
}

/** La clave de `energiasElegidasDeLasAptitudes`: la aptitud y la clase de la elección (vacía, sin clase). */
export function claveDeEnergiaElegida(idEspecial: number, idClase?: number | null): string {
    return `${toInt(idEspecial)}|${toInt(idClase) > 0 ? toInt(idClase) : ''}`;
}

/** Las energías elegidas con la aptitud en esa clase y las elegidas sin clase, sin repetir (con el nivel más bajo). */
function energiasDeLaClase(elegidas: ReadonlyMap<string, ReadonlyArray<EnergiaElegida>>, idEspecial: number,
    idClase: number): EnergiaElegida[] {
    const salida: EnergiaElegida[] = [];
    [...(idClase > 0 ? elegidas.get(claveDeEnergiaElegida(idEspecial, idClase)) ?? [] : []),
        ...(elegidas.get(claveDeEnergiaElegida(idEspecial)) ?? [])]
        .forEach((e) => {
            const previa = salida.find((x) => x.idTipo === e.idTipo);
            if (!previa)
                salida.push({ ...e });
            else if (previa.nivel != null && (e.nivel == null || e.nivel < previa.nivel))
                previa.nivel = e.nivel ?? null;
        });
    return salida;
}

/**
 * Las energías que eligió como extra de cada aptitud, por aptitud y clase de la elección (`claveDeEnergiaElegida`; tanda
 * 8x): la `Energia` del extra (tanda 8y: el aire de la especialidad elemental es electricidad; el terreno llameante, fuego)
 * o, sin el dato, el extra con el nombre de una energía de `energias` (las de los tipos de daño). Con `nivelDeLaEleccion`,
 * el nivel de la clase en que se eligió (E6). Cada energía una vez por aptitud y clase.
 */
export function energiasElegidasDeLasAptitudes(
    aptitudes: ReadonlyArray<{ Id?: number; Id_extra?: number; Extra?: string | null; Id_clase?: number; Energia?: { Id: number; Nombre: string; } | null; }> | null | undefined,
    energias: ReadonlyArray<{ Id: number; Nombre: string; }>,
    nivelDeLaEleccion?: (idEspecial: number, idExtra: number, idClase: number) => number | null,
): Map<string, EnergiaElegida[]> {
    const porNombre = new Map(energias.filter((e) => toInt(e?.Id) > 0).map((e) => [normalizarTexto(e.Nombre), e] as const));
    const salida = new Map<string, EnergiaElegida[]>();
    (aptitudes ?? []).forEach((aptitud) => {
        const id = toInt(aptitud?.Id);
        const energia = aptitud?.Energia !== undefined ? aptitud.Energia : porNombre.get(normalizarTexto(aptitud?.Extra ?? ''));
        if (id <= 0 || !energia || toInt(energia.Id) <= 0)
            return;
        const clave = claveDeEnergiaElegida(id, aptitud?.Id_clase);
        const lista = salida.get(clave) ?? [];
        if (!lista.some((e) => e.idTipo === toInt(energia.Id))) {
            const nivel = nivelDeLaEleccion ? nivelDeLaEleccion(id, toInt(aptitud?.Id_extra), toInt(aptitud?.Id_clase)) : null;
            lista.push({ idTipo: toInt(energia.Id), energia: `${energia.Nombre ?? ''}`.trim(), ...(nivel ? { nivel } : {}) });
        }
        salida.set(clave, lista);
    });
    return salida;
}

/**
 * Las actitudes con las que cuentan las filas por actitud de un moldeado (tanda 8z; `actitudes_del_moldeado` de la API): la
 * elegida al moldearlo (`idActitud`: la casulla planar, *Magia del incarnum*, págs. 82-83) si sigue en su alineamiento; si
 * ya no lo está, ninguna: no da energía hasta que la vuelva a moldear (C2 de la revisión del máster de la 8z). Sin elegir,
 * las de su alineamiento (con dos, las dos: las fichas de antes de elegirla).
 */
export function actitudesDelMoldeado(actitudesAlineamiento: ReadonlyArray<number>, elegida?: number | null): number[] {
    const suyas = actitudesAlineamiento.map((a) => toInt(a)).filter((a) => a > 0);
    const id = toInt(elegida);
    if (id <= 0)
        return suyas;
    return suyas.includes(id) ? [id] : [];
}

/**
 * Las resistencias de un moldeado o de una aptitud con `esencia` invertida (tanda 8y): `Valor_base` (0 sin él) más
 * `Por_esencia` por punto, como una aptitud (no se apilan). Las filas de un moldeado (`Fusion.Resistencias_energia`,
 * `soulmeld_resistencias_energia`) con actitud valen solo si es de su alineamiento (`actitudes`: la casulla planar) y con
 * chakra, solo vinculadas a él (`vinculos`: las garras de kruthik, a los hombros; E2 de la revisión del máster de la 8y);
 * las de una aptitud (`Esencia.Resistencias_por_esencia`; E3: la defensa de incarnum del bárbaro duskling, 1 contra las
 * cinco por punto) no llevan ni base ni actitud ni chakra. Origen: «<nombre> (esencia N)». La misma regla que la API
 * (`resistencias_energia.de_la_esencia_invertida`).
 */
export function resistenciasDeLaEsenciaInvertida(
    nombre: string,
    filas: ReadonlyArray<{ Id_tipo: number; Tipo: string; Valor_base?: number; Por_esencia: number; Id_actitud?: number | null; Id_chakra?: number | null; }> | null | undefined,
    esencia: number,
    actitudes: ReadonlyArray<number> = [],
    vinculos: ReadonlyArray<number | null | undefined> = [],
): ResistenciaDeOtraFuente[] {
    const puntos = Math.max(0, toInt(esencia));
    const origen = puntos > 0 ? `${`${nombre ?? ''}`.trim()} (esencia ${puntos})` : `${nombre ?? ''}`.trim();
    const vinculados = vinculos.map((c) => toInt(c)).filter((c) => c > 0);
    return (filas ?? [])
        .filter((fila) => fila?.Id_actitud === null || fila?.Id_actitud === undefined || actitudes.includes(toInt(fila.Id_actitud)))
        .filter((fila) => toInt(fila?.Id_chakra) <= 0 || vinculados.includes(toInt(fila?.Id_chakra)))
        .map((fila) => ({ origen, idTipo: toInt(fila?.Id_tipo), energia: `${fila?.Tipo ?? ''}`, valor: toInt(fila?.Valor_base) + toInt(fila?.Por_esencia) * puntos, como: 'aptitud' as ComoCuentaLaResistencia }))
        .filter((r) => r.idTipo > 0 && r.valor > 0);
}

/**
 * El total de cada resistencia a la energía, con la misma regla que la ficha de la API (`resistenciasEnergia`,
 * `utils/resistencias_energia.py`). No se apilan (*Guía del Dungeon Master*, pág. 298): la natural es la más alta de la raza,
 * las plantillas y los rasgos raciales (`natural`), más las que se suman solo a ella (`se_suma_a_la_natural`: el acechador
 * invernal de Iborighu, que con el mago de la escarcha da frío 10, no 20); de esa y de las de las aptitudes de clase
 * (`aptitud`) cuenta la más alta (empate: la natural); y cada dote suma la suya (Resistencia a la energía, SRD épico: «tu
 * resistencia actual aumenta en 10»), como las `se_suma` (la quitina de la dromita). `dotes`, solo las que suman. Con una
 * inmunidad (`inmune`, tanda 8y), la energía sale con `inmune: true` y el total de las resistencias, por si la pierde.
 */
export function totalesDeResistencias(
    raza: { nombre: string; filas: ResistenciaEnergiaDato[]; } | null,
    plantillas: Array<{ nombre: string; filas: ResistenciaEnergiaDato[]; }>,
    dgs: number,
    dotes: ResistenciaDeDote[],
    otras: ReadonlyArray<ResistenciaDeOtraFuente> = [],
): ResistenciaEnergiaTotal[] {
    type Lista = Array<[string, number]>;
    const porTipo = new Map<number, { energia: string; natural: Lista; aLaNatural: Lista; aptitudes: Lista; sumadas: Lista; inmune: Lista; }>();
    const entrada = (idTipo: number, energia: string) => {
        if (!porTipo.has(idTipo))
            porTipo.set(idTipo, { energia, natural: [], aLaNatural: [], aptitudes: [], sumadas: [], inmune: [] });
        return porTipo.get(idTipo)!;
    };
    const grupo = { natural: 'natural', aptitud: 'aptitudes', se_suma: 'sumadas', se_suma_a_la_natural: 'aLaNatural', inmune: 'inmune' } as const;
    (raza?.filas ?? []).forEach((fila) => entrada(fila.Id_tipo, fila.Tipo).natural.push([raza!.nombre, fila.Valor]));
    plantillas.forEach((plantilla) => resistenciasDeLaPlantillaASusDgs(plantilla.filas, dgs)
        .forEach((fila) => entrada(fila.Id_tipo, fila.Tipo).natural.push([plantilla.nombre, fila.Valor])));
    dotes.filter((dote) => dote.valor > 0 && dote.idExtra > 0)
        .forEach((dote) => entrada(dote.idExtra, dote.extra).sumadas.push([dote.nombre, dote.valor]));
    otras.filter((otra) => toInt(otra.idTipo) > 0 && (toInt(otra.valor) > 0 || otra.como === 'inmune'))
        .forEach((otra) => entrada(toInt(otra.idTipo), otra.energia)[grupo[otra.como] ?? 'aptitudes'].push([otra.origen, toInt(otra.valor)]));
    const suma = (lista: Lista) => lista.reduce((total, [, valor]) => total + valor, 0);
    const masAlta = (lista: Lista) => Math.max(0, ...lista.map(([, valor]) => valor));
    // La más alta de la lista cuenta (una sola) si `cuentaAlguna`; las demás, no.
    const laMasAlta = (lista: Lista, cuentaAlguna: boolean) => {
        const mejor = masAlta(lista);
        let elegido = !cuentaAlguna;
        return lista.map(([origen, valor]) => {
            const cuenta = !elegido && valor === mejor;
            elegido = elegido || cuenta;
            return { origen, valor, cuenta };
        });
    };
    return [...porTipo.entries()]
        .sort(([a], [b]) => a - b)
        .map(([idTipo, item]) => {
            const natural = masAlta(item.natural) + suma(item.aLaNatural);
            const deAptitud = masAlta(item.aptitudes);
            const ganaLaNatural = natural >= deAptitud;
            const origenes = [
                ...laMasAlta(item.natural, ganaLaNatural),
                ...item.aLaNatural.map(([origen, valor]) => ({ origen, valor, cuenta: ganaLaNatural })),
                ...laMasAlta(item.aptitudes, !ganaLaNatural),
                ...item.sumadas.map(([origen, valor]) => ({ origen, valor, cuenta: true })),
                ...item.inmune.map(([origen]) => ({ origen, valor: 0, cuenta: true, inmune: true })),
            ];
            return {
                idTipo, energia: item.energia, total: Math.max(natural, deAptitud) + suma(item.sumadas),
                ...(item.inmune.length > 0 ? { inmune: true } : {}), origenes,
            };
        });
}
