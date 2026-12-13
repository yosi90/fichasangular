import { Clase } from 'src/app/interfaces/clase';
import {
    FamiliarAptitudNivel,
    FamiliarBonosNivel,
    FamiliarMonstruoDetalle,
    FamiliarPlantillaProgresion,
    FamiliarProgresion,
    FamiliarTabla,
    MonstruoDetalle,
    MonstruoNivelClase,
} from 'src/app/interfaces/monstruo';
import { Personaje } from 'src/app/interfaces/personaje';
import { normalizarTexto, toInt, toPositiveInt } from 'src/app/services/utils/normalizacion';
import { idPlantillaDeNivel, razonesAlineamientoMascota } from 'src/app/services/utils/nivel-clase-monstruo';
import { porNombre } from 'src/app/services/utils/orden-texto';
import {
    AptitudesMascotaDelNivel,
    aptitudesMascotaDelNivel,
    catalogoDeMascotaDesdeMonstruos,
    DotesDelAmo,
    EstadoMascota,
    evaluarMascotasDelCatalogo,
    filaDelNivel,
    FilaMascotaResuelta,
    esFilaDeSusListas,
    filasDeSusListas,
    filasQueLeValen,
    ListasDeLaMascota,
    resolverEstadoMascota,
    RAZON_MASCOTA_HOMEBREW,
    resolverFilaMascota,
    TextosMascota,
} from 'src/app/services/utils/mascota-cupos';

/** El origen de las dotes que el amo gana con su familiar (Alerta), al que se suma la nota de su tabla. */
export const ORIGEN_DOTE_FAMILIAR = 'Familiar';

/** Si el origen de una dote es el de las que da el familiar (con su nota o sin ella): la creación y la corrección. */
export function esOrigenDelFamiliar(origen: string | null | undefined): boolean {
    const texto = normalizarTexto(`${origen ?? ''}`);
    const base = normalizarTexto(ORIGEN_DOTE_FAMILIAR);
    return texto === base || texto.startsWith(`${base} (`);
}

/*
 * El familiar, de los datos (contrato: `docs/publica/endpoints/catalogos.md`, «El familiar, de los datos»; la API lo
 * comprueba al guardar con las mismas reglas, `utils/familiar.py`). Sin ids ni nombres fijos; lo común con el compañero,
 * en `mascota-cupos.ts`:
 * - **el nivel del amo** suma lo que aporta cada clase cuya tabla da una aptitud con `Otorga_familiar`, según su `Mascota`
 *   (el filo aojador, −3 y la lista del hechicero: con 4 niveles, un familiar de nivel 1), desde el nivel en que la da;
 * - **la lista**: las filas de `Niveles_clase` de las clases de su `Mascota.Lista`, con su pseudoplantilla, la dote que la
 *   abre (Dragón familiar, Familiar mejorado…), el nivel mínimo del amo y, si la fila lo pide, su ataque base (el perro
 *   intermitente del familiar mejorado, +5: *El combatiente completo*, pág. 99);
 * - **la tabla** de su pseudoplantilla (`GET /familiares/progresion`; sin la suya, la de por defecto, la del Manual del
 *   jugador): la armadura natural, la Inteligencia y la resistencia a conjuros de su nivel, y lo que da cada nivel, al amo
 *   o al familiar, sin lo que excluye su plantilla (el mejorado no se comunica con los animales de su mismo tipo).
 */

/**
 * Id de la pseudoplantilla de un familiar (`Niveles_clase[].Plantilla.Id` de los monstruos, `Pseudoplantillas_familiares`
 * en la base). Sale de los datos: cualquier pseudoplantilla que dé el contrato vale, no solo las cinco del Manual del jugador.
 */
export type FamiliarPlantillaId = number;

/** Una pseudoplantilla de familiar tal como la da el contrato (la `Plantilla` de cada fila de `Niveles_clase`). */
export type FamiliarPlantillaOpcion = MonstruoNivelClase['Plantilla'];

/** Las clases que le dan el familiar, su cupo, el nivel del amo y las listas de las que elige. */
export type EstadoCuposFamiliar = EstadoMascota;

export interface FiltroFamiliaresElegiblesInput {
    familiares: FamiliarMonstruoDetalle[];
    estado: EstadoCuposFamiliar;
    alineamientoPersonaje: string;
    plantillaSeleccionada: FamiliarPlantillaId | null;
    incluirHomebrew: boolean;
    /** Las dotes del personaje (las que abren una fila de la lista: Dragón familiar, Familiar mejorado…). */
    dotesPersonaje: ReadonlySet<number>;
}

