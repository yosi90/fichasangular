import { Clase } from 'src/app/interfaces/clase';
import {
    CompaneroMonstruoDetalle,
    MonstruoDetalle,
    MonstruoNivelClase,
    MonturaAptitudNivel,
    MonturaProgresion,
    MonturaTabla,
} from 'src/app/interfaces/monstruo';
import { Personaje } from 'src/app/interfaces/personaje';
import { PersonajeCreateHabilidadMascotaDto, PersonajeCreateMonturaDto } from 'src/app/interfaces/personajes-api';
import { claveCompanero, EntradasSelectorCompanero } from './companero-reglas';
import { textoConSigno } from './equipo-texto';
import {
    aptitudesQueAbrenFilas,
    catalogoDeMascotaDesdeMonstruos,
    criaturaDeLaMascota,
    DotesDelAmo,
    EstadoMascota,
    evaluarMascotasDelCatalogo,
    filaDelNivel,
    filasDeSusListas,
    filasExcluidasDeLaMascota,
    FilaMascotaResuelta,
    FuenteMascota,
    fuentesMascota,
    idDelMonstruo,
    nivelConLasDotes,
    RAZON_MASCOTA_HOMEBREW,
    resolverCupoMascota,
    resolverFilaMascota,
    TextosMascota,
} from './mascota-cupos';
import { habilidadesDelMonstruo, vidaMediaPorDados } from './mascota-payload';
import { primerEntero, toInt } from './normalizacion';
import { carasDado } from './puntos-golpe';

/*
 * La montura especial, de los datos (tanda 8i de la API, en la web desde la 8k; contrato: catalogos.md, «La montura
 * especial, de los datos», y personajes.md, bloque `montura`). La misma regla que la API (`utils/montura.py`), sin ids ni
 * nombres fijos:
 * - **las fuentes**: las clases cuya tabla da una aptitud con `Otorga_montura` (`fuentesMascota`). La que tiene
 *   `Solo_mejora` no la da ni aporta a su nivel (el emisario divino: sus incrementos épicos y su resistencia a conjuros);
 *   la de `Solo_suma` solo suma si otra la da (el caballero del glaciar de hierro); la de `Nivel_personaje_hasta` aporta
 *   el nivel de personaje del amo hasta ese tope (el siervo infernal del guardia negro);
 * - **la tabla** (`GET /monturas/progresion`): la `Id_tabla_montura` de la primera que la da con una o la de por defecto,
 *   con sus incrementos épicos (las que la dan con la misma tabla e incrementos suman sus niveles) y `Ajuste_bonos` (los
 *   niveles de menos para los DG adicionales, la armadura natural y la Fuerza: el unicornio del paladín elfo);
 * - **la lista**: sus filas de `Niveles_clase` (`Mascota` «montura»), con el tamaño del amo que pidan (`Tamano_amo`) y,
 *   si una aptitud del personaje cierra la lista de su clase (`Cierra_la_lista`), solo las de esa aptitud;
 * - **la Inteligencia**, la de la tabla o la de su monstruo, la mayor, más sus incrementos; **la resistencia a
 *   conjuros**, el nivel de las que la dan y la mejoran más `Rc_sobre_nivel`, o la de su plantilla si es mayor (sus DG +
 *   `Rc_sobre_dg`, como mucho `Rc_maximo`).
 * Lo que elige con sus DG (rangos, dotes y mejoras) lo conserva la ficha; la API acepta lo que falta como pendiente.
 */

/** Las frases de la montura (en femenino), como las de la API. */
export const TEXTOS_MONTURA: TextosMascota = { mascota: 'montura', listaDe: 'monturas', listaPorDefecto: 'paladín', femenino: true };

/** El extra con el que el personaje lleva las aptitudes del vínculo con su montura (como «Compañero animal»). */
export const EXTRA_ESPECIAL_MONTURA = 'Montura';

/** Lo que dan las clases del personaje a su montura (`utils/montura.Niveles`). */
export interface NivelesMontura {
    nivel: number;
    incrementos: number;
    nivelRc: number;
    idTabla: number | null;
    ajusteBonos: number;
    incrementosBonos: number;
}

