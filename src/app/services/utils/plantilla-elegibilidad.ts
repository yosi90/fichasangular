import { Plantilla, PlantillaCompatibilidadTipo } from "src/app/interfaces/plantilla";
import { TipoCriatura } from "src/app/interfaces/tipo_criatura";
import { valorCaracteristicaPorId } from './caracteristicas';
import {
    extraerEjesAlineamientoDesdeContrato,
    getAlineamientoBasicoIdPorNombre,
    getVectorDesdeNombreBasico,
    idBasicoDePrerrequisitoAlineamiento,
    nombreBasicoDesdeVector,
} from "./alineamiento-contrato";
import { normalizarTexto, toNumber } from 'src/app/services/utils/normalizacion';
import { leerComodin } from './comodin';
import { ClaveEntidadPrerrequisito, existeCoincidenciaClaveEntidad } from './identidad-prerrequisitos';
import { frasePrerrequisito } from './prerrequisito-frase';
import { ClaseConNivel, MotivosPrerrequisitos, compararActitud, compararNivelDeClase, compararSubtipo, compararTamano } from './prerrequisitos-evaluacion';

export type EstadoElegibilidadPlantilla = "eligible" | "blocked_failed" | "blocked_unknown";

export interface CaracteristicasEvaluacion {
    Fuerza: number;
    Destreza: number;
    Constitucion: number;
    Inteligencia: number;
    Sabiduria: number;
    Carisma: number;
}

export interface PlantillaEvaluacionContexto {
    alineamiento: string;
    caracteristicas: CaracteristicasEvaluacion;
    tamanoRazaId: number;
    tiposCriaturaMiembroIds: number[];
    // Compatibilidad temporal con contexto legacy.
    tipoCriaturaActualId?: number;
    incluirHomebrew: boolean;
    seleccionadas: { Id: number; Nombre: string; Nacimiento: boolean; Licantropia?: boolean; }[];
    /** Los niveles de clase que ya tiene: una plantilla de nacimiento solo se elige antes del primero (decisión del 2026-10-18). */
    nivelesClase?: number;
    /** El nivel de lanzador arcano o divino más alto, para `nivel_lanzador` (el liche). */
    nivelLanzador?: number;
    /** Las dotes del personaje, para `dote` (el liche: Fabricar objeto maravilloso). */
    dotes?: ClaveEntidadPrerrequisito[];
    /**
     * El tamaño de la criatura base para `tamano_minimo` y `tamano_maximo`: el de la raza con los pasos de tamaño de las
     * plantillas ya elegidas (`null` si no se conoce).
     */
    tamanoId?: number | null;
    /** Los DG totales (raciales, de clase y de plantilla) para `dg`: un «personaje de nivel 6» cuenta sus DG totales. */
    dgTotal?: number;
    /** Los subtipos de la raza (y su raza base) y de las plantillas ya elegidas, para `subtipo` y `subtipo_prohibido`. */
    subtipos?: ClaveEntidadPrerrequisito[];
    /** Sus clases con su nivel, para `nivel_de_clase` (el liche seco: caminante del yermo 10). */
    clasesConNivel?: ClaseConNivel[];
    /** El nivel de poder psiónico más alto que manifiesta, para `lanzar_poder_psionico_nivel` (el erudito espectral: 6). */
    nivelPoderPsionicoMaximo?: number;
}

export interface PlantillaEvaluacionResultado {
    estado: EstadoElegibilidadPlantilla;
    razones: string[];
    advertencias: string[];
    /**
     * Si lo único que falla son sus prerrequisitos (`Prerrequisitos`): la creación deja elegirla saltándoselos, y el
     * personaje pasa a ser homebrew (`docs/publica/REGLAS_DE_CREACION.md`). No lo es si falla otra regla (ya elegida,
     * otra licántropa, una de nacimiento con niveles de clase, el tamaño, homebrew sin incluir).
     */
    saltable?: boolean;
}

export interface SimulacionPlantillasResultado {
    tipoCriaturaActualId: number;
    tipoCriaturaActualNombre: string;
    licantropiaActiva: boolean;
    heredadaActiva: boolean;
    /**
     * Las plantillas que le cambian de verdad el tipo, por su id: la pareja de tipos que le toca lleva a otro tipo (no a
     * «Cualquiera» ni al que ya tenía). Con ellas gana el subtipo que da cambiar de tipo (el agrandado, MM1, pág. 291).
     */
    cambianElTipo: number[];
}