export interface FamiliarElegibilidadEvaluadaItem {
    familiar: FamiliarMonstruoDetalle;
    elegible: boolean;
    razones: string[];
    nivelMinimoRequerido: number | null;
}

/** La tabla que sigue un familiar con su pseudoplantilla, y la fila de esa tabla al nivel de su amo. */
export interface TablaDelFamiliar {
    /** Su pseudoplantilla en `GET /familiares/progresion` (`null` si no está). */
    plantilla: FamiliarPlantillaProgresion | null;
    tabla: FamiliarTabla | null;
    nivel: number;
    bonos: FamiliarBonosNivel;
}

/** Cómo se llama el familiar y su lista en las frases (también las del reciclaje, `reciclaje-mascota.ts`). */
export const TEXTOS_FAMILIAR: TextosMascota = { mascota: 'familiar', listaDe: 'familiares', listaPorDefecto: 'su clase' };

const SIN_BONOS: FamiliarBonosNivel = { Nivel: 0, Armadura_natural: 0, Inteligencia: null, Rc_sobre_nivel: null };

/**
 * Las fuentes del familiar, su cupo (uno por personaje), el nivel del amo y las listas de las que elige. Sin nivel del amo
 * (un filo aojador 3), ninguna clase le da un familiar.
 */
export function resolverEstadoCuposFamiliar(personaje: Personaje, catalogoClases: Clase[], delAmo: DotesDelAmo | null = null): EstadoCuposFamiliar {
    return resolverEstadoMascota(personaje, catalogoClases, 'Otorga_familiar', personaje?.Familiares, 1, delAmo);
}

/**
 * Las pseudoplantillas que el catálogo da en las listas de familiar del personaje (`de`, con las filas que abren sus
 * aptitudes: «Familiar elemental» solo con la del hechicero raptorán; todas, si no tiene ninguna lista), una vez cada una
 * y por nombre: son las opciones del filtro de plantilla del selector.
 */
export function plantillasFamiliarDisponibles(
    familiares: FamiliarMonstruoDetalle[],
    de: ListasDeLaMascota | null = null,
): FamiliarPlantillaOpcion[] {
    const conListas = (de?.listasIds ?? []).some((id) => toInt(id) > 0);
    const plantillas = new Map<number, FamiliarPlantillaOpcion>();
    (Array.isArray(familiares) ? familiares : []).forEach((familiar) => {
        (familiar?.Niveles_clase ?? []).forEach((nivel) => {
            const id = idPlantillaDeNivel(nivel);
            if (id < 1 || (conListas && !esFilaDeSusListas(nivel, de)))
                return;
            // El primer nombre que no esté vacío, como en el catálogo de familiares.
            if (!plantillas.get(id)?.Nombre)
                plantillas.set(id, { Id: id, Nombre: `${nivel?.Plantilla?.Nombre ?? ''}`.trim() });
        });
    });
    return Array.from(plantillas.values()).sort(porNombre);
}

/**
 * Los familiares que se pueden elegir en la creación: uno por monstruo marcado como familiar y pseudoplantilla de sus filas
 * de `Niveles_clase`, con esas filas: las de familiar (su `Mascota`); las de un compañero (el animal celestial de Compañero
 * elevado) no hacen un familiar.
 */
export function construirCatalogoFamiliaresDesdeMonstruos(monstruos: MonstruoDetalle[]): FamiliarMonstruoDetalle[] {
    return catalogoDeMascotaDesdeMonstruos(monstruos, 'familiar', (monstruo) => !!monstruo?.Familiar,
        (entrada, id): FamiliarMonstruoDetalle => ({ ...entrada, Id_familiar: id }));
}

/** La clave de un familiar del catálogo de la creación: su monstruo y su pseudoplantilla. */
export function claveFamiliar(familiar: FamiliarMonstruoDetalle | null | undefined): string {
    return `${toInt(familiar?.Id_familiar)}:${Math.max(0, toInt(familiar?.Plantilla?.Id))}`;
}

/**
 * La fila de la lista con la que el personaje tiene a ese familiar (de sus listas, con su pseudoplantilla, con la dote que
 * la abre, al nivel de su amo y, si la fila lo pide, con su ataque base) y el nivel de su tabla (el del amo: en el familiar, el ajuste es 0). Si no puede tenerlo,
 * `fila` es `null`, y `razones` y `motivo` dicen por qué (`sinPrerrequisitos`: `resolverFilaMascota`).
 */
export function resolverFilaFamiliar(
    familiar: FamiliarMonstruoDetalle,
    estado: EstadoCuposFamiliar,
    dotesPersonaje: ReadonlySet<number>,
    sinPrerrequisitos?: ReadonlySet<number>,
): FilaMascotaResuelta {
    return resolverFilaMascota(familiar, estado, dotesPersonaje, TEXTOS_FAMILIAR, sinPrerrequisitos);
}