function soloMejora(fuente: FuenteMascota): boolean {
    return fuente.datos?.Solo_mejora === true;
}

function soloSuma(fuente: FuenteMascota): boolean {
    return fuente.datos?.Solo_suma === true;
}

/** Si esa fuente da la montura por sí sola: ni solo la mejora (`Solo_mejora`) ni solo suma si otra la da (`Solo_suma`). */
function laDaPorSiSola(fuente: FuenteMascota): boolean {
    return !soloMejora(fuente) && !soloSuma(fuente);
}

/**
 * Las fuentes que dan la montura (`utils/montura.calcular`): las que no son `Solo_mejora`, y solo si alguna la da por sí
 * sola (no `Solo_suma`); si no, ninguna.
 */
export function fuentesQueDanLaMontura(todas: readonly FuenteMascota[] | null | undefined): FuenteMascota[] {
    const fuentes = todas ?? [];
    return fuentes.some(laDaPorSiSola) ? fuentes.filter((f) => !soloMejora(f)) : [];
}

/** La fuente principal de la montura: la primera que la da por sí sola o, sin ella, la primera (para su nombre y su clase). */
export function fuentePrincipalDeLaMontura(fuentes: readonly FuenteMascota[] | null | undefined): FuenteMascota | undefined {
    return (fuentes ?? []).find(laDaPorSiSola) ?? (fuentes ?? [])[0];
}

function incremento(fuente: FuenteMascota): { desde: number; cada: number; } | null {
    const desde = fuente.datos?.Incremento_desde;
    const cada = toInt(fuente.datos?.Incremento_cada);
    return desde === null || desde === undefined || cada < 1 ? null : { desde: toInt(desde), cada };
}

/**
 * Los niveles de la montura con esas fuentes (`utils/montura.niveles_de`): `nivelPersonaje`, el del amo, para la clase con
 * `Nivel_personaje_hasta` (sin él, aporta como las demás).
 */
export function nivelesDeLaMontura(fuentes: readonly FuenteMascota[], nivelPersonaje: number | null): NivelesMontura {
    let nivel = 0, incrementos = 0, incrementosBonos = 0, nivelRc = 0, ajusteBonos = 0;
    let idTabla: number | null = null;
    const grupos = new Map<string, { desde: number; cada: number; suyas: FuenteMascota[]; }>();
    fuentes.forEach((fuente) => {
        const inc = incremento(fuente);
        if (soloMejora(fuente)) {
            nivelRc += fuente.nivelActual;
            if (inc) {
                const propios = Math.max(0, Math.floor((fuente.nivelActual - inc.desde) / inc.cada));
                incrementos += propios;
                incrementosBonos += propios;
            }
            return;
        }
        const hasta = fuente.datos?.Nivel_personaje_hasta;
        if (hasta !== null && hasta !== undefined && nivelPersonaje !== null) {
            nivel += Math.min(nivelPersonaje, toInt(hasta));
            nivelRc += nivelPersonaje;
        } else {
            nivel += fuente.aporta;
            nivelRc += fuente.aporta;
        }
        ajusteBonos += toInt(fuente.datos?.Ajuste_bonos);
        const tabla = fuente.datos?.Id_tabla_montura;
        if (idTabla === null && tabla !== null && tabla !== undefined)
            idTabla = toInt(tabla);
        if (inc) {
            const clave = `${tabla ?? ''}|${inc.desde}|${inc.cada}`;
            const grupo = grupos.get(clave) ?? { ...inc, suyas: [] };
            grupo.suyas.push(fuente);
            grupos.set(clave, grupo);
        }
    });
    grupos.forEach(({ desde, cada, suyas }) => {
        const suma = suyas.reduce((total, f) => total + f.nivelActual, 0);
        const ajuste = suyas.reduce((total, f) => total + toInt(f.datos?.Ajuste_bonos), 0);
        incrementos += Math.max(0, Math.floor((suma - desde) / cada));
        incrementosBonos += Math.max(0, Math.floor((suma + ajuste - desde) / cada));
    });
    return { nivel, incrementos, nivelRc, idTabla, ajusteBonos, incrementosBonos };
}