export interface ResolucionAlineamientoPlantillas {
    alineamiento: string;
    conflicto: boolean;
    razones: string[];
}

/** «Cualquiera» como tipo nuevo (`Tipo_nuevo_comodin` de la API): la plantilla no cambia el tipo de la criatura. */
function esTipoNuevoSinCambio(compat: PlantillaCompatibilidadTipo): boolean {
    return compat.Tipo_nuevo_comodin === "cualquiera";
}

function getAlineamientoBasicoId(alineamiento: string): number {
    return getAlineamientoBasicoIdPorNombre(alineamiento);
}

function toAlineamientoFromVector(ley: number, moral: number): string {
    return nombreBasicoDesdeVector(ley, moral);
}

function getVectorFromAlineamientoNombre(nombre: string): { ley: number; moral: number; } | null {
    return getVectorDesdeNombreBasico(nombre);
}

function esPrioridadValida(prioridad: number): boolean {
    return Number.isFinite(prioridad) && prioridad > 0;
}

function extraerRestriccionPlantilla(plantilla: Plantilla): {
    prioridad: number;
    ley: number | null;
    moral: number | null;
    origen: string;
} {
    const alineamiento = plantilla?.Alineamiento;
    const prioridad = toNumber(alineamiento?.Prioridad?.Id_prioridad);
    const origen = `${plantilla?.Nombre ?? "Plantilla"}`.trim() || "Plantilla";

    const ejes = extraerEjesAlineamientoDesdeContrato(alineamiento);

    return {
        prioridad,
        ley: ejes.ley,
        moral: ejes.moral,
        origen,
    };
}

export function resolverAlineamientoPlantillas(
    alineamientoBase: string,
    seleccionadas: Plantilla[]
): ResolucionAlineamientoPlantillas {
    const baseVector = getVectorFromAlineamientoNombre(alineamientoBase) ?? { ley: 0, moral: 0 };
    const razones: string[] = [];
    let restriccionLeyValor: number | null = null;
    let restriccionLeyPrioridad = -1;
    let restriccionLeyOrigen = "";
    let restriccionMoralValor: number | null = null;
    let restriccionMoralPrioridad = -1;
    let restriccionMoralOrigen = "";

    const aplicarRestriccion = (
        eje: "ley" | "moral",
        valor: number | null,
        prioridad: number,
        origen: string
    ) => {
        if (valor === null || !esPrioridadValida(prioridad))
            return;

        if (eje === "ley") {
            if (restriccionLeyValor === null || prioridad > restriccionLeyPrioridad) {
                restriccionLeyValor = valor;
                restriccionLeyPrioridad = prioridad;
                restriccionLeyOrigen = origen;
                return;
            }
            if (prioridad === restriccionLeyPrioridad && valor !== restriccionLeyValor) {
                razones.push(
                    `Conflicto de alineamiento (${eje}) entre "${restriccionLeyOrigen}" y "${origen}" (prioridad ${prioridad})`
                );
            }
            return;
        }

        if (restriccionMoralValor === null || prioridad > restriccionMoralPrioridad) {
            restriccionMoralValor = valor;
            restriccionMoralPrioridad = prioridad;
            restriccionMoralOrigen = origen;
            return;
        }
        if (prioridad === restriccionMoralPrioridad && valor !== restriccionMoralValor) {
            razones.push(
                `Conflicto de alineamiento (${eje}) entre "${restriccionMoralOrigen}" y "${origen}" (prioridad ${prioridad})`
            );
        }
    };

    seleccionadas.forEach((plantilla) => {
        const restriccion = extraerRestriccionPlantilla(plantilla);
        aplicarRestriccion("ley", restriccion.ley, restriccion.prioridad, restriccion.origen);
        aplicarRestriccion("moral", restriccion.moral, restriccion.prioridad, restriccion.origen);
    });

    const leyFinal = restriccionLeyValor ?? baseVector.ley;
    const moralFinal = restriccionMoralValor ?? baseVector.moral;

    return {
        alineamiento: toAlineamientoFromVector(leyFinal, moralFinal),
        conflicto: razones.length > 0,
        razones,
    };
}