export function filtrarFamiliaresElegibles(input: FiltroFamiliaresElegiblesInput): FamiliarMonstruoDetalle[] {
    return evaluarFamiliaresElegibilidad(input)
        .filter((item) => item.elegible)
        .map((item) => item.familiar);
}

/**
 * Las filas de sus listas con las que se juzga el alineamiento: las que le valen (con su dote, a su nivel y con su ataque
 * base) o, si no hay, las más cercanas. Cada fila es una forma de tenerlo, con su preferencia de alineamiento (en el convocador divino, la de
 * su senda).
 */
function filasParaElAlineamiento(familiar: FamiliarMonstruoDetalle, estado: EstadoCuposFamiliar, dotes: ReadonlySet<number>): MonstruoNivelClase[] {
    const deSusListas = filasDeSusListas(familiar, estado);
    const { conDote, aSuNivel, conSuAtaque } = filasQueLeValen(deSusListas, estado, dotes);
    return [conSuAtaque, aSuNivel, conDote, deSusListas, familiar?.Niveles_clase ?? []].find((filas) => filas.length > 0) ?? [];
}

/** Si un familiar vale con lo que tiene el personaje y, si no, por qué (su lista, su dote, el nivel de su amo, su alineamiento). */
export function evaluarFamiliaresElegibilidad(input: FiltroFamiliaresElegiblesInput): FamiliarElegibilidadEvaluadaItem[] {
    const plantillaSeleccionada: FamiliarPlantillaId | null = toPositiveInt(input?.plantillaSeleccionada);
    const dotes = input?.dotesPersonaje ?? new Set<number>();
    return evaluarMascotasDelCatalogo(input?.familiares, {
        id: (familiar) => toInt(familiar?.Id_familiar),
        clave: claveFamiliar,
        nombre: (familiar) => familiar?.Nombre,
        evaluar: (familiar): FamiliarElegibilidadEvaluadaItem | null => {
            if (plantillaSeleccionada !== null && toInt(familiar?.Plantilla?.Id) !== plantillaSeleccionada)
                return null;
            const resuelta = resolverFilaFamiliar(familiar, input.estado, dotes);
            const razones = [...resuelta.razones];
            if (!input?.incluirHomebrew && familiar?.Oficial === false)
                razones.push(RAZON_MASCOTA_HOMEBREW);
            razones.push(...razonesAlineamientoMascota(
                familiar?.Alineamientos_requeridos?.Familiar ?? [],
                filasParaElAlineamiento(familiar, input.estado, dotes),
                input?.alineamientoPersonaje ?? '',
                'familiar'
            ));
            return { familiar, elegible: razones.length < 1, razones: Array.from(new Set(razones)), nivelMinimoRequerido: resuelta.nivelMinimo };
        },
    });
}

/** Lo que enseña el selector del familiar (`selector-familiar-modal`), del catálogo y del personaje. */
export interface EntradasSelectorFamiliar {
    /** Las pseudoplantillas del filtro (`plantillasFamiliarDisponibles` de sus listas). */
    plantillas: FamiliarPlantillaOpcion[];
    elegibles: FamiliarMonstruoDetalle[];
    bloqueados: Array<{ familiar: FamiliarMonstruoDetalle; razones: string[]; nivelMinimoRequerido: number | null; }>;
    /** El nivel del amo que pide cada uno, por `claveFamiliar`. */
    nivelesRequeridos: Record<string, number>;
}

/**
 * Las entradas del selector del familiar: las pseudoplantillas del filtro, los que puede elegir y los que no (con su
 * motivo) y el nivel que pide cada uno. Lo usan la creación y el reciclaje de la subida (`reciclaje-mascota.ts`).
 */
export function entradasDelSelectorFamiliar(input: FiltroFamiliaresElegiblesInput): EntradasSelectorFamiliar {
    const evaluaciones = evaluarFamiliaresElegibilidad(input);
    const nivelesRequeridos: Record<string, number> = {};
    evaluaciones.forEach((item) => {
        const nivel = Number(item?.nivelMinimoRequerido ?? 0);
        if (Number.isFinite(nivel) && nivel > 0)
            nivelesRequeridos[claveFamiliar(item.familiar)] = Math.trunc(nivel);
    });
    return {
        plantillas: plantillasFamiliarDisponibles(input?.familiares ?? [], input?.estado ?? null),
        nivelesRequeridos,
        elegibles: evaluaciones.filter((item) => item.elegible).map((item) => item.familiar),
        bloqueados: evaluaciones.filter((item) => !item.elegible).map((item) => ({
            familiar: item.familiar, razones: [...(item.razones ?? [])], nivelMinimoRequerido: item.nivelMinimoRequerido ?? null,
        })),
    };
}

