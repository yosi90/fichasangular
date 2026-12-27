import { AptitudEspecialOtorgante } from 'src/app/interfaces/aptitud-especial';
import type { Clase } from 'src/app/interfaces/clase';
import { PrerrequisitoItem } from 'src/app/interfaces/prerrequisito';
import { unirLista } from 'src/app/components/detalles/ficha/ficha';
import { cumpleActitud } from 'src/app/services/utils/alineamiento-contrato';
import { leerComodin } from 'src/app/services/utils/comodin';
import { extraHabilidadElegido } from 'src/app/services/utils/habilidad-extra-visible';
import { sonDeLaMismaFamilia } from 'src/app/services/utils/habilidad-familia';
import { esLaHabilidadDeLaRegla } from 'src/app/services/utils/habilidades-bonos';
import { ClaveEntidadPrerrequisito, existeCoincidenciaClaveEntidad } from 'src/app/services/utils/identidad-prerrequisitos';
import { mismoExtra, normalizarTexto, primerIdPositivo, primerTexto, toArray, toBoolean, toInt, toNumber, toNumberOrNull } from 'src/app/services/utils/normalizacion';
import { alternativasDePrerrequisito, frasePrerrequisito, grupoOpcionalPrerrequisito, avisoQueConfirmaElMaster, avisoSinComprobar, razonNoCumple } from 'src/app/services/utils/prerrequisito-frase';

// Lo común de evaluar los prerrequisitos contra el personaje (`dote-elegibilidad`, `clase-elegibilidad`,
// `plantilla-elegibilidad` y `aptitudes-clase`).

/**
 * La deidad del personaje para los prerrequisitos de clases y dotes: su id y su nombre (cualquiera de los dos basta) y el
 * id de su arma predilecta (`Arma` de la deidad; `null` o 0, no tiene), para la dote con el arma de su deidad.
 */
export interface DeidadDelPersonaje {
    id: number | null;
    nombre: string;
    idArma?: number | null;
}

/**
 * La deidad tutelar (`deidad`: la Hoja brillante de Heironeous, *El divino completo*, pág. 46; Bendecido por Tem-Et-Nu,
 * *Tormenta de arena*, pág. 49): por su id o, sin él, por su nombre. Sin deidad no la cumple.
 */
export function compararDeidad(pedido: Record<string, any>, deidad: DeidadDelPersonaje | null | undefined): Omit<EvaluacionPrerrequisito, 'frase'> {
    const grupoOpcional = grupoOpcionalPrerrequisito(pedido);
    const id = toInt(pedido?.['Id_deidad'] ?? pedido?.['id_deidad'] ?? pedido?.['Id']);
    const nombre = `${pedido?.['Deidad'] ?? pedido?.['deidad'] ?? pedido?.['Nombre'] ?? ''}`;
    const razonUnknown = 'Prerrequisito de deidad con formato no reconocido';
    if (id <= 0 && normalizarTexto(nombre).length < 1)
        return { grupoOpcional, evaluable: false, cumple: false, razonUnknown };
    const cumple = !!deidad && (id > 0 && toInt(deidad.id) > 0
        ? toInt(deidad.id) === id
        : normalizarTexto(deidad.nombre).length > 0 && normalizarTexto(deidad.nombre) === normalizarTexto(nombre));
    return { grupoOpcional, evaluable: true, cumple, razonUnknown };
}

/**
 * Tener una deidad tutelar, cualquiera (`deidad_patrona` de las clases y las dotes: el emisario divino, tanda 8a de las
 * reglas épicas; Creyente auténtico, API 1.85.0).
 */
export function evaluarDeidadPatrona(pedido: Record<string, any>, deidad: DeidadDelPersonaje | null | undefined): Omit<EvaluacionPrerrequisito, 'frase'> {
    return { grupoOpcional: grupoOpcionalPrerrequisito(pedido), evaluable: true, cumple: !!deidad, razonUnknown: '' };
}

/** La escuela en la que está especializado el personaje (el mago especialista), con su nivel de lanzador arcano. */
export interface EscuelaEspecialistaDelPersonaje {
    id: number | null;
    nombre: string;
    nivelArcano?: number;
}

/**
 * Ser mago especialista en una escuela con ese nivel de lanzador arcano (`escuela_nivel` de las dotes y `nivel_escuela` de
 * las clases): la escuela, por su id o, sin él, por su nombre. La 0, «Cualquiera», es estar especializado en la que sea
 * (Indulto de conjuro; API 1.85.0); con `Escuela_comodin: 'elegir'`, en la que se elige para la dote (`idEscuelaElegida`;
 * Foco de escuela de magia metamágica), y mientras no se elija vale la que sea. Quien no se ha especializado no lo cumple.
 */
export function compararEscuelaEspecialista(
    pedido: Record<string, any>,
    escuela: EscuelaEspecialistaDelPersonaje | null | undefined,
    nivelArcano: number,
    idEscuelaElegida = 0
): Omit<EvaluacionPrerrequisito, 'frase'> {
    const id = primerIdPositivo(pedido, ['Id_escuela', 'id_escuela', 'IdEscuela', 'idEscuela', 'Id', 'id', 'i'])
        || (leerComodin(pedido?.['Escuela_comodin']) === 'elegir' ? Math.max(0, toInt(idEscuelaElegida)) : 0);
    const nombre = normalizarTexto(primerTexto(pedido, ['Escuela', 'escuela', 'Nombre', 'nombre']));
    const cualquiera = id < 1 && toNumberOrNull(pedido?.['Id_escuela'] ?? pedido?.['id_escuela']) === 0;
    const nivel = toNumberOrNull(['Nivel', 'nivel', 'Cantidad', 'cantidad', 'Valor', 'valor', 'c', 'n']
        .map((clave) => pedido?.[clave]).find((valor) => valor !== undefined && valor !== null));
    const suId = toNumber(escuela?.id);
    const suNombre = normalizarTexto(escuela?.nombre ?? '');
    const mismoNombre = nombre.length > 0 && suNombre === nombre;
    const esLaSuya = cualquiera ? suId > 0 || suNombre.length > 0 : id > 0 && suId > 0 ? suId === id : mismoNombre;
    const evaluable = nivel !== null && (cualquiera || id > 0 || nombre.length > 0);
    return {
        grupoOpcional: grupoOpcionalPrerrequisito(pedido),
        evaluable,
        cumple: evaluable && esLaSuya && toNumber(escuela?.nivelArcano ?? nivelArcano) >= nivel,
        razonUnknown: 'Prerrequisito de escuela de especialista con formato no reconocido',
    };
}