/** Las fuentes de la montura, su cupo, su nivel efectivo y las listas de las que elige, con lo que dan a su tabla. */
export interface EstadoCuposMontura extends EstadoMascota {
    niveles: NivelesMontura;
}

/**
 * El estado de la montura del personaje (`utils/montura.calcular`, la parte de las fuentes): solo la dan las que no son
 * `Solo_mejora`, y solo si alguna la da por sí sola (no `Solo_suma`); `nivelPersonaje`, el del amo (sus DG).
 */
export function resolverEstadoCuposMontura(personaje: Personaje, catalogoClases: Clase[], monturas: readonly unknown[] | null | undefined,
    delAmo: DotesDelAmo | null = null, nivelPersonaje: number | null = null): EstadoCuposMontura {
    const todas = fuentesMascota(personaje, catalogoClases, 'Otorga_montura');
    const laDan = fuentesQueDanLaMontura(todas);
    const conTope = laDan.some((f) => f.datos?.Nivel_personaje_hasta !== null && f.datos?.Nivel_personaje_hasta !== undefined);
    const niveles = nivelesDeLaMontura(todas, conTope ? nivelPersonaje : null);
    const conLasDotes = nivelConLasDotes(laDan.length > 0 ? niveles.nivel : 0, 'montura', delAmo);
    const ids = new Set(laDan.map((f) => f.idClase));
    const cupo = resolverCupoMascota(personaje, catalogoClases, (clase) => ids.has(toInt(clase?.Id)), monturas);
    return {
        ...cupo,
        niveles,
        nivelEfectivo: laDan.length > 0 ? conLasDotes.nivel : 0,
        fuentesMascota: laDan,
        listasIds: Array.from(new Set(laDan.map((f) => f.lista.id))).filter((id) => id > 0),
        aptitudesQueAbren: laDan.length > 0 ? aptitudesQueAbrenFilas(personaje, catalogoClases) : [],
        sinAptitudes: laDan.length > 0 ? filasExcluidasDeLaMascota(personaje, catalogoClases) : [],
        ataqueBase: primerEntero(personaje?.Ataque_base) ?? 0,
        sumasDeDotes: conLasDotes.sumas,
    };
}

/**
 * Las listas que cierra una aptitud del personaje (`utils/mascotas.listas_que_cierran`): `lista:aptitud` de las filas de
 * esas criaturas con `Cierra_la_lista` y una aptitud que tiene (la montura celestial del paladín planario).
 */
export function listasQueCierran(criaturas: ReadonlyArray<Pick<MonstruoDetalle, 'Niveles_clase'>>, aptitudes: readonly number[]): Set<string> {
    const tiene = new Set(aptitudes.map((id) => toInt(id)));
    const cierran = new Set<string>();
    criaturas.forEach((criatura) => (criatura?.Niveles_clase ?? []).forEach((fila) => {
        if (fila?.Cierra_la_lista && fila.Especial && tiene.has(toInt(fila.Especial.Id)))
            cierran.add(`${toInt(fila?.Clase?.Id)}:${toInt(fila.Especial.Id)}`);
    }));
    return cierran;
}

/** Las filas de montura de la criatura que le valen por el tamaño del amo y las listas cerradas (`cierran`). */
function filasDeLaMonturaParaElAmo(criatura: Pick<MonstruoDetalle, 'Niveles_clase'>, idTamanoAmo: number | null,
    cierran: ReadonlySet<string>): { filas: MonstruoNivelClase[]; porTamano: MonstruoNivelClase[]; } {
    const cerradas = new Set(Array.from(cierran).map((clave) => clave.split(':')[0]));
    const deMontura = (criatura?.Niveles_clase ?? []).filter((fila) => fila?.Mascota === 'montura')
        .filter((fila) => {
            const lista = `${toInt(fila?.Clase?.Id)}`;
            return !cerradas.has(lista) || (!!fila.Especial && cierran.has(`${lista}:${toInt(fila.Especial.Id)}`));
        });
    const cabe = (fila: MonstruoNivelClase) => !fila?.Tamano_amo || idTamanoAmo === null || toInt(fila.Tamano_amo.Id) === idTamanoAmo;
    return { filas: deMontura.filter(cabe), porTamano: deMontura.filter((fila) => !cabe(fila)) };
}

