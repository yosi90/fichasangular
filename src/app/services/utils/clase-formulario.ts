import { Clase, ClasePrerrequisitos } from 'src/app/interfaces/clase';
import { PrerrequisitoItem } from 'src/app/interfaces/prerrequisito';
import { PrerequisiteRowModel, PrerequisiteType } from 'src/app/components/shared/prerrequisito-editor/prerrequisito-editor.models';
import { CampoDeFormulario } from 'src/app/components/shared/insercion-marco/errores-de-formulario';
import { getPrerequisiteDefinition, tienePrerequisiteDefinition } from 'src/app/components/shared/prerrequisito-editor/prerrequisito-editor.registry';
import { ClavesDeLectura, filaDeLectura, partesDeLectura } from 'src/app/components/shared/prerrequisito-editor/prerrequisito-lectura';
import { CLAVES_PRERREQUISITOS_INCARNUM } from './incarnum';
import { toText } from './normalizacion';
import { frasePrerrequisito } from './prerrequisito-frase';

/**
 * «Modificar clase» (hito 5 del roadmap de inserciones, 2026-10-31): los prerrequisitos de `GET /clases/<id>` como filas
 * del editor compartido, para que guardar sin cambios mande lo mismo que hay (`PUT /clases/<id>` reemplaza la clase
 * entera). La lectura es la común del editor (`filaDeLectura`), con las claves propias de la clase (`LECTURA_DE_CLASE`).
 */

/** Los pasos del marco común de «Nueva clase» y «Modificar clase»; se puede saltar a cualquiera. */
export const PASOS_CLASE: readonly string[] = ['Base', 'Progresión', 'Competencias', 'Habilidades', 'Magia', 'Dotes y especiales', 'Prerrequisitos'];

/** Un campo de la clase: su etiqueta, su paso y, si es un control del formulario, cuál. */
export interface CampoDeClase extends CampoDeFormulario {
    control?: string;
}

/**
 * Los campos de la clase por su ruta en el cuerpo de `POST /clases/add` y `PUT /clases/<id>` (la del `field` de los
 * errores de la API: `Manual.Pagina`, `Conjuros.Libro.Iniciales`, `Desglose_niveles[0].Dotes[0].Opcional`…), en el orden
 * del formulario, con su etiqueta, su paso (de `PASOS_CLASE`) y su control. Al guardar, `ErroresDeFormulario` lleva al
 * paso del primer control que no vale; un error de la API va al campo de la ruta más larga con la que empieza su
 * `field` (al control, si lo tiene; si es una lista, a su paso).
 */