/** Lo que dice la evaluación de un prerrequisito contra el personaje. */
export interface EvaluacionPrerrequisito {
    /** 0 es obligatorio; el mismo número mayor que 0, alternativas (basta con una). */
    grupoOpcional: number;
    evaluable: boolean;
    cumple: boolean;
    /** Por qué no se ha podido evaluar (un formato que no se reconoce). */
    razonUnknown: string;
    /** La frase del prerrequisito (`frasePrerrequisito`), para el motivo «No cumple: …». */
    frase: string;
    /** El tipo del prerrequisito (`alineamiento_requerido`…), para saber qué bloquea sin leer el texto del motivo. */
    clave?: string;
    /**
     * Si la web no puede comprobarlo y lo deja elegir (decisión del propietario del 2026-10-25): cuenta como cumplido y
     * este aviso acompaña a la entidad. No es saltarse una restricción, así que no la vuelve homebrew.
     */
    aviso?: string;
}

interface EstadoGrupo {
    cumple: boolean;
    falla: boolean;
    unknown: boolean;
    frases: string[];
    avisos: string[];
    claves: string[];
}

/**
 * Los motivos por los que una entidad (dote, clase, plantilla) no se puede elegir: cada obligatorio que no se cumple da
 * «No cumple: {Frase}», y cada grupo de alternativas sin ninguna que se cumpla, «No cumple: A o B». En `avisos`, lo que
 * la web no puede comprobar y deja elegir (un grupo solo avisa si ninguna otra alternativa se cumple de verdad).
 */
export class MotivosPrerrequisitos {
    readonly fail: string[] = [];
    /** Las frases de lo que no cumple, sin «No cumple:» (una por motivo de `fail`; de un grupo, «A o B»). */
    readonly frasesFail: string[] = [];
    readonly unknown: string[] = [];
    readonly avisos: string[] = [];
    private readonly grupos = new Map<number, EstadoGrupo>();
    /** Los tipos de prerrequisito de cada motivo de `fail` y `unknown` añadido aquí (los añadidos a mano no tienen). */
    private readonly clavesDeMotivos: string[][] = [];

    registrar(evaluacion: EvaluacionPrerrequisito): void {
        const claves = evaluacion.clave ? [evaluacion.clave] : [];
        if (evaluacion.grupoOpcional <= 0) {
            if (evaluacion.aviso)
                this.avisos.push(evaluacion.aviso);
            else if (!evaluacion.evaluable)
                this.anotar(this.unknown, evaluacion.razonUnknown, claves);
            else if (!evaluacion.cumple)
                this.anotarFallo([evaluacion.frase], claves);
            return;
        }

        const estado = this.grupos.get(evaluacion.grupoOpcional) ?? { cumple: false, falla: false, unknown: false, frases: [], avisos: [], claves: [] };
        estado.frases.push(evaluacion.frase);
        estado.claves.push(...claves);
        if (evaluacion.aviso)
            estado.avisos.push(evaluacion.aviso);
        else if (!evaluacion.evaluable)
            estado.unknown = true;
        else if (evaluacion.cumple)
            estado.cumple = true;
        else
            estado.falla = true;
        this.grupos.set(evaluacion.grupoOpcional, estado);
    }

    /**
     * Unos conjuntos de prerrequisitos de los que hay que cumplir entero uno (las variantes de una clase): si ninguno se
     * cumple, el motivo dice lo que falta de cada uno, «A y B o C».
     */
    registrarConjuntos(conjuntos: ReadonlyArray<readonly EvaluacionPrerrequisito[]>): void {
        if (conjuntos.length < 1)
            return;
        const estados = conjuntos.map((conjunto) => ({
            fallan: conjunto.filter((e) => e.evaluable && !e.cumple && !e.aviso),
            sinSaber: conjunto.filter((e) => !e.evaluable && !e.aviso),
            avisos: conjunto.flatMap((e) => e.aviso ? [e.aviso] : []),
        }));
        const claves = conjuntos.flatMap((conjunto) => conjunto.flatMap((e) => e.clave ? [e.clave] : []));
        const posibles = estados.filter((estado) => estado.fallan.length < 1);
        const cumplida = posibles.filter((estado) => estado.sinSaber.length < 1).sort((a, b) => a.avisos.length - b.avisos.length)[0];
        if (cumplida)
            this.avisos.push(...cumplida.avisos);
        else if (posibles.length > 0)
            this.anotar(this.unknown, posibles[0].sinSaber[0].razonUnknown, claves);
        else
            this.anotarFallo(estados.map((estado) => unirLista(estado.fallan.map((e) => e.frase), 'y')), claves);
    }

    /** Cierra los grupos de alternativas: al acabar de registrar todos los prerrequisitos. */
    cerrarGrupos(): void {
        this.grupos.forEach((estado, grupo) => {
            if (estado.cumple)
                return;
            if (estado.avisos.length > 0)
                this.avisos.push(...estado.avisos);
            else if (estado.unknown)
                this.anotar(this.unknown, `No se pudo validar por completo el grupo opcional ${grupo}`, estado.claves);
            else if (estado.falla)
                this.anotarFallo(estado.frases, estado.claves);
        });
    }

    /**
     * Si todo lo que bloquea son prerrequisitos de estos tipos (por ejemplo, solo el alineamiento): se decide por el tipo,
     * no por el texto del motivo. Un motivo añadido a mano, sin tipo, cuenta como de otro tipo.
     */
    soloPorTipos(tipos: readonly string[]): boolean {
        const total = this.fail.length + this.unknown.length;
        return total > 0
            && this.clavesDeMotivos.length === total
            && this.clavesDeMotivos.every((claves) => claves.length > 0 && claves.every((clave) => tipos.includes(clave)));
    }