function parseOpcional(entry: Record<string, any>): { value: number; unknown: boolean } {
    if (entry === null || typeof entry !== "object")
        return { value: 0, unknown: true };

    const raw = entry["opcional"] ?? entry["Opcional"] ?? entry["o"] ?? entry["O"] ?? 0;
    const n = Number(raw);
    if (Number.isInteger(n) && n >= 0)
        return { value: n, unknown: false };

    return { value: 0, unknown: true };
}

/** Registra un prerrequisito con su frase; un `Opcional` que no se entiende no deja evaluarlo. */
function registrarPrerrequisito(
    motivos: MotivosPrerrequisitos,
    clave: string,
    entry: Record<string, any>,
    evaluable: boolean,
    cumple: boolean,
    razonUnknown: string
): void {
    const opcional = parseOpcional(entry);
    if (opcional.unknown) {
        motivos.unknown.push("Campo opcional con formato no reconocido");
        return;
    }
    motivos.registrar({
        grupoOpcional: opcional.value,
        evaluable,
        cumple,
        razonUnknown,
        frase: frasePrerrequisito(clave, entry),
    });
}

function parseCaracteristicaId(entry: Record<string, any>): number {
    const candidates = [
        entry?.["Id_caracteristica"],
        entry?.["id_caracteristica"],
        entry?.["c"],
        entry?.["Id"],
        entry?.["id"],
    ];

    for (const value of candidates) {
        const n = toNumber(value);
        if (n > 0)
            return n;
    }

    return 0;
}

function parseCantidad(entry: Record<string, any>): number {
    const candidates = [
        entry?.["Cantidad"],
        entry?.["cantidad"],
        entry?.["Valor"],
        entry?.["valor"],
        entry?.["d"],
        entry?.["c"],
    ];

    for (const value of candidates) {
        const n = toNumber(value, Number.NaN);
        if (Number.isFinite(n))
            return n;
    }

    return Number.NaN;
}


function parseTipoCompId(entry: Record<string, any>): number {
    const candidates = [
        entry?.["Id_tipo_compatible"],
        entry?.["id_tipo_compatible"],
        entry?.["Id_tipo_comp"],
        entry?.["id_tipo_comp"],
        entry?.["Id_tipo"],
        entry?.["id_tipo"],
        entry?.["i"],
        entry?.["Id"],
        entry?.["id"],
    ];

    for (const value of candidates) {
        const n = toNumber(value);
        if (n > 0)
            return n;
    }

    return 0;
}

function parseTipoNuevoId(entry: Record<string, any>): number {
    const candidates = [
        entry?.["Id_tipo_nuevo"],
        entry?.["id_tipo_nuevo"],
        entry?.["Id_nuevo"],
        entry?.["id_nuevo"],
        entry?.["Id_tipo_resultante"],
        entry?.["id_tipo_resultante"],
    ];

    for (const value of candidates) {
        const n = toNumber(value);
        if (n > 0)
            return n;
    }

    return 0;
}

/**
 * Si se ofrece la plantilla al crear el personaje o al adquirirla (API 1.29.0, las reglas de `400 plantilla_solo_catalogo`
 * y `plantilla_solo_pnj`, que ni el máster se salta): una solo de catálogo (`Solo_catalogo`), nunca; una sin ajuste de
 * nivel (`Ajuste_nivel` `null`, el «—» del libro), solo a un PNJ. Sale de los datos, no del nombre.
 */
export function plantillaSeOfrece(plantilla: Pick<Plantilla, 'Solo_catalogo' | 'Ajuste_nivel'> | null | undefined, esPnj: boolean): boolean {
    if (!plantilla || plantilla.Solo_catalogo === true)
        return false;
    return esPnj || plantilla.Ajuste_nivel !== null;
}

/**
 * Si la plantilla es de licántropo: la que añade los DG del animal (`Licantronia_dg`, que solo tienen los licántropos;
 * decisión del 2026-10-24 sobre el Manual de monstruos). Sale de los datos, no del nombre.
 */