export const CAMPOS_CLASE: Readonly<Record<string, CampoDeClase>> = {
    Nombre: { etiqueta: 'Nombre', paso: 0, control: 'nombre' },
    'Manual.Id': { etiqueta: 'Manual', paso: 0, control: 'id_manual' },
    'Manual.Pagina': { etiqueta: 'Página', paso: 0, control: 'pagina' },
    'Tipo_dado.Id': { etiqueta: 'Dado de golpe', paso: 0, control: 'tipo_dado' },
    'Puntos_habilidad.Id': { etiqueta: 'Puntos de habilidad', paso: 0, control: 'puntos_habilidad_id' },
    Nivel_max_claseo: { etiqueta: 'Nivel máximo', paso: 0, control: 'nivel_max_claseo' },
    // La progresión épica (tanda 8a de las reglas épicas; `400 dato_no_valido` con la regla de `falloDeLaProgresionEpica`).
    Solo_epica: { etiqueta: 'Solo épica', paso: 0, control: 'solo_epica' },
    Dote_epica_cada: { etiqueta: 'Dote épica cada', paso: 0, control: 'dote_epica_cada' },
    Dote_epica_primera: { etiqueta: 'Primera dote épica', paso: 0, control: 'dote_epica_primera' },
    Nivel_max_epico: { etiqueta: 'Nivel máximo épico', paso: 0, control: 'nivel_max_epico' },
    'Conjuros.Dominio_cantidad': { etiqueta: 'Dominios obtenibles', paso: 0, control: 'dominio_cantidad' },
    Descripcion: { etiqueta: 'Descripción', paso: 0, control: 'descripcion' },
    Oficial: { etiqueta: 'Oficial', paso: 0, control: 'oficial' },
    Prestigio: { etiqueta: 'Prestigio', paso: 0, control: 'prestigio' },
    Es_predilecta: { etiqueta: 'Predilecta', paso: 0, control: 'es_predilecta' },
    Multiclase_restringida: { etiqueta: 'Multiclase restringida', paso: 0, control: 'multiclase_restringida' },
    Alineamiento_deidad: { etiqueta: 'Alineamiento de su deidad', paso: 0, control: 'alineamiento_deidad' },
    // `400 dato_no_valido` sin «Alineamiento de su deidad».
    Alineamiento_deidad_igual: { etiqueta: 'El mismo alineamiento que su deidad', paso: 0, control: 'alineamiento_deidad_igual' },
    // `400 clase_sin_restriccion_de_multiclase`, `dato_no_valido` (ella misma) y el `404` de una clase que no existe.
    Clases_multiclase_compatibles: { etiqueta: 'Clases que no la cierran', paso: 0 },
    Clases_multiclase_lanzadoras: { etiqueta: 'Clases que lanzan conjuros y no la cierran', paso: 0 },
    Grupo_edad_inicial: { etiqueta: 'Edad inicial', paso: 0, control: 'grupo_edad_inicial' },
    Clase_pnj: { etiqueta: 'Clase de PNJ', paso: 0, control: 'clase_pnj' },
    Solo_pnj: { etiqueta: 'Solo para PNJ', paso: 0, control: 'solo_pnj' },
    Progresion_obligatoria: { etiqueta: 'Progresión obligatoria', paso: 0, control: 'progresion_obligatoria' },
    Sin_penalizacion_multiclase: { etiqueta: 'Sin penalización por multiclase', paso: 0, control: 'sin_penalizacion_multiclase' },
    // `400 raza_con_dg_o_ajuste`, `409 mutacion_de_otra_clase` y el `404` de una raza que no existe.
    'Mutacion.Id': { etiqueta: 'Raza que lleva la clase', paso: 0, control: 'mutacion_id' },
    Roles: { etiqueta: 'Roles', paso: 0 },
    Alineamiento: { etiqueta: 'Alineamiento', paso: 0 },
    'Conjuros.Arcanos': { etiqueta: 'Arcanos', paso: 0, control: 'conjuros_arcanos' },
    'Conjuros.Divinos': { etiqueta: 'Divinos', paso: 0, control: 'conjuros_divinos' },
    'Conjuros.Psionicos': { etiqueta: 'Psiónicos', paso: 0, control: 'conjuros_psionicos' },
    'Conjuros.Lanzamiento_espontaneo': { etiqueta: 'Lanzamiento espontáneo', paso: 0, control: 'lanzamiento_espontaneo' },
    'Conjuros.Suma_nivel_lanzador': { etiqueta: 'Suma al nivel de lanzador', paso: 0, control: 'suma_nivel_lanzador' },
    'Conjuros.puede_elegir_especialidad': { etiqueta: 'Puede especializarse', paso: 0, control: 'puede_elegir_especialidad' },
    'Conjuros.Dependientes_alineamiento': { etiqueta: 'Conjuros de su alineamiento', paso: 0, control: 'conjuros_dependientes_alineamiento' },
    'Conjuros.Conocidos_total': { etiqueta: 'Conocidos en total', paso: 0, control: 'conocidos_total' },
    'Conjuros.Conocidos_nivel_a_nivel': { etiqueta: 'Conocidos por nivel', paso: 0, control: 'conocidos_nivel' },
    Mod_salv_conjuros: { etiqueta: 'Salvación de los conjuros', paso: 0, control: 'mod_salv_conjuros' },
    Mod_cd_conjuros: { etiqueta: 'CD de sus conjuros', paso: 0, control: 'mod_cd_conjuros' },
    Aumenta_clase_lanzadora: { etiqueta: 'Aumenta clase lanzadora', paso: 0, control: 'aumenta_clase_lanzadora' },
    'Ataque_base.Id': { etiqueta: 'Ataque base', paso: 1, control: 'id_ataque_base' },
    'Salvaciones.Fortaleza.Id': { etiqueta: 'Fortaleza', paso: 1, control: 'fortaleza_id' },
    'Salvaciones.Reflejos.Id': { etiqueta: 'Reflejos', paso: 1, control: 'reflejos_id' },
    'Salvaciones.Voluntad.Id': { etiqueta: 'Voluntad', paso: 1, control: 'voluntad_id' },
    // También `400 tabla_de_niveles_incompleta` y `tabla_de_niveles_no_valida`: la tabla de DG, dotes y armadura natural.
    Desglose_niveles: { etiqueta: 'Progresión', paso: 1 },
    Competencias: { etiqueta: 'Competencias', paso: 2 },
    Competencia_arma_deidad: { etiqueta: 'El arma predilecta de su deidad', paso: 2, control: 'competencia_arma_deidad' },
    Idiomas: { etiqueta: 'Idiomas automáticos', paso: 2 },
    Idiomas_adicionales: { etiqueta: 'Idiomas adicionales', paso: 2 },
    Habilidades: { etiqueta: 'Habilidades', paso: 3 },
    'Conjuros.Clase_origen': { etiqueta: 'Clase origen de los conjuros', paso: 4, control: 'clase_origen_id' },
    'Conjuros.Escuela_especialista': { etiqueta: 'Siempre especialista en', paso: 4, control: 'escuela_especialista_id' },
    'Conjuros.Nivel_lanzador_divisor': { etiqueta: 'Divisor del nivel de lanzador', paso: 4, control: 'nivel_lanzador_divisor' },
    'Conjuros.Libro.Iniciales': { etiqueta: 'Conjuros iniciales en el libro', paso: 4, control: 'libro_iniciales' },
    'Conjuros.Libro.Por_nivel': { etiqueta: 'Conjuros nuevos por nivel', paso: 4, control: 'libro_por_nivel' },
    Conjuros: { etiqueta: 'Magia', paso: 4 },
    'Desglose_niveles.Conjuros_diarios': { etiqueta: 'Conjuros diarios', paso: 4 },
    'Desglose_niveles.Conjuros_conocidos_nivel_a_nivel': { etiqueta: 'Conjuros conocidos por nivel', paso: 4 },
    'Desglose_niveles.Conjuros_conocidos_total': { etiqueta: 'Conjuros conocidos en total', paso: 4 },
    'Desglose_niveles.Conjuros_diarios_adicionales': { etiqueta: 'Conjuros diarios adicionales', paso: 1 },
    'Desglose_niveles.Dotes': { etiqueta: 'Dotes por nivel', paso: 5 },
    'Desglose_niveles.Especiales': { etiqueta: 'Especiales por nivel', paso: 5 },
    // La ex clase (`400 ex_especial_ajeno`: una aptitud que pierde y la clase no da).
    'Ex.Pierde_magia': { etiqueta: 'Pierde su magia', paso: 5, control: 'ex_pierde_magia' },
    'Ex.Requiere_expiacion': { etiqueta: 'Solo con una expiación', paso: 5, control: 'ex_requiere_expiacion' },
    'Ex.Caida_sin_vuelta': { etiqueta: 'Su caída no tiene vuelta', paso: 5, control: 'ex_caida_sin_vuelta' },
    'Ex.Especiales_caida': { etiqueta: 'Aptitudes que pierde al caer por su conducta', paso: 5 },
    Ex: { etiqueta: 'Si deja de cumplir su alineamiento', paso: 5 },
    // Según sus niveles en una ex clase (tandas 8e y 8f): `400 dato_no_valido` (ella misma, un nivel fuera de 1-40) y el
    // `404` de una clase o una aptitud que no existe.
    Segun_ex_clase: { etiqueta: 'Lo que da según sus niveles en una ex clase', paso: 5 },
    Recupera_ex_clase: { etiqueta: 'Lo que recupera de una ex clase', paso: 5 },
    Intercambio_ex_clase: { etiqueta: 'Niveles de una ex clase que cambia por los suyos', paso: 5 },
    Prerrequisitos: { etiqueta: 'Prerrequisitos', paso: 6 },
};