    private anotarFallo(frases: string[], claves: string[]): void {
        this.anotar(this.fail, razonNoCumple(frases), claves);
        this.frasesFail.push(alternativasDePrerrequisito(frases));
    }

    private anotar(destino: string[], motivo: string, claves: string[]): void {
        destino.push(motivo);
        this.clavesDeMotivos.push(claves);
    }
}

/**
 * Lo que tiene el personaje y puede otorgar una aptitud especial: sus raciales, sus especiales de clase (`claseas`), sus
 * plantillas y sus dotes (los contextos de `dote-elegibilidad` y `clase-elegibilidad`).
 */
export interface OtorgantesAptitudPersonaje {
    raciales?: ClaveEntidadPrerrequisito[];
    claseas?: ClaveEntidadPrerrequisito[];
    plantillas?: ClaveEntidadPrerrequisito[];
    dotes?: ClaveEntidadPrerrequisito[];
}

/**
 * El prerrequisito `aptitud_especial` (dotes y clases) contra el personaje: lo cumple si tiene **alguno** de sus
 * `Raciales`, `Especiales`, `Plantillas` o `Dotes` (por su `Id` o, sin él, por su nombre). Con las cuatro listas vacías la base no
 * sabe qué la otorga y la web no puede comprobarla: se deja elegir con el aviso «La web no puede comprobar este requisito:
 * {Frase}» (decisión del propietario del 2026-10-25). Contrato: «El prerrequisito "aptitud especial"» en
 * `docs/publica/FRASES_PRERREQUISITOS_FRONT.md`.
 */
export function evaluarAptitudEspecial(
    pedido: PrerrequisitoItem,
    personaje: OtorgantesAptitudPersonaje,
): Omit<EvaluacionPrerrequisito, 'frase'> {
    const otorgantes: Array<[AptitudEspecialOtorgante[], ClaveEntidadPrerrequisito[]]> = [
        [toArray(pedido?.['Raciales']), personaje.raciales ?? []],
        [toArray(pedido?.['Especiales']), personaje.claseas ?? []],
        [toArray(pedido?.['Plantillas']), personaje.plantillas ?? []],
        [toArray(pedido?.['Dotes']), personaje.dotes ?? []],
    ];
    const grupoOpcional = grupoOpcionalPrerrequisito(pedido);
    if (otorgantes.every(([lista]) => lista.length < 1)) {
        const aviso = avisoSinComprobar(frasePrerrequisito('aptitud_especial', pedido));
        return { grupoOpcional, evaluable: true, cumple: true, razonUnknown: '', aviso };
    }
    return {
        grupoOpcional,
        evaluable: true,
        cumple: otorgantes.some(([lista, actuales]) => lista.some((otorgante) =>
            existeCoincidenciaClaveEntidad(actuales, otorgante?.Id, otorgante?.Nombre))),
        razonUnknown: '',
    };
}

/**
 * El prerrequisito `clase_especial` (dotes y clases) contra sus aptitudes (`claseas`, con las que cumplen como otras): lo
 * cumple si tiene la aptitud (por su `Id_especial` o, sin él, por su nombre) con el extra pedido (`cumpleExtraPedido`).
 * `porGrado`, lo que dice el grado sumado entre clases («Ataque furtivo +3d6», `cumpleGradoPedido` de `totales-ficha.ts`,
 * que lo calcula quien llama), manda si no es `null`. Una sola pieza para las dotes y las clases (revisor de duplicados).
 */
export function evaluarClaseEspecial(
    entry: Record<string, any>,
    claseas: readonly AptitudParaPrerrequisitos[],
    porGrado: boolean | null,
): Omit<EvaluacionPrerrequisito, 'frase'> {
    const grupoOpcional = grupoOpcionalPrerrequisito(entry);
    const idEspecial = primerIdPositivo(entry, ['Id_especial', 'id_especial', 'IdClaseEspecial', 'idClaseEspecial', 'Id', 'id', 'i']);
    const nombreNorm = normalizarTexto(primerTexto(entry, ['Clase_especial', 'clase_especial', 'Especial', 'especial', 'Nombre', 'nombre']));
    const evaluable = idEspecial > 0 || nombreNorm.length > 0;
    const cumple = porGrado ?? claseas.some((especial) => {
        const coincide = (idEspecial > 0 && toNumber(especial.id) === idEspecial)
            || (nombreNorm.length > 0 && normalizarTexto(especial.nombre) === nombreNorm);
        return coincide && cumpleExtraPedido(entry, especial);
    });
    return { grupoOpcional, evaluable, cumple: evaluable ? cumple : false, razonUnknown: 'Prerrequisito clase_especial con formato no reconocido' };
}

/**
 * Si lo que tiene el personaje (una dote, un especial) vale por su extra como el prerrequisito que lo pide (`dote` de las
 * dotes, `dote_elegida` de las clases, `clase_especial`). `Extra_comodin` manda: `'elegir'`, el mismo extra que se elige
 * para la dote que lo pide (`seleccion`); `'cualquiera'`, con cualquier extra. Sin marca, -1 es sin extra, > 0 ese
 * extra, y el 0 o la falta de `Id_extra`, cualquiera (lo pedido no admite extras). Con `Extras_validos` (el filtro del
 * extra: «cualquier arma cortante de cuerpo a cuerpo»; API 1.95.0), además, uno de ellos; un arma natural (que lleva el id
 * de su catálogo, no el de las armas), solo si el filtro es el de las naturales.
 */