/**
 * El familiar de una ficha guardada con los valores de su criatura (`monstruo`, su `Monstruo_origen`): la ficha trae sus
 * totales (la armadura natural, la Inteligencia, el ataque, las salvaciones y los rangos con lo de su amo) y lo de su nivel
 * se le suma al guardar, como en la creación: así bajan con el amo al perder un nivel, y el inactivo vale lo de su criatura.
 * También las filas de la lista y las dotes de su criatura (las suyas, las de la creación, se quedan). Lo usa la carga de
 * las sesiones antes de hidratar el motor.
 */
export function familiarConSuCriatura(familiar: FamiliarMonstruoDetalle, monstruo: MonstruoDetalle): FamiliarMonstruoDetalle {
    const caracteristicas = { ...(familiar?.Caracteristicas ?? {}) } as Record<string, number | null>;
    const delMonstruo = (monstruo?.Caracteristicas ?? {}) as Record<string, number | null>;
    ['Inteligencia', 'Inteligencia_modificador', 'Constitucion', 'Constitucion_modificador'].forEach((clave) => {
        caracteristicas[clave] = delMonstruo[clave] ?? null;
    });
    return {
        ...familiar,
        Monstruo_origen: { Id: toInt(monstruo?.Id), Nombre: `${monstruo?.Nombre ?? familiar?.Monstruo_origen?.Nombre ?? ''}`.trim() },
        Dados_golpe: monstruo?.Dados_golpe ?? familiar?.Dados_golpe,
        Defensa: { ...(familiar?.Defensa ?? monstruo?.Defensa), Armadura_natural: toInt(monstruo?.Defensa?.Armadura_natural) },
        Ataque: { ...(familiar?.Ataque ?? monstruo?.Ataque), Ataque_base: toInt(monstruo?.Ataque?.Ataque_base) },
        Salvaciones: monstruo?.Salvaciones ?? familiar?.Salvaciones,
        Habilidades: monstruo?.Habilidades ? [...monstruo.Habilidades] : familiar?.Habilidades,
        Caracteristicas: caracteristicas as FamiliarMonstruoDetalle['Caracteristicas'],
        Niveles_clase: [...(monstruo?.Niveles_clase ?? [])],
        Dotes: [
            ...(familiar?.Dotes ?? []).filter((item) => item?.Contexto?.Entidad === 'personaje'),
            ...(monstruo?.Dotes ?? []),
        ],
    };
}

/**
 * La tabla que sigue un familiar con esa pseudoplantilla (la suya o, sin ella, la de por defecto: la del Manual del
 * jugador) y su fila al nivel de su amo (sin ninguna, nada: armadura natural 0, la Inteligencia de su monstruo y sin RC).
 */
export function tablaDelFamiliar(progresion: FamiliarProgresion | null | undefined, idPlantilla: number, nivel: number): TablaDelFamiliar {
    const tablas = progresion?.Tablas ?? [];
    const plantilla = (progresion?.Plantillas ?? []).find((item) => item.Id === toInt(idPlantilla)) ?? null;
    const tabla = tablas.find((item) => plantilla?.Tabla && item.Id === plantilla.Tabla.Id)
        ?? tablas.find((item) => item.Por_defecto)
        ?? null;
    const nivelAmo = Math.max(0, toInt(nivel));
    return { plantilla, tabla, nivel: nivelAmo, bonos: filaDelNivel(tabla?.Bonos, nivelAmo) ?? SIN_BONOS };
}

/**
 * Lo que da su tabla a ese nivel del amo (Manual del jugador, págs. 44-45), como lo comprueba la API: lo del amo (al
 * personaje: las aptitudes; Alerta, como dote con su nota) y lo del familiar, sin lo que excluye su plantilla
 * (`Sin_aptitudes`) ni lo que excluye una aptitud del amo (`sinAptitudes`, `EstadoMascota.sinAptitudes`). Una dote del
 * familiar, si su monstruo no la tiene ya.
 */
export function aptitudesFamiliarDelNivel(
    tabla: TablaDelFamiliar,
    monstruoTieneDote: (idDote: number) => boolean,
    sinAptitudes: readonly number[] = [],
): AptitudesMascotaDelNivel<FamiliarAptitudNivel> {
    return aptitudesMascotaDelNivel(tabla.tabla?.Aptitudes, tabla.nivel, {
        cumpleDote: () => true,
        monstruoTieneDote,
        sinAptitudes: new Set([...(tabla.plantilla?.Sin_aptitudes ?? []), ...sinAptitudes]),
    });
}