export function esPlantillaLicantropa(plantilla: Pick<Plantilla, 'Licantronia_dg'> | null | undefined): boolean {
    const dg = plantilla?.Licantronia_dg;
    return !!dg && (toNumber(dg.Multiplicador) > 0 || toNumber(dg.Suma) !== 0);
}

export function obtenerCompatibilidadTipo(plantilla: Plantilla, tipoActualId: number): PlantillaCompatibilidadTipo | null {
    const candidatas = (plantilla?.Compatibilidad_tipos ?? []).filter(c => c.Id_tipo_comp === tipoActualId);
    if (candidatas.length > 0)
        return candidatas[0];

    const porPrerrequisitos = (plantilla?.Prerrequisitos?.criaturas_compatibles ?? []).map(entry => ({
        Id_tipo_comp: parseTipoCompId(entry),
        Id_tipo_nuevo: parseTipoNuevoId(entry),
        Tipo_comp: `${entry?.["Tipo_comp"] ?? entry?.["tipo_comp"] ?? entry?.["Tipo_compatible"] ?? entry?.["tipo_compatible"] ?? ""}`,
        Tipo_nuevo: `${entry?.["Tipo_nuevo"] ?? entry?.["tipo_nuevo"] ?? ""}`,
        Tipo_nuevo_comodin: leerComodin(entry?.["Tipo_nuevo_comodin"]),
        Opcional: parseOpcional(entry).value,
    })).filter(item => item.Id_tipo_comp > 0 && item.Id_tipo_comp === tipoActualId);

    return porPrerrequisitos[0] ?? null;
}

export function simularEstadoPlantillas(
    tipoBase: TipoCriatura,
    seleccionadas: Plantilla[]
): SimulacionPlantillasResultado {
    let tipoCriaturaActualId = toNumber(tipoBase?.Id);
    let tipoCriaturaActualNombre = `${tipoBase?.Nombre ?? "-"}`;
    let licantropiaActiva = false;
    let heredadaActiva = false;
    const cambianElTipo: number[] = [];

    seleccionadas.forEach(plantilla => {
        licantropiaActiva = licantropiaActiva || esPlantillaLicantropa(plantilla);
        heredadaActiva = heredadaActiva || !!plantilla.Nacimiento;

        const compat = obtenerCompatibilidadTipo(plantilla, tipoCriaturaActualId);
        if (!compat)
            return;

        // Si el tipo nuevo es el comodín «Cualquiera», la plantilla no altera el tipo de criatura actual.
        if (esTipoNuevoSinCambio(compat))
            return;

        if (compat.Id_tipo_nuevo > 0) {
            if (compat.Id_tipo_nuevo !== tipoCriaturaActualId)
                cambianElTipo.push(toNumber(plantilla?.Id));
            tipoCriaturaActualId = compat.Id_tipo_nuevo;
            if ((compat.Tipo_nuevo ?? "").trim().length > 0)
                tipoCriaturaActualNombre = `${compat.Tipo_nuevo}`;
            else
                tipoCriaturaActualNombre = `Tipo #${compat.Id_tipo_nuevo}`;
        }
    });

    return {
        tipoCriaturaActualId,
        tipoCriaturaActualNombre,
        licantropiaActiva,
        heredadaActiva,
        cambianElTipo,
    };
}

/**
 * Los rasgos del tipo de la criatura sin los que quitan sus plantillas y sus subtipos (`Rasgos_tipo_quitados`): con la
 * plantilla o el subtipo no los tiene aunque sean de su tipo (el fantasma de *La senda de los fantasmas*, ajeno sin «sin
 * alma (ajenos)» ni su visión en la oscuridad; el constructo viviente del forjado, sin la visión ni las inmunidades del
 * constructo que no conserva). La misma regla que la ficha de la API (`tc.Rasgos`, `tipo_sin_rasgos_quitados`).
 */
export function rasgosTipoSinQuitados<T extends { Id?: number | null; }>(
    rasgos: T[],
    quitan: readonly ({ Rasgos_tipo_quitados?: readonly { Id?: number | null; }[] | null; } | null | undefined)[],
): T[] {
    const quitados = new Set<number>();
    (quitan ?? []).forEach((origen) => (origen?.Rasgos_tipo_quitados ?? [])
        .forEach((rasgo) => quitados.add(toNumber(rasgo?.Id))));
    if (quitados.size < 1)
        return rasgos;
    return (rasgos ?? []).filter((rasgo) => !quitados.has(toNumber(rasgo?.Id)));
}