/**
 * Un nivel de la tabla propia de una clase en el formulario: si da un DG, si da una dote, la armadura natural total y, en una
 * clase por pasos, el nivel de personaje en que se toma.
 */
export interface FilaTablaDeNiveles {
    nivel: number;
    dg: boolean;
    dote: boolean;
    armadura_natural: number;
    nivel_personaje?: number | null;
}

/** El último nivel de personaje en que puede ir un paso de una clase por pasos. */
const ULTIMO_PASO = 20;

/**
 * Lo que comprueba la API de la tabla de DG, dotes y armadura natural antes de guardarla (`comprobar_tabla` de
 * `utils/clase_niveles.py`; `docs/publica/endpoints/catalogos.md`, `tabla_de_niveles_incompleta` y
 * `tabla_de_niveles_no_valida`), con sus frases, para decirlo en el paso antes de mandar: todos los niveles de 1 a
 * `nivelMax`, el 1.º da un DG y la armadura natural total no baja; en una clase por pasos, todos dicen su nivel de personaje,
 * del 2.º al 20.º y subiendo, el 1.º puede no dar DG y lleva raza (`conRaza`). `null` si vale.
 */
export function falloDeTablaDeNiveles(filas: readonly FilaTablaDeNiveles[], nivelMax: number, conRaza: boolean): string | null {
    const porNivel = new Map(filas.map((fila) => [fila.nivel, fila]));
    const niveles = Array.from({ length: Math.max(0, nivelMax) }, (_, i) => i + 1);
    if (porNivel.size !== niveles.length || niveles.some((nivel) => !porNivel.has(nivel)))
        return `La tabla de DG, dotes y armadura natural de la clase lleva todos sus niveles, del 1 al ${nivelMax}.`;
    const pasos = niveles.map((nivel) => porNivel.get(nivel)?.nivel_personaje ?? null);
    const porPasos = pasos.some((paso) => paso !== null);
    if (porPasos && pasos.some((paso, i) => paso === null || paso < 2 || paso > ULTIMO_PASO || (i > 0 && paso <= (pasos[i - 1] ?? 0))))
        return 'En una clase por pasos, cada nivel dice en qué nivel de personaje se toma: del 2.º al 20.º y siempre subiendo.';
    if (porPasos && !conRaza)
        return 'Una clase por pasos lleva la raza cuya progresión da.';
    if (!porPasos && !porNivel.get(1)?.dg)
        return 'El 1.er nivel de la clase da un DG.';
    let anterior = 0;
    for (const nivel of niveles) {
        const armadura = Number(porNivel.get(nivel)?.armadura_natural) || 0;
        if (armadura < 0)
            return 'La armadura natural de la clase no puede ser negativa.';
        if (armadura < anterior)
            return `La armadura natural de la tabla es el total a cada nivel: no puede bajar (nivel ${nivel}).`;
        anterior = armadura;
    }
    return null;
}