export function cumpleExtraPedido(
    pedido: PrerrequisitoItem,
    actual: { idExtra: number | null; extra: string; armaNatural?: boolean; },
    seleccion: { idExtra: number; extra: string; } = { idExtra: 0, extra: '' },
): boolean {
    const validos = pedido?.['Extras_validos'];
    if (Array.isArray(validos) && !(actual.armaNatural === true
        ? pedido?.['Filtro_extra']?.Arma_natural === true
        : validos.some((id) => toInt(id) === toInt(actual.idExtra))))
        return false;
    const comodin = leerComodin(pedido?.['Extra_comodin']);
    if (comodin === 'cualquiera')
        return true;
    if (comodin === 'elegir') {
        if (seleccion.idExtra > 0)
            return toNumber(actual.idExtra) === seleccion.idExtra;
        const extraSeleccionado = normalizarTexto(seleccion.extra);
        return extraSeleccionado.length < 1 || normalizarTexto(actual.extra) === extraSeleccionado;
    }

    const idExtra = toInt(pedido?.['Id_extra'], 0);
    if (idExtra > 0)
        return toNumber(actual.idExtra) === idExtra;
    if (idExtra < 0)
        return toNumber(actual.idExtra) <= 0;
    return true;
}

/** Lo que dice la comparación de un prerrequisito, sin su grupo ni su frase (cada evaluador lee el `Opcional` a su manera). */
export type ComparacionPrerrequisito = Pick<EvaluacionPrerrequisito, 'evaluable' | 'cumple' | 'razonUnknown'>;

/**
 * `actitud_requerido` y `actitud_prohibido` (dotes, clases, plantillas y aptitudes de clase): si el
 * alineamiento básico del personaje (1-9) cumple la actitud pedida (`cumpleActitud`). Sin alineamiento no se puede
 * comprobar, y lo dice («Elige antes un alineamiento»).
 */
export function compararActitud(pedido: Record<string, any>, idAlineamientoBasico: number, prohibido: boolean): ComparacionPrerrequisito {
    const idActitud = ['Id_actitud', 'id_actitud', 'i', 'Id', 'id']
        .map((clave) => toNumber(pedido?.[clave]))
        .find((valor) => valor > 0) ?? 0;
    const idBasico = toInt(idAlineamientoBasico, 0);
    if (idActitud <= 0)
        return { evaluable: false, cumple: false, razonUnknown: 'Prerrequisito de actitud con formato no reconocido' };
    if (idBasico <= 0)
        return { evaluable: false, cumple: false, razonUnknown: 'Elige antes un alineamiento' };
    const coincide = cumpleActitud(idActitud, idBasico);
    return { evaluable: true, cumple: prohibido ? !coincide : coincide, razonUnknown: '' };
}

/**
 * `alineamiento_requerido` y `alineamiento_prohibido` (dotes, clases y niveles de sustitución): el alineamiento básico del
 * personaje (1-9) contra el pedido, el básico y no la combinación de `alineamientos` (el legal bueno «siempre» es la 3).
 * Sin alguno de los dos no se puede comprobar.
 */
export function compararAlineamientoBasico(requeridoId: number, actualId: number, prohibido: boolean): ComparacionPrerrequisito {
    const requerido = toInt(requeridoId, 0);
    const actual = toInt(actualId, 0);
    const evaluable = requerido > 0 && actual > 0;
    const coincide = evaluable && actual === requerido;
    return { evaluable, cumple: prohibido ? !coincide : coincide, razonUnknown: 'Prerrequisito de alineamiento con formato no reconocido' };
}

/**
 * `genero` (clases y niveles de sustitución): el nombre del género del personaje contra el pedido (`Genero_nombre`, de la
 * tabla `genero`), sin mirar mayúsculas ni tildes. Sin alguno de los dos no se puede comprobar.
 */
export function compararGenero(requerido: string | null | undefined, actual: string | null | undefined): ComparacionPrerrequisito {
    const pedido = normalizarTexto(`${requerido ?? ''}`);
    const suyo = normalizarTexto(`${actual ?? ''}`);
    const evaluable = pedido.length > 0 && suyo.length > 0;
    return { evaluable, cumple: evaluable && suyo === pedido, razonUnknown: 'Prerrequisito de genero con formato no reconocido' };
}

/** Las salvaciones base del personaje: las de sus clases, sin la característica ni otros modificadores. */
export interface SalvacionesBase {
    fortaleza: number;
    reflejos: number;
    voluntad: number;
}

/** Una clase de la que es ex en la ficha guardada (`desgloseClases[].Ex`), con su nivel en ella (`ex_clase`; tanda 8d). */
export interface ExClaseDelPersonaje {
    id: number;
    nivel: number;
}

/**
 * `ex_clase` (clases; tanda 8d): si es ex de la clase pedida (`Id_clase`) y, si pide que le diera conjuros de un nivel
 * (`Nivel_conjuro`), si tiene en ella el nivel con el que su tabla se los daba (`Nivel_minimo`; `null`, nunca). Como la
 * API (`clase_requisitos_criatura`).
 */
export function compararExClase(pedido: Record<string, any>, exClases: readonly ExClaseDelPersonaje[]): ComparacionPrerrequisito {
    const idClase = toNumber(pedido?.['Id_clase']);
    if (idClase <= 0)
        return { evaluable: false, cumple: false, razonUnknown: 'Prerrequisito ex_clase con formato no reconocido' };
    const ex = exClases.find((item) => item.id === idClase);
    const pideConjuros = toNumberOrNull(pedido?.['Nivel_conjuro']) !== null;
    const minimo = toNumberOrNull(pedido?.['Nivel_minimo']);
    const cumple = !!ex && (!pideConjuros || (minimo !== null && ex.nivel >= minimo));
    return { evaluable: true, cumple, razonUnknown: '' };
}

/**
 * `narrativo` (clases, tanda 8c, y dotes, tanda 8d): un requisito que confirma el jugador o el máster (la misión del emisario
 * divino, la puntuación de Liderazgo de Liderazgo épico). La web no puede comprobarlo: cuenta como cumplido y va con su aviso.
 */
export function evaluarNarrativo(pedido: Record<string, any>): Omit<EvaluacionPrerrequisito, 'frase'> {
    return {
        grupoOpcional: grupoOpcionalPrerrequisito(pedido),
        evaluable: true,
        cumple: true,
        razonUnknown: '',
        aviso: avisoQueConfirmaElMaster(frasePrerrequisito('narrativo', pedido)),
    };
}

/**
 * `salvacion_minimo` (dotes y clases): las salvaciones base del personaje contra las pedidas (`Fortaleza`, `Reflejos` y
 * `Voluntad`; 0, no la pide). Sin ninguna pedida, o sin sus salvaciones base, no se puede comprobar.
 */