/**
 * La fila de la lista con la que el personaje tiene a esa montura y el nivel de su tabla (`resolverFilaMascota` con sus
 * filas para el tamaño del amo, `idTamanoAmo`, y las listas cerradas, `cierran`). Si solo la pide un amo de otro tamaño
 * (el poni de guerra, del paladín Pequeño), lo dice; si el ajuste la deja sin nivel, aún no se puede elegir.
 */
export function resolverFilaMontura(
    montura: Pick<MonstruoDetalle, 'Nombre' | 'Niveles_clase'> & { Plantilla?: { Id: number; } | null; Monstruo_origen?: { Nombre?: string; } | null; },
    estado: EstadoCuposMontura,
    dotesPersonaje: ReadonlySet<number>,
    { idTamanoAmo = null, cierran = new Set<string>() }: { idTamanoAmo?: number | null; cierran?: ReadonlySet<string>; } = {},
): FilaMascotaResuelta {
    const { filas, porTamano } = filasDeLaMonturaParaElAmo(montura, idTamanoAmo, cierran);
    const resuelta = resolverFilaMascota({ ...montura, Niveles_clase: filas }, estado, dotesPersonaje, TEXTOS_MONTURA);
    const criatura = criaturaDeLaMascota(montura);
    if (!resuelta.fila && filas.filter((f) => filasDeSusListas({ Niveles_clase: [f] }, estado).length > 0).length < 1
        && filasDeSusListas({ Niveles_clase: porTamano }, estado).length > 0) {
        const tamanos = Array.from(new Set(filasDeSusListas({ Niveles_clase: porTamano }, estado)
            .map((f) => `${f.Tamano_amo?.Nombre ?? ''}`.trim().toLocaleLowerCase('es')).filter((t) => t.length > 0)));
        const pide = `un amo de tamaño ${tamanos.join(' o ')}`;
        return { ...resuelta, razones: [`Pide ${pide}.`], motivo: `La montura «${criatura}» pide ${pide}` };
    }
    if (!resuelta.fila || resuelta.nivelTabla >= 1)
        return resuelta;
    const lista = `${resuelta.fila?.Clase?.Nombre ?? ''}`.trim().toLocaleLowerCase('es') || TEXTOS_MONTURA.listaPorDefecto;
    const ajuste = textoConSigno(resuelta.ajuste, '−');
    return {
        ...resuelta,
        fila: null,
        razones: [`Con el ajuste de su lista (${ajuste}), «${`${montura?.Nombre ?? ''}`.trim()}» se queda sin nivel efectivo de ${lista}: aún no se puede elegir.`],
        motivo: `Con el ajuste de su lista (${ajuste}), la montura «${criatura}» se queda sin nivel efectivo de ${lista}`,
    };
}

/** La tabla que sigue la montura: la de `idTabla` o, sin ella, la de por defecto. */
export function tablaDeLaMontura(progresion: MonturaProgresion | null | undefined, idTabla: number | null): MonturaTabla | null {
    const tablas = progresion?.Tablas ?? [];
    return (idTabla !== null ? tablas.find((t) => t.Id === idTabla) : tablas.find((t) => t.Por_defecto)) ?? null;
}

/** Lo que le da su tabla a la montura a su nivel (`utils/montura.calcular`, sus valores). */
export interface ValoresMontura {
    tabla: MonturaTabla | null;
    incrementos: number;
    dgAdi: number;
    /** Lo que suman la tabla y sus incrementos a la armadura natural y a la Fuerza de su monstruo. */
    armaduraNatural: number;
    fuerza: number;
    /** Su Inteligencia (la de la tabla o la de su monstruo, la mayor, con sus incrementos), o la de su monstruo. */
    inteligencia: number | null;
    rc: number | null;
}