/** La clave de `Prerrequisitos` de la clase que no se llama como el tipo del editor. */
const TIPO_DE_CLAVE: Readonly<Record<string, PrerequisiteType>> = {
    rangos_habilidad: 'habilidad',
    dote_elegida: 'dote',
    nivel_escuela: 'escuela_nivel',
};

const CLAVE_DE_TIPO: Readonly<Record<string, keyof ClasePrerrequisitos>> = Object.fromEntries(
    Object.entries(TIPO_DE_CLAVE).map(([clave, tipo]) => [tipo, clave as keyof ClasePrerrequisitos]),
);

/** El tipo del editor de una clave de `Prerrequisitos` de la clase. */
export function tipoDePrerrequisitoDeClase(clave: string): PrerequisiteType {
    return TIPO_DE_CLAVE[clave] ?? clave as PrerequisiteType;
}

/** La clave de `Prerrequisitos` de la clase de un tipo del editor. */
export function claveDePrerrequisitoDeClase(tipo: PrerequisiteType): keyof ClasePrerrequisitos {
    return CLAVE_DE_TIPO[tipo] ?? tipo as keyof ClasePrerrequisitos;
}

/**
 * Las claves que escribe el alta y la edición de clases (las de Magic of Incarnum no: las conserva la API). El selector
 * de tipos de la clase solo ofrece estas: un tipo que la clase no admite se perdía al guardar.
 */
export function clavesPrerrequisitoEditablesDeClase(claves: readonly (keyof ClasePrerrequisitos)[]): (keyof ClasePrerrequisitos)[] {
    const incarnum = new Set<string>(CLAVES_PRERREQUISITOS_INCARNUM);
    return claves.filter((clave) => !incarnum.has(clave));
}

/**
 * Las claves con las que la clase lee algún tipo distinto de la tabla común (`prerrequisito-lectura.ts`): el ataque base
 * y el nivel de la escuela, de `Cantidad`, y los rangos de la habilidad, de `Rangos`.
 */
export const LECTURA_DE_CLASE: ClavesDeLectura = {
    id: { genero: 'Genero' },
    valor: {
        ataque_base: 'Cantidad',
        escuela_nivel: 'Cantidad',
        habilidad: 'Rangos',
    },
};

/**
 * Un prerrequisito que el editor compartido no puede enseñar como fila y que se devuelve tal cual al guardar: uno de un tipo que
 * el editor no sabe editar (una cifra de la ficha, `ficha`), una fila
 * incompleta de los datos, los rangos en una habilidad personalizada (`Custom`) o una habilidad con extras pedidos sin «requiere extra» (el editor solo los manda con él).
 */