export function compararSalvacionMinima(pedido: Record<string, any>, base: SalvacionesBase | null | undefined): ComparacionPrerrequisito {
    const fortaleza = Math.max(0, toNumber(pedido?.['Fortaleza']));
    const reflejos = Math.max(0, toNumber(pedido?.['Reflejos']));
    const voluntad = Math.max(0, toNumber(pedido?.['Voluntad']));
    if (fortaleza <= 0 && reflejos <= 0 && voluntad <= 0)
        return { evaluable: false, cumple: false, razonUnknown: 'Prerrequisito salvacion_minimo con formato no reconocido' };
    if (!base)
        return { evaluable: false, cumple: false, razonUnknown: 'No se conocen sus salvaciones base' };
    return {
        evaluable: true,
        cumple: toNumber(base.fortaleza) >= fortaleza && toNumber(base.reflejos) >= reflejos && toNumber(base.voluntad) >= voluntad,
        razonUnknown: '',
    };
}

/**
 * Un conjuro que puede lanzar, para los prerrequisitos de conjuros (dotes y clases). `tipos`, de qué tipo de clase lo
 * lanza («arcano», «divino»), para `conjuro_conocido` con `Tipo_lanzamiento` (la bruja del mar; tanda 8b); sin él, no se
 * sabe y no vale para un tipo.
 */
export interface ConjuroParaPrerrequisitos {
    id: number | null;
    nombre: string;
    idEscuela: number | null;
    escuela: string;
    tipos?: string[];
    /** El nivel más alto al que está en sus listas, y los ids de sus descriptores y de sus dominios (`conjuros` de las clases). */
    nivel?: number;
    descriptores?: number[];
    dominios?: number[];
}

/**
 * `tamano_minimo` y `tamano_maximo` (dotes, clases y plantillas): el tamaño del personaje contra el pedido. Los ids de
 * `GET /tamanos` van de menor a mayor (Minúsculo 1 … Colosal 9), así que se comparan los ids. Quien llama da el tamaño
 * que cuenta: el de la raza con los pasos de tamaño de las plantillas.
 */
export function compararTamano(requeridoId: number, actualId: number | null | undefined, maximo: boolean): ComparacionPrerrequisito {
    const requerido = toInt(requeridoId, 0);
    const actual = toInt(actualId, 0);
    const evaluable = requerido > 0 && actual > 0;
    return {
        evaluable,
        cumple: evaluable && (maximo ? actual <= requerido : actual >= requerido),
        razonUnknown: maximo
            ? 'Prerrequisito de tamaño máximo con formato no reconocido'
            : 'Prerrequisito de tamaño mínimo con formato no reconocido',
    };
}

/**
 * `subtipo` (clases y plantillas) y `subtipo_prohibido` (plantillas): si el personaje tiene el subtipo pedido, por su
 * `Id_subtipo` o, sin él, por su nombre. Los subtipos del personaje son los de su raza (y su raza base) y los que le dan
 * las plantillas ya elegidas. Una raza sin subtipos cumple todos los `subtipo_prohibido`.
 */
export function compararSubtipo(
    pedido: Record<string, any>,
    subtipos: ClaveEntidadPrerrequisito[],
    prohibido: boolean,
): ComparacionPrerrequisito {
    const id = ['Id_subtipo', 'id_subtipo', 'IdSubtipo', 'idSubtipo', 'Id', 'id']
        .map((clave) => toNumber(pedido?.[clave]))
        .find((valor) => valor > 0) ?? 0;
    // Como el `parseNombre` de antes de unificarla: una clave vacía no tapa a la siguiente.
    const nombre = ['Subtipo', 'subtipo', 'Nombre', 'nombre']
        .map((clave) => `${pedido?.[clave] ?? ''}`.trim())
        .find((texto) => texto.length > 0) ?? '';
    const razonUnknown = prohibido
        ? 'Prerrequisito de subtipo prohibido con formato no reconocido'
        : 'Prerrequisito de subtipo con formato no reconocido';
    if (id <= 0 && normalizarTexto(nombre).length < 1)
        return { evaluable: false, cumple: false, razonUnknown };
    const tiene = existeCoincidenciaClaveEntidad(subtipos ?? [], id, nombre);
    return { evaluable: true, cumple: prohibido ? !tiene : tiene, razonUnknown };
}

/**
 * `tipo_criatura` (dotes y clases) y `tipo_criatura_prohibido` (las clases con requisitos de criatura): si el personaje es de ese tipo, por
 * su `Id_tipo_criatura` (o `Id_tipo`) o, sin él, por su nombre. El tipo «Cualquiera» (`Tipo_criatura_comodin`) lo cumple
 * cualquiera, pedido o prohibido. Sin tipos del personaje, queda sin comprobar.
 */
export function compararTipoCriatura(
    pedido: Record<string, any>,
    tipos: ClaveEntidadPrerrequisito[],
    prohibido: boolean,
): ComparacionPrerrequisito {
    const id = ['Id_tipo_criatura', 'id_tipo_criatura', 'Id_tipo', 'id_tipo', 'Id', 'id', 'i']
        .map((clave) => toNumber(pedido?.[clave]))
        .find((valor) => valor > 0) ?? 0;
    const nombre = ['Tipo_criatura', 'tipo_criatura', 'Tipo', 'tipo', 'Nombre', 'nombre']
        .map((clave) => `${pedido?.[clave] ?? ''}`.trim())
        .find((texto) => texto.length > 0) ?? '';
    const razonUnknown = prohibido
        ? 'Prerrequisito de tipo de criatura prohibido con formato no reconocido'
        : 'Prerrequisito de tipo de criatura con formato no reconocido';
    if (leerComodin(pedido?.['Tipo_criatura_comodin']) === 'cualquiera')
        return { evaluable: true, cumple: true, razonUnknown };
    if ((id <= 0 && normalizarTexto(nombre).length < 1) || (tipos ?? []).length < 1)
        return { evaluable: false, cumple: false, razonUnknown };
    const tiene = existeCoincidenciaClaveEntidad(tipos, id, nombre);
    return { evaluable: true, cumple: prohibido ? !tiene : tiene, razonUnknown };
}