export function evaluarElegibilidadPlantilla(
    plantilla: Plantilla,
    ctx: PlantillaEvaluacionContexto
): PlantillaEvaluacionResultado {
    const fail: string[] = [];
    const unknown: string[] = [];

    const nombreNormalizado = normalizarTexto(plantilla.Nombre);

    if (!ctx.incluirHomebrew && !plantilla.Oficial)
        fail.push("Plantilla no oficial");

    if (ctx.seleccionadas.some(s => s.Id === plantilla.Id || normalizarTexto(s.Nombre) === nombreNormalizado))
        fail.push("Ya seleccionada");

    const licantropiaActiva = ctx.seleccionadas.some(s => !!s.Licantropia);
    if (esPlantillaLicantropa(plantilla) && licantropiaActiva)
        fail.push("Ya hay una plantilla licantropa seleccionada");

    // Una plantilla de nacimiento (heredada) se elige a nivel 0, antes del primer nivel de clase (decisión del
    // propietario del 2026-10-18). El Manual de monstruos no limita cuántas heredadas se pueden añadir.
    if (plantilla.Nacimiento && toNumber(ctx.nivelesClase) > 0)
        fail.push("Una plantilla de nacimiento solo se elige antes del primer nivel de clase");

    const tamanoRaza = toNumber(ctx.tamanoRazaId);
    const tamanoPlantilla = toNumber(plantilla?.Tamano?.Id);
    if (tamanoRaza > 0 && tamanoPlantilla !== 0) {
        if (tamanoPlantilla < tamanoRaza - 1 || tamanoPlantilla > tamanoRaza + 1)
            fail.push("Tamaño incompatible con la raza base");
    }

    const alineamientoId = getAlineamientoBasicoId(ctx.alineamiento);
    if (alineamientoId <= 0)
        unknown.push("No se pudo interpretar el alineamiento actual");

    const flags = plantilla?.Prerrequisitos_flags ?? {};
    const prer = plantilla?.Prerrequisitos ?? {
        actitud_requerido: [],
        actitud_prohibido: [],
        alineamiento_requerido: [],
        caracteristica: [],
        criaturas_compatibles: [],
    };
    const motivos = new MotivosPrerrequisitos();
    const tiposMiembroRaw = Array.isArray(ctx.tiposCriaturaMiembroIds)
        ? ctx.tiposCriaturaMiembroIds
        : [];
    const tiposCriaturaMiembroIds = Array.from(new Set([
        ...tiposMiembroRaw.map((id: number) => toNumber(id)).filter((id: number) => id > 0),
        toNumber(ctx.tipoCriaturaActualId),
    ].filter((id: number) => id > 0)));

    if (flags.actitud_prohibido) {
        (prer.actitud_prohibido ?? []).forEach((entry) => {
            const { evaluable, cumple, razonUnknown } = compararActitud(entry, alineamientoId, true);
            registrarPrerrequisito(motivos, "actitud_prohibido", entry, evaluable, cumple, razonUnknown);
        });
    }

    if (flags.actitud_requerido) {
        (prer.actitud_requerido ?? []).forEach((entry) => {
            const { evaluable, cumple, razonUnknown } = compararActitud(entry, alineamientoId, false);
            registrarPrerrequisito(motivos, "actitud_requerido", entry, evaluable, cumple, razonUnknown);
        });
    }

    if (flags.alineamiento_requerido) {
        (prer.alineamiento_requerido ?? []).forEach((entry) => {
            // El básico (1-9), no `Id_alineamiento` (la combinación de la tabla `alineamientos`).
            const requiredId = idBasicoDePrerrequisitoAlineamiento(entry);
            const evaluable = requiredId > 0 && alineamientoId > 0;
            const cumple = evaluable ? requiredId === alineamientoId : false;
            registrarPrerrequisito(motivos, "alineamiento_requerido", entry, evaluable, cumple, "Alineamiento requerido con formato no reconocido");
        });
    }

    if (flags.caracteristica) {
        (prer.caracteristica ?? []).forEach((entry) => {
            const carId = parseCaracteristicaId(entry);
            const valorMin = parseCantidad(entry);
            const valorActual = valorCaracteristicaPorId(ctx.caracteristicas, carId);
            const evaluable = carId > 0 && Number.isFinite(valorMin) && Number.isFinite(valorActual);
            const cumple = evaluable ? valorActual >= valorMin : false;
            registrarPrerrequisito(motivos, "caracteristica", entry, evaluable, cumple, "Caracteristica requerida con formato no reconocido");
        });
    }

    if (flags.criaturas_compatibles) {
        (prer.criaturas_compatibles ?? []).forEach((entry) => {
            const tipoCompId = parseTipoCompId(entry);
            const evaluable = tipoCompId > 0 && tiposCriaturaMiembroIds.length > 0;
            const cumple = evaluable ? tiposCriaturaMiembroIds.includes(tipoCompId) : false;
            registrarPrerrequisito(motivos, "criaturas_compatibles", entry, evaluable, cumple, "Compatibilidad de criatura con formato no reconocido");
        });
    }

    if (flags.nivel_lanzador) {
        (prer.nivel_lanzador ?? []).forEach((entry) => {
            const nivel = toNumber(entry?.["Nivel"] ?? entry?.["nivel"]);
            const evaluable = nivel > 0;
            const cumple = evaluable ? toNumber(ctx.nivelLanzador) >= nivel : false;
            registrarPrerrequisito(motivos, "nivel_lanzador", entry, evaluable, cumple, "Nivel de lanzador con formato no reconocido");
        });
    }

    if (flags.dote) {
        (prer.dote ?? []).forEach((entry) => {
            const idDote = toNumber(entry?.["Id_dote_prerrequisito"] ?? entry?.["Id_dote"]);
            const nombreDote = `${entry?.["Dote_prerrequisito"] ?? entry?.["Dote"] ?? ""}`;
            const evaluable = idDote > 0 || normalizarTexto(nombreDote).length > 0;
            const cumple = evaluable && existeCoincidenciaClaveEntidad(ctx.dotes ?? [], idDote, nombreDote);
            registrarPrerrequisito(motivos, "dote", entry, evaluable, cumple, "Dote de prerrequisito con formato no reconocido");
        });
    }

    // Llevar ya otra plantilla (el demiliche, un liche: Manual de niveles épicos, pág. 180; API 1.121.0).
    if (flags.plantilla) {
        const suyas = ctx.seleccionadas.map((s) => ({ id: s.Id, nombre: s.Nombre }));
        (prer.plantilla ?? []).forEach((entry) => {
            const id = toNumber(entry?.["Id_plantilla"]);
            const nombre = `${entry?.["Plantilla"] ?? ""}`;
            const evaluable = id > 0 || normalizarTexto(nombre).length > 0;
            registrarPrerrequisito(motivos, "plantilla", entry, evaluable, evaluable && existeCoincidenciaClaveEntidad(suyas, id, nombre), "Plantilla de prerrequisito con formato no reconocido");
        });
    }

    // Las plantillas de los manuales (desde el 2026-10-29): lo que piden a la criatura base.
    ([["tamano_minimo", false], ["tamano_maximo", true]] as const).forEach(([clave, maximo]) => {
        if (!flags[clave])
            return;
        (prer[clave] ?? []).forEach((entry) => {
            const comparacion = compararTamano(toNumber(entry?.["Id_tamano"] ?? entry?.["id_tamano"]), ctx.tamanoId, maximo);
            registrarPrerrequisito(motivos, clave, entry, comparacion.evaluable, comparacion.cumple, comparacion.razonUnknown);
        });
    });

    if (flags.dg) {
        (prer.dg ?? []).forEach((entry) => {
            const cantidad = parseCantidad(entry);
            const evaluable = Number.isFinite(cantidad) && cantidad > 0;
            const cumple = evaluable && toNumber(ctx.dgTotal) >= cantidad;
            registrarPrerrequisito(motivos, "dg", entry, evaluable, cumple, "Dados de golpe mínimos con formato no reconocido");
        });
    }

    ([["subtipo", false], ["subtipo_prohibido", true]] as const).forEach(([clave, prohibido]) => {
        if (!flags[clave])
            return;
        (prer[clave] ?? []).forEach((entry) => {
            const comparacion = compararSubtipo(entry, ctx.subtipos ?? [], prohibido);
            registrarPrerrequisito(motivos, clave, entry, comparacion.evaluable, comparacion.cumple, comparacion.razonUnknown);
        });
    });

    // Una clase y su nivel, y manifestar poderes de un nivel (2026-11-13), con la regla de las dotes.
    if (flags.nivel_de_clase) {
        (prer.nivel_de_clase ?? []).forEach((entry) => {
            const { evaluable, cumple } = compararNivelDeClase(entry, ctx.clasesConNivel ?? []);
            registrarPrerrequisito(motivos, "nivel_de_clase", entry, evaluable, cumple, "Nivel de clase con formato no reconocido");
        });
    }

    if (flags.lanzar_poder_psionico_nivel) {
        (prer.lanzar_poder_psionico_nivel ?? []).forEach((entry) => {
            const nivel = toNumber(entry?.["Nivel"] ?? entry?.["nivel"]);
            const evaluable = nivel > 0;
            const cumple = evaluable && toNumber(ctx.nivelPoderPsionicoMaximo) >= nivel;
            registrarPrerrequisito(motivos, "lanzar_poder_psionico_nivel", entry, evaluable, cumple, "Nivel de poder psiónico con formato no reconocido");
        });
    }

    motivos.cerrarGrupos();
    const otrasReglasFallidas = fail.length;
    fail.push(...motivos.fail);
    unknown.push(...motivos.unknown);

    if (unknown.length > 0) {
        return {
            estado: "blocked_unknown",
            razones: Array.from(new Set(unknown)),
            advertencias: Array.from(new Set(fail)),
        };
    }

    if (fail.length > 0) {
        return {
            estado: "blocked_failed",
            razones: Array.from(new Set(fail)),
            advertencias: [],
            saltable: otrasReglasFallidas === 0,
        };
    }

    return {
        estado: "eligible",
        razones: [],
        advertencias: [],
    };
}