/**
 * Los valores de la montura con su tabla a `nivelTabla` (su nivel efectivo con el ajuste de su fila), sus `niveles`, la
 * Inteligencia y los DG de su monstruo y su plantilla (la de su fila: la infernal del siervo).
 */
export function valoresDeLaMontura(progresion: MonturaProgresion | null | undefined, niveles: NivelesMontura, nivelTabla: number,
    monstruo: { inteligencia: number | null; dados: number; }, idPlantilla: number): ValoresMontura {
    const tabla = tablaDeLaMontura(progresion, niveles.idTabla);
    const bonos = tabla ? filaDelNivel(tabla.Bonos, nivelTabla) : null;
    const incrementos = bonos ? niveles.incrementos : 0;
    const deLosBonos = tabla ? filaDelNivel(tabla.Bonos, nivelTabla + niveles.ajusteBonos) : null;
    const incrementosBonos = deLosBonos ? niveles.incrementosBonos : 0;
    const dgAdi = (deLosBonos?.Dg_adicionales ?? 0) + incrementosBonos * (tabla?.Incremento.Dg_adicionales ?? 0);
    const armaduraNatural = (deLosBonos?.Armadura_natural ?? 0) + incrementosBonos * (tabla?.Incremento.Armadura_natural ?? 0);
    const fuerza = (deLosBonos?.Fuerza ?? 0) + incrementosBonos * (tabla?.Incremento.Fuerza ?? 0);
    let inteligencia = monstruo.inteligencia;
    if (bonos && tabla) {
        const base = inteligencia === null ? bonos.Inteligencia : Math.max(bonos.Inteligencia, inteligencia);
        inteligencia = base + incrementos * tabla.Incremento.Inteligencia;
    }
    let rc = bonos && bonos.Rc_sobre_nivel !== null ? niveles.nivelRc + bonos.Rc_sobre_nivel : null;
    const plantilla = (progresion?.Plantillas ?? []).find((p) => p.Id === toInt(idPlantilla) && toInt(idPlantilla) > 0);
    if (plantilla) {
        let dePlantilla = Math.max(0, monstruo.dados + dgAdi) + plantilla.Rc_sobre_dg;
        if (plantilla.Rc_maximo !== null)
            dePlantilla = Math.min(dePlantilla, plantilla.Rc_maximo);
        if (rc === null || dePlantilla > rc)
            rc = dePlantilla;
    }
    return { tabla, incrementos, dgAdi, armaduraNatural, fuerza, inteligencia, rc };
}

/** Lo que da la tabla de la montura a su nivel: a ella (aptitudes y dotes) y a su amo, sin las filas excluidas. */
export function aptitudesMonturaDelNivel(progresion: MonturaProgresion | null | undefined, tabla: MonturaTabla | null, nivelTabla: number,
    sinAptitudes: readonly number[] = []): { especiales: number[]; dotes: number[]; delAmo: MonturaAptitudNivel[]; } {
    const excluidas = new Set(sinAptitudes.map((id) => toInt(id)));
    const resultado = { especiales: [] as number[], dotes: [] as number[], delAmo: [] as MonturaAptitudNivel[] };
    if (!tabla)
        return resultado;
    (progresion?.Aptitudes ?? []).forEach((aptitud) => {
        if (aptitud.Tabla !== tabla.Id || aptitud.Nivel > nivelTabla || excluidas.has(toInt(aptitud.Id)))
            return;
        if (aptitud.Destinatario === 'amo' || aptitud.Destinatario === 'ambos')
            resultado.delAmo.push(aptitud);
        if (aptitud.Destinatario === 'mascota' || aptitud.Destinatario === 'ambos') {
            if (aptitud.Especial)
                resultado.especiales.push(toInt(aptitud.Especial.Id));
            else if (aptitud.Dote)
                resultado.dotes.push(toInt(aptitud.Dote.Id));
        }
    });
    return resultado;
}