/** Una clase del personaje con su nivel, para `nivel_de_clase` (el id, del catálogo por su nombre; `null` si no está). */
export interface ClaseConNivel {
    id: number | null;
    nombre: string;
    nivel: number;
}

/**
 * `nivel_de_clase` (`{ Id_clase, Clase, Nivel }`; dotes y plantillas: el liche seco, caminante del yermo 10): si tiene esa
 * clase (por su id o su nombre) a ese nivel o más. Sin el `razonUnknown`: cada evaluador pone el suyo.
 */
export function compararNivelDeClase(
    pedido: Record<string, any>,
    nivelesClase: ReadonlyArray<ClaseConNivel>,
): Omit<ComparacionPrerrequisito, 'razonUnknown'> {
    const idClase = ['Id_clase', 'id_clase', 'IdClase', 'idClase']
        .map((clave) => toNumber(pedido?.[clave]))
        .find((valor) => valor > 0) ?? 0;
    const nombreNorm = normalizarTexto(['Clase', 'clase', 'Nombre', 'nombre']
        .map((clave) => `${pedido?.[clave] ?? ''}`.trim())
        .find((texto) => texto.length > 0) ?? '');
    // La primera clave que trae, aunque venga vacía (como el `pick` de `dote-elegibilidad`).
    const claveNivel = ['Nivel', 'nivel', 'Cantidad', 'cantidad'].find((clave) => Object.prototype.hasOwnProperty.call(pedido ?? {}, clave));
    const nivel = toNumber(claveNivel ? pedido[claveNivel] : undefined);
    const evaluable = (idClase > 0 || nombreNorm.length > 0) && nivel > 0;
    const cumple = evaluable && (nivelesClase ?? []).some((clase) => {
        const coincideClase = (idClase > 0 && toNumber(clase.id) === idClase)
            || (nombreNorm.length > 0 && normalizarTexto(clase.nombre) === nombreNorm);
        return coincideClase && toNumber(clase.nivel) >= nivel;
    });
    return { evaluable, cumple };
}

/**
 * Una habilidad del personaje para `rangos_habilidad` (clases) y `habilidad` (dotes): su hueco (`id`: Saber 3), sus rangos,
 * la especialidad elegida (`idExtra`: los planos) y las que admite su hueco (`idsExtras`: `especialidadesDelHueco`), de
 * las que sale su familia (`habilidad-familia.ts`).
 */
export interface HabilidadParaPrerrequisitos {
    id: number | null;
    nombre: string;
    rangos: number;
    idExtra?: number | null;
    extra?: string;
    idsExtras?: number[];
    /** De las personalizadas (`habilidades_custom`: Autohipnosis), con sus propios ids; solo la cumple un pedido con `Custom`. */
    custom?: boolean;
}

/**
 * Las habilidades sin los rangos que compró en esas elecciones de nivel (las `rangos` de su registro): lo que tenía antes
 * de esos niveles (la dote que se juzga en su nivel, MJ pág. 87; el nivel de sustitución que se recicla, MJ II pág. 197).
 */
export function sinLosRangosDe<T extends Pick<HabilidadParaPrerrequisitos, 'id' | 'idExtra' | 'rangos' | 'custom'>>(
    habilidades: readonly T[], elecciones: ReadonlyArray<{ tipo?: string; idElemento?: number | null; idExtra?: number | null; valor?: number | null; }>): T[] {
    const salida = (habilidades ?? []).map((h) => ({ ...h }));
    elecciones.filter((e) => e.tipo === 'rangos').forEach((e) => {
        // El registro solo apunta los rangos de las habilidades del catálogo.
        const h = salida.find((x) => !x.custom && toInt(x.id) === toInt(e.idElemento) && mismoExtra(x.idExtra, e.idExtra));
        if (h)
            h.rangos = Math.max(0, toNumber(h.rangos) - toInt(e.valor));
    });
    return salida;
}

/**
 * Las dotes sin las que eligió en esas elecciones de nivel (las `dote` de su registro; una por elección, la primera con ese
 * id y ese extra): lo que tenía antes de esos niveles, como `sinLosRangosDe`. [clave] da el id y el extra de cada dote.
 */
export function sinLasDotesDe<T>(dotes: readonly T[], elecciones: ReadonlyArray<{ tipo?: string; idElemento?: number | null; idExtra?: number | null; }>,
    clave: (dote: T) => { id: unknown; idExtra: unknown; }): T[] {
    const salida = [...(dotes ?? [])];
    elecciones.filter((e) => e.tipo === 'dote').forEach((e) => {
        const i = salida.findIndex((d) => {
            const { id, idExtra } = clave(d);
            return toInt(id) === toInt(e.idElemento) && mismoExtra(idExtra, e.idExtra);
        });
        if (i >= 0)
            salida.splice(i, 1);
    });
    return salida;
}

function idHabilidadPedida(pedido: Record<string, any>): number {
    return ['Id_habilidad', 'id_habilidad', 'IdHabilidad', 'idHabilidad', 'Id', 'id', 'i']
        .map((clave) => toNumber(pedido?.[clave]))
        .find((valor) => valor > 0) ?? 0;
}

function nombreHabilidadPedida(pedido: Record<string, any>): string {
    return normalizarTexto(['Habilidad', 'habilidad', 'Nombre', 'nombre']
        .map((clave) => `${pedido?.[clave] ?? ''}`.trim())
        .find((texto) => texto.length > 0) ?? '');
}

function rangosPedidos(pedido: Record<string, any>): number {
    const clave = ['Rangos', 'rangos', 'Cantidad', 'cantidad', 'Valor', 'valor', 'c']
        .find((item) => Object.prototype.hasOwnProperty.call(pedido ?? {}, item));
    return clave ? toNumber(pedido[clave], Number.NaN) : Number.NaN;
}