/**
 * La evaluación de una plantilla para elegirla, con su alineamiento: la creación (su paso de plantillas) y la adquisición
 * de una plantilla con el personaje ya creado (`AdquirirPlantillaComponent`).
 */
export interface PlantillaEvaluacionParaElegir extends PlantillaEvaluacionResultado {
    /**
     * Qué la bloquea si sus reglas la dejan (`evaluarElegibilidadPlantilla` da `eligible`): la comprobación de quien la
     * llama (`antesDelAlineamiento`: en la creación, la campaña) o el alineamiento que fija frente al de las ya elegidas.
     */
    bloqueo?: 'externo' | 'alineamiento';
}

/**
 * Si se puede elegir `plantilla`, en este orden: sus reglas (`evaluarElegibilidadPlantilla` con `ctx`); si las cumple, la
 * comprobación de quien la llama (`antesDelAlineamiento`, que da la razón del bloqueo o `null`: en la creación, la de la
 * campaña); y, al final, si el alineamiento que fija choca con el de `seleccionadas` (`resolverAlineamientoPlantillas` con
 * `alineamiento`). Un bloqueo de los dos últimos es `blocked_failed` con sus razones y su `bloqueo`; lo que falla en sus
 * reglas se devuelve tal cual (con su `saltable`).
 */
export function evaluarPlantillaParaElegir(
    plantilla: Plantilla,
    ctx: PlantillaEvaluacionContexto,
    alineamiento: string,
    seleccionadas: Plantilla[],
    antesDelAlineamiento?: () => string | null | undefined,
): PlantillaEvaluacionParaElegir {
    const evaluacion = evaluarElegibilidadPlantilla(plantilla, ctx);
    if (evaluacion.estado !== 'eligible')
        return evaluacion;
    const externo = antesDelAlineamiento?.();
    if (externo)
        return { estado: 'blocked_failed', razones: [externo], advertencias: [], bloqueo: 'externo' };
    const resuelto = resolverAlineamientoPlantillas(alineamiento, [...(seleccionadas ?? []), plantilla]);
    if (resuelto.conflicto)
        return { estado: 'blocked_failed', razones: resuelto.razones, advertencias: [], bloqueo: 'alineamiento' };
    return evaluacion;
}