/** Los DG de su monstruo (sin los adicionales; uno como poco). */
export function dadosDelMonstruo(monstruo: Pick<MonstruoDetalle, 'Dados_golpe'> | null | undefined): number {
    return Math.max(0, primerEntero(`${monstruo?.Dados_golpe?.Cantidad ?? ''}`) ?? 0);
}

function caracteristica(monstruo: Pick<MonstruoDetalle, 'Caracteristicas'> | null | undefined, clave: string): number | null {
    const valor = (monstruo?.Caracteristicas as Record<string, number | null> | undefined)?.[clave];
    return valor === null || valor === undefined ? null : toInt(valor);
}

/** La montura del motor: la criatura del catálogo (con sus filas), su nombre propio, si está inactiva y lo que trae guardado. */
export type MonturaDelPersonaje = CompaneroMonstruoDetalle & {
    /** La montura tal como la guarda la ficha (lo que eligió con sus DG se conserva), o `undefined` si es nueva. */
    Guardada?: PersonajeCreateMonturaDto;
};

/** Los ids de las características de las mejoras de la montura: los de la API (`utils/companero_animal`), por su nombre. */
const CARACTERISTICA_DE_MEJORA: Record<number, string> = { 1: 'Fuerza', 2: 'Destreza', 3: 'Constitucion', 4: 'Inteligencia', 5: 'Sabiduria', 6: 'Carisma' };

/**
 * La montura para el alta (`montura`): con su tabla a su nivel o, inactiva (`calculo` `null`), los valores de su monstruo;
 * lo que eligió con sus DG (rangos, dotes con `dg` y mejoras), lo de la ficha que le cabe en sus DG; y sus PG, los de la
 * ficha si sus DG no cambian, o los medios de sus DG.
 */
export function monturaParaGuardar(montura: MonturaDelPersonaje,
    calculo: { valores: ValoresMontura; especiales: number[]; dotes: number[]; } | null): PersonajeCreateMonturaDto {
    const guardada = montura.Guardada;
    const dados = dadosDelMonstruo(montura);
    const dgAdi = calculo ? calculo.valores.dgAdi : 0;
    const totales = dados + dgAdi;
    const mejoras = (guardada?.mejoras ?? []).filter((m) => toInt(m.dg) > 0 && toInt(m.dg) <= totales);
    const conMejoras = (clave: string, base: number) => base + mejoras.filter((m) => CARACTERISTICA_DE_MEJORA[toInt(m.idCaracteristica)] === clave).length;
    const caras = carasDado(montura?.Dados_golpe?.Tipo_dado?.Nombre);
    const modCon = toInt(caracteristica(montura, 'Constitucion_modificador'));
    const vida = guardada && toInt(guardada.dgAdi) === dgAdi && toInt(guardada.vida) >= Math.max(1, totales)
        ? toInt(guardada.vida) : vidaMediaPorDados(totales, caras, modCon);
    const inteligencia = calculo ? calculo.valores.inteligencia : caracteristica(montura, 'Inteligencia');
    const habilidades: PersonajeCreateHabilidadMascotaDto[] = guardada?.habilidades
        ? guardada.habilidades.map((h) => ({ ...h }))
        : habilidadesDelMonstruo(montura?.Habilidades);
    const elegidas = (guardada?.dotes ?? []).filter((d) => toInt(d.dg) > 0 && toInt(d.dg) <= totales);
    return {
        nombre: `${montura?.Nombre ?? ''}`.trim().slice(0, 50) || 'Montura',
        idMonstruo: idDelMonstruo(montura),
        idPlantilla: Math.max(0, toInt(montura?.Plantilla?.Id)),
        vida,
        dgAdi,
        armaduraNatural: toInt(montura?.Defensa?.Armadura_natural) + (calculo ? calculo.valores.armaduraNatural : 0),
        fuerza: conMejoras('Fuerza', toInt(caracteristica(montura, 'Fuerza')) + (calculo ? calculo.valores.fuerza : 0)),
        destreza: conMejoras('Destreza', toInt(caracteristica(montura, 'Destreza'))),
        inteligencia: conMejoras('Inteligencia', toInt(inteligencia)),
        rc: calculo && calculo.valores.rc !== null ? calculo.valores.rc : 'No',
        habilidades,
        especiales: (calculo?.especiales ?? []).map((idEspecial) => ({ idEspecial, idExtra: 0 })),
        dotes: [...(calculo?.dotes ?? []).map((idDote) => ({ idDote, idExtra: 0 })), ...elegidas.map((d) => ({ ...d }))],
        mejoras: mejoras.map((m) => ({ dg: toInt(m.dg), idCaracteristica: toInt(m.idCaracteristica) })),
        ...(calculo ? {} : { inactiva: true }),
    };
}