/** Las especialidades concretas que pide (`Extras`, sin los comodines): Saber (arcano o religión) da las dos. */
function especialidadesPedidas(pedido: Record<string, any>): number[] {
    return toArray<Record<string, any>>(pedido?.['Extras'])
        .filter((extra) => leerComodin(extra?.['Extra_comodin']) === null)
        .map((extra) => toInt(extra?.['Id_extra'], 0))
        .filter((id) => id > 0);
}

function esElHuecoPedido(habilidad: HabilidadParaPrerrequisitos, id: number, nombre: string): boolean {
    return (id > 0 && toNumber(habilidad.id) === id) || (nombre.length > 0 && normalizarTexto(habilidad.nombre) === nombre);
}

/** Las especialidades que admite el hueco pedido, según el del personaje; sin ellas, la habilidad no tiene familia. */
function especialidadesDelHuecoPedido(pedido: Record<string, any>, habilidades: readonly HabilidadParaPrerrequisitos[]): number[] {
    const id = idHabilidadPedida(pedido);
    const nombre = nombreHabilidadPedida(pedido);
    return habilidades.find((habilidad) => esElHuecoPedido(habilidad, id, nombre))?.idsExtras ?? [];
}

function tieneEspecialidad(habilidad: HabilidadParaPrerrequisitos): boolean {
    if (toNumber(habilidad.idExtra) > 0)
        return true;
    return extraHabilidadElegido(habilidad.extra);
}

/** La habilidad elegida como extra de la dote (su id o su nombre, «Saber (arcano)»); vacía si aún no se eligió. */
export interface HabilidadElegida {
    id?: number | null;
    nombre?: string | null;
}

/**
 * Si el prerrequisito pide la habilidad que se elige («20 rangos en la habilidad elegida»: la habilidad 0 «Elegir», o su
 * comodín; tanda 8a de las reglas épicas).
 */
function esHabilidadPorElegir(pedido: Record<string, any>): boolean {
    if (leerComodin(pedido?.['Habilidad_comodin']) === 'elegir' || nombreHabilidadPedida(pedido) === 'elegir')
        return true;
    return Object.prototype.hasOwnProperty.call(pedido ?? {}, 'Id_habilidad') && toNumber(pedido['Id_habilidad']) === 0
        && nombreHabilidadPedida(pedido).length < 1;
}

/**
 * Los rangos en la habilidad elegida como extra de la dote o, sin una elegida, en cualquier habilidad (se puede tomar con
 * la que llegue a esos rangos).
 */
function compararRangosHabilidadElegida(
    pedido: Record<string, any>,
    habilidades: readonly HabilidadParaPrerrequisitos[],
    elegida: HabilidadElegida | null,
): ComparacionPrerrequisito {
    const razonUnknown = 'Prerrequisito de habilidad con formato no reconocido';
    const rangos = rangosPedidos(pedido);
    if (!Number.isFinite(rangos))
        return { evaluable: false, cumple: false, razonUnknown };
    const conRangos = habilidades.filter((habilidad) => toNumber(habilidad.rangos) >= rangos);
    const id = toInt(elegida?.id, 0);
    const nombre = normalizarTexto(`${elegida?.nombre ?? ''}`);
    if (id <= 0 && nombre.length < 1)
        return { evaluable: true, cumple: conRangos.length > 0, razonUnknown };
    return {
        evaluable: true,
        cumple: conRangos.some((habilidad) => esElHuecoPedido(habilidad, id, nombre)
            || (nombre.length > 0 && normalizarTexto(`${habilidad.nombre} (${habilidad.extra})`) === nombre)),
        razonUnknown,
    };
}

/**
 * `rangos_habilidad` de las clases y `habilidad` de las dotes: los rangos en una habilidad, contados por la habilidad y su
 * especialidad, no por el hueco. Con especialidades concretas en `Extras` (Saber (los planos) 8), las cumple la que
 * tenga una de ellas en cualquier hueco (`esLaHabilidadDeLaRegla`, como las sinergias). Sin ellas, en
 * una habilidad con familia (Saber (cualquiera), o un Saber sin especialidad), vale cualquier hueco de la familia, con
 * su especialidad elegida si `Requiere_extra`; y si la misma entidad pide otras especialidades de esa familia, es
 * «cualquier otra»: no cuentan las que ya piden sus otros obligatorios, y cada «cualquiera» necesita la suya. Sin
 * familia (Piruetas), el hueco pedido. `pedidos` es la lista entera del tipo (las demás habilidades pedidas). Con `Custom`,
 * pide una personalizada (Conocimiento de psiónica; API 1.88.0): se mira solo entre ellas, y las demás, solo en el catálogo.
 */
export function compararRangosHabilidad(
    pedido: Record<string, any>,
    todas: readonly HabilidadParaPrerrequisitos[],
    pedidos: readonly Record<string, any>[] = [pedido],
    elegida: HabilidadElegida | null = null,
): ComparacionPrerrequisito {
    const razonUnknown = 'Prerrequisito de habilidad con formato no reconocido';
    const habilidades = todas.filter((habilidad) => (habilidad.custom === true) === toBoolean(pedido?.['Custom']));
    if (esHabilidadPorElegir(pedido))
        return compararRangosHabilidadElegida(pedido, habilidades, elegida);
    const id = idHabilidadPedida(pedido);
    const nombre = nombreHabilidadPedida(pedido);
    const rangos = rangosPedidos(pedido);
    if ((id <= 0 && nombre.length < 1) || !Number.isFinite(rangos))
        return { evaluable: false, cumple: false, razonUnknown };

    const conRangos = habilidades.filter((habilidad) => toNumber(habilidad.rangos) >= rangos);
    const especialidades = especialidadesPedidas(pedido);
    if (especialidades.length > 0)
        return {
            evaluable: true,
            cumple: conRangos.some((habilidad) => especialidades.some((idExtra) =>
                esLaHabilidadDeLaRegla(toNumber(habilidad.id), toNumber(habilidad.idExtra), id, idExtra))),
            razonUnknown,
        };

    const familia = especialidadesDelHuecoPedido(pedido, habilidades);
    if (familia.length < 1)
        return { evaluable: true, cumple: conRangos.some((habilidad) => esElHuecoPedido(habilidad, id, nombre)), razonUnknown };

    const esDeLaFamilia = (otro: Record<string, any>) => sonDeLaMismaFamilia(especialidadesDelHuecoPedido(otro, habilidades), familia);
    const obligatorios = pedidos.filter((otro) => otro !== pedido && grupoOpcionalPrerrequisito(otro) <= 0 && esDeLaFamilia(otro));
    const reservadas = obligatorios.flatMap((otro) => especialidadesPedidas(otro));
    const requiereEspecialidad = toInt(pedido?.['Requiere_extra'], 0) > 0;
    const candidatas = conRangos.filter((habilidad) => sonDeLaMismaFamilia(habilidad.idsExtras, familia)
        && !reservadas.includes(toNumber(habilidad.idExtra))
        && (!requiereEspecialidad || tieneEspecialidad(habilidad)));
    // Cada «cualquiera» de la familia, de más a menos rangos, se queda con una distinta.
    const cualquieras = pedidos
        .map((item, orden) => ({ item, orden }))
        .filter(({ item }) => item === pedido || (obligatorios.includes(item) && especialidadesPedidas(item).length < 1))
        .sort((a, b) => rangosPedidos(b.item) - rangosPedidos(a.item) || a.orden - b.orden);
    const posicion = Math.max(0, cualquieras.findIndex(({ item }) => item === pedido));
    return { evaluable: true, cumple: candidatas.length > posicion, razonUnknown };
}