export interface PrerrequisitoDeClaseConservado {
    clave: keyof ClasePrerrequisitos;
    item: PrerrequisitoItem;
    frase: string;
}

/**
 * Los prerrequisitos de la clase como filas del editor compartido, de los tipos que edita la clase (`tipos`): los demás
 * (los de Magic of Incarnum) no los escribe el alta y la edición los conserva. La habilidad con extras pedidos es una fila
 * más (sus extras, en `extras`). Lo que el editor no puede enseñar va aparte (`conservados`), con la `Frase` de la API,
 * y se manda tal cual.
 */
export function prerrequisitosDeClase(
    clase: Clase,
    tipos: ReadonlySet<PrerequisiteType>,
    uid: () => string,
): { filas: PrerequisiteRowModel[]; conservados: PrerrequisitoDeClaseConservado[]; } {
    const filas: PrerequisiteRowModel[] = [];
    const conservados: PrerrequisitoDeClaseConservado[] = [];
    Object.entries(clase?.Prerrequisitos ?? {}).forEach(([clave, items]) => {
        const tipo = tipoDePrerrequisitoDeClase(clave);
        if (!tipos.has(tipo))
            return;
        ((items ?? []) as PrerrequisitoItem[]).forEach((item) => {
            if (!tienePrerequisiteDefinition(tipo)) {
                conservados.push({ clave: clave as keyof ClasePrerrequisitos, item, frase: frasePrerrequisito(clave, item) });
                return;
            }
            const definicion = getPrerequisiteDefinition(tipo);
            const partes = partesDeLectura(tipo, item).map((parte) => filaDeLectura(tipo, parte, uid(), LECTURA_DE_CLASE));
            const sinEditor = (fila: PrerequisiteRowModel) => fila.custom || (fila.extras?.length ?? 0) > 0 && !fila.requiere_extra
                || !definicion.isComplete(fila);
            if (partes.length < 1 || partes.some(sinEditor))
                conservados.push({ clave: clave as keyof ClasePrerrequisitos, item, frase: toText(item?.Frase).trim() || definicion.label });
            else
                filas.push(...partes);
        });
    });
    return { filas, conservados };
}

/** La progresión épica de una clase en el formulario (`null`, vacío). */
export interface ProgresionEpicaDeClase {
    prestigio: boolean;
    nivelMaxClaseo: number;
    soloEpica: boolean;
    cada: number | null;
    primera: number | null;
    maxEpico: number | null;
}

/**
 * Por qué no vale la progresión épica de la clase, con la misma regla que la API (`progresion_epica.fallo_de_la_progresion`,
 * tanda 8a de las reglas épicas), para decirlo antes de mandar; `null` si vale. Una clase de prestigio épica (`soloEpica`)
 * tiene su tabla entera de niveles épicos; las demás pueden seguir por encima de su nivel máximo.
 */
export function falloDeLaProgresionEpica({ prestigio, nivelMaxClaseo, soloEpica, cada, primera, maxEpico }: ProgresionEpicaDeClase): string | null {
    if (soloEpica) {
        if (!prestigio)
            return 'Una clase de prestigio épica tiene que ser de prestigio.';
        if (cada === null || cada < 0)
            return 'Una clase de prestigio épica dice cada cuántos niveles da una dote épica (0 si no da ninguna).';
        if (maxEpico !== nivelMaxClaseo)
            return 'En una clase de prestigio épica, el nivel máximo épico es su nivel máximo.';
        if (cada === 0)
            return primera === null ? null : 'Sin dote épica (cada 0), no hay primera dote épica.';
        if (primera === null || primera < 1 || primera > maxEpico)
            return 'En una clase de prestigio épica, la primera dote épica es un nivel de su tabla.';
        return null;
    }
    if (cada === null)
        return primera !== null || maxEpico !== null
            ? 'Sin dote épica cada tantos niveles, la clase no tiene progresión épica: deja vacíos la primera dote y el nivel máximo épico.'
            : null;
    if (cada < 0)
        return 'La dote épica cada tantos niveles no puede ser negativa.';
    if (maxEpico === null || maxEpico <= nivelMaxClaseo)
        return 'Con progresión épica, el nivel máximo épico pasa de su nivel máximo.';
    if (primera !== null && (cada === 0 || primera <= nivelMaxClaseo || primera > maxEpico))
        return 'La primera dote épica es un nivel épico de la clase (de su nivel máximo + 1 al nivel máximo épico) y pide una dote cada tantos niveles.';
    return null;
}