/** El catálogo de la creación de la montura: una entrada por criatura y plantilla de sus filas de montura (como el compañero). */
export function construirCatalogoMonturasDesdeMonstruos(monstruos: MonstruoDetalle[]): MonturaDelPersonaje[] {
    return catalogoDeMascotaDesdeMonstruos(monstruos, 'montura',
        (m) => (m?.Niveles_clase ?? []).some((f) => f?.Mascota === 'montura'),
        (entrada, id) => ({ ...entrada, Id_companero: id, Dg_adi: 0, Trucos_adi: 0 }) as MonturaDelPersonaje);
}

/**
 * Lo que enseña el selector de la montura (el del compañero, con sus textos): las que puede elegir y las que no, por
 * `claveCompanero`; sin el filtro de nivel (la lista de la montura es corta) ni el aviso acuático.
 */
export interface EntradasSelectorMontura extends EntradasSelectorCompanero {
    elegibles: MonturaDelPersonaje[];
    bloqueados: Array<{ companero: MonturaDelPersonaje; razones: string[]; nivelMinimoRequerido: number | null; }>;
}

/** Las entradas del selector de la montura con lo que tiene el personaje (su estado, sus dotes, su tamaño y el homebrew). */
export function entradasDelSelectorMontura(input: {
    monturas: readonly MonturaDelPersonaje[];
    estado: EstadoCuposMontura;
    dotesPersonaje: ReadonlySet<number>;
    idTamanoAmo: number | null;
    incluirHomebrew: boolean;
}): EntradasSelectorMontura {
    const cierran = listasQueCierran(input.monturas, input.estado.aptitudesQueAbren);
    const evaluaciones = evaluarMascotasDelCatalogo(input.monturas, {
        id: (m) => toInt(m?.Id_companero),
        clave: claveCompanero,
        nombre: (m) => m?.Nombre,
        evaluar: (montura) => {
            const resuelta = resolverFilaMontura(montura, input.estado, input.dotesPersonaje, { idTamanoAmo: input.idTamanoAmo, cierran });
            const razones = [...resuelta.razones];
            if (!input.incluirHomebrew && montura?.Oficial === false)
                razones.push(RAZON_MASCOTA_HOMEBREW);
            return { montura, elegible: razones.length < 1, razones, nivelMinimo: resuelta.nivelMinimo, ajuste: resuelta.ajuste };
        },
    });
    const nivelesRequeridos: Record<string, number> = {};
    const ajustes: Record<string, number> = {};
    evaluaciones.forEach((e) => {
        ajustes[claveCompanero(e.montura)] = toInt(e.ajuste);
        if (toInt(e.nivelMinimo) > 0)
            nivelesRequeridos[claveCompanero(e.montura)] = toInt(e.nivelMinimo);
    });
    return {
        elegibles: evaluaciones.filter((e) => e.elegible).map((e) => e.montura),
        bloqueados: evaluaciones.filter((e) => !e.elegible).map((e) => ({ companero: e.montura, razones: e.razones, nivelMinimoRequerido: e.nivelMinimo })),
        nivelesRequeridos,
        ajustes,
        nivelesDisponibles: [],
        nivelSeleccionado: null,
        soloAcuaticos: {},
    };
}