/**
 * Una aptitud o una dote del personaje tal como la miran los prerrequisitos (`clase_especial`, `dote`): la forma común de
 * `claseas` y `dotes` en la elegibilidad de las clases y las dotes.
 */
export interface AptitudParaPrerrequisitos {
    id: number | null;
    nombre: string;
    idExtra: number | null;
    extra: string;
    /** La copia de una dote con un arma equivalente a la suya (`dotesConArmasEquivalentes`; tanda 8g). */
    porEquivalencia?: boolean;
    /** El extra es un arma natural: `idExtra` es de su catálogo, no del de las armas. */
    armaNatural?: boolean;
}

/**
 * Cuántas veces tiene la dote pedida, de las `coincidencias`: las copias por un arma equivalente
 * (`dotesConArmasEquivalentes`) cumplen el extra, pero no son otra vez la dote (Soltura con la espada bastarda no son dos
 * Solturas por la katana).
 */
export function vecesQueTieneLaDote(coincidencias: ReadonlyArray<{ porEquivalencia?: boolean; }>): number {
    const propias = coincidencias.filter((d) => d.porEquivalencia !== true).length;
    return Math.max(propias, coincidencias.length > propias ? 1 : 0);
}

/**
 * Las aptitudes que cumplen los prerrequisitos de otra sin sumarse con ella (`Cumple_como` del especial; H3 de la revisión
 * del máster de la tanda 8e), por su id y por su nombre, de las tablas de las clases del catálogo y de lo que dan según
 * los niveles de una clase ex (`Segun_ex_clase`): la *Imposición de manos (paladín caído)* cumple *Imposición de manos*.
 */
function aptitudesQueCumplenComo(catalogo: Array<Clase | null | undefined>): Map<string, DestinoDelCumpleComo> {
    const salida = new Map<string, DestinoDelCumpleComo>();
    const anotar = (especial: Record<string, any> | null | undefined) => {
        const como = especial?.['Cumple_como'];
        if (toInt(como?.['Id']) <= 0)
            return;
        const extra = toInt(como?.['Extra']?.['Id']) > 0
            ? { id: toInt(como['Extra']['Id']), nombre: `${como['Extra']['Nombre'] ?? ''}`.trim() } : null;
        const destino = { id: toInt(como['Id']), nombre: `${como['Nombre'] ?? ''}`.trim(), extra };
        if (toInt(especial?.['Id']) > 0)
            salida.set(`id:${toInt(especial?.['Id'])}`, destino);
        const nombre = normalizarTexto(`${especial?.['Nombre'] ?? ''}`);
        if (nombre.length > 0)
            salida.set(`nombre:${nombre}`, destino);
    };
    for (const clase of catalogo ?? []) {
        for (const detalle of clase?.Desglose_niveles ?? [])
            for (const fila of detalle?.Especiales ?? [])
                anotar(fila?.Especial as Record<string, any>);
        for (const fila of clase?.Segun_ex_clase ?? [])
            anotar(fila?.Especial as Record<string, any>);
    }
    return salida;
}

/** La aptitud como la que cumple otra (`Cumple_como`) y, si lo fija, el extra con el que la cumple (tanda 11). */
interface DestinoDelCumpleComo {
    id: number;
    nombre: string;
    extra: { id: number; nombre: string; } | null;
}

/**
 * `aptitudes` y, detrás, cada aptitud cuyos prerrequisitos cumple una de ellas sin sumarse (`Cumple_como`), con su extra
 * (o con el que fija `Cumple_como.Extra`, tanda 11: *Reprender muertos vivientes* cumple *Expulsar o reprender muertos
 * vivientes* con *Energía negativa*): el guardia negro que fue paladín cumple *Toque azur* con su *Imposición de manos
 * (paladín caído)*. No suma nada: los grados siguen saliendo de `gradosSumados`.
 */
export function conLasQueCumplenComo<T extends AptitudParaPrerrequisitos>(
    aptitudes: T[],
    catalogo: Array<Clase | null | undefined>,
): Array<T | AptitudParaPrerrequisitos> {
    const comoQue = aptitudesQueCumplenComo(catalogo);
    if (comoQue.size < 1)
        return aptitudes;
    const extra = aptitudes.flatMap((aptitud) => {
        const destino = (toInt(aptitud.id) > 0 ? comoQue.get(`id:${toInt(aptitud.id)}`) : undefined)
            ?? comoQue.get(`nombre:${normalizarTexto(aptitud.nombre)}`);
        if (!destino)
            return [];
        return [destino.extra
            ? { id: destino.id, nombre: destino.nombre, idExtra: destino.extra.id, extra: destino.extra.nombre }
            : { id: destino.id, nombre: destino.nombre, idExtra: aptitud.idExtra, extra: aptitud.extra }];
    });
    return [...aptitudes, ...extra];
}
