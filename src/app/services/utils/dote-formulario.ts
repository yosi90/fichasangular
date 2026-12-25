import { Dote } from 'src/app/interfaces/dote';
import { PrerequisiteRowModel, PrerequisiteType } from 'src/app/components/shared/prerrequisito-editor/prerrequisito-editor.models';
import { getPrerequisiteDefinition } from 'src/app/components/shared/prerrequisito-editor/prerrequisito-editor.registry';
import { ID_DE_LECTURA, filaDeLectura } from 'src/app/components/shared/prerrequisito-editor/prerrequisito-lectura';
import { LISTAS_DE_EXTRAS_DISPONIBLES, ListaDeExtrasDisponibles } from './dote-mapper';
import { ID_EXTRA_HABILIDAD_SIN_EXTRA } from './habilidad-extra-visible';
import { toInt, toText } from './normalizacion';
import { textosDistintos } from './orden-texto';
import { MODIFICADORES_DE_PUNTOS_PODER } from './reserva-psionica';

/**
 * «Modificar dote» (hito 4 del roadmap de inserciones): la dote de `GET /dotes/<id>` como el estado del formulario de
 * `nueva-dote`, para que guardar sin cambios mande lo mismo que hay (`PUT /dotes/<id>` reemplaza la dote entera).
 */

/** Una fila de «Habilidades otorgadas» del formulario. `id_extra` `ID_EXTRA_HABILIDAD_SIN_EXTRA` (-1): sin extra (0 es el extra «Elegir»). */
export interface HabilidadOtorgadaFila {
    id_habilidad: number;
    id_extra: number;
    rangos: number;
    /** De `habilidades_custom` (`Custom` de la dote al cargarla; al elegirla, el catálogo de la opción). El id solo no lo dice. */
    custom: boolean;
}

/** Una fila de «Grados de un especial» del formulario: el especial que se suma entre clases y cuántos grados le da. */
export interface GradoEspecialFila {
    id_especial: number;
    cantidad: number;
}

export interface ModificadorFila {
    key: string;
    value: number;
}

/**
 * Un prerrequisito que el editor compartido no puede enseñar como fila y que se devuelve tal cual al guardar: los que
 * apuntan al comodín 0 de su catálogo (la «Competencia con el arma elegida» de Soltura con un arma, `Id_arma` 0).
 */
export interface PrerrequisitoConservado {
    fila: PrerequisiteRowModel;
    frase: string;
}

/** Las claves de `Modificadores` de la lectura que no son la de la escritura en minúscula. */
const MODIFICADOR_DE_LECTURA: Readonly<Record<string, string>> = {
    Armadura_natural: 'arm_nat',
    Ataque_base: 'ata_base',
};

/** Las claves numéricas de `Modificadores` que no son una fila: esas y con qué armadura deja de sumar (`Pierde_armadura`). */
const MODIFICADORES_QUE_NO_SON_FILA: ReadonlySet<string> = new Set(['Pierde_armadura', ...MODIFICADORES_DE_PUNTOS_PODER]);

/**
 * Los modificadores numéricos de la dote distintos de 0, como filas del formulario (con la clave del alta). La RD
 * (`Reduccion_dano`, texto) y si se apila no son filas: el alta sin esas claves conserva las guardadas.
 */
export function modificadoresDeDote(dote: Dote): ModificadorFila[] {
    return Object.entries(dote?.Modificadores ?? {})
        .filter((par): par is [string, number] => typeof par[1] === 'number' && !MODIFICADORES_QUE_NO_SON_FILA.has(par[0]))
        .map(([clave, valor]) => ({ key: MODIFICADOR_DE_LECTURA[clave] ?? clave.toLowerCase(), value: toInt(valor) }))
        .filter((fila) => fila.value !== 0);
}

export function habilidadesOtorgadasDeDote(dote: Dote): HabilidadOtorgadaFila[] {
    return (dote?.Habilidades_otorgadas ?? []).map((habilidad) => ({
        id_habilidad: toInt(habilidad.Id_habilidad),
        id_extra: habilidad.Id_extra === null || habilidad.Id_extra === undefined
            ? ID_EXTRA_HABILIDAD_SIN_EXTRA
            : toInt(habilidad.Id_extra, ID_EXTRA_HABILIDAD_SIN_EXTRA),
        rangos: toInt(habilidad.Rangos),
        custom: habilidad.Custom === true,
    }));
}

/** Los grados que suma la dote a un especial (`Grados_especial`, tanda 8a), como filas del formulario. */
export function gradosEspecialDeDote(dote: Dote): GradoEspecialFila[] {
    return (dote?.Grados_especial ?? [])
        .map((grado) => ({ id_especial: toInt(grado?.Id_especial), cantidad: toInt(grado?.Cantidad) }))
        .filter((fila) => fila.id_especial > 0 && fila.cantidad > 0);
}

/**
 * Las listas de extras del formulario de dotes, por la clave de `extras_disponibles` del alta: las de siempre, los
 * materiales y las energías (tanda 8g) y los conjuros entre los que se elige (`Conjuro_elegido.Conjuros`; tanda 8h).
 */
export interface ExtrasDisponiblesDeDote {
    armas: number[];
    armaduras: number[];
    escuelas: number[];
    habilidades: number[];
    materiales: number[];
    energias: number[];
    dragones: number[];
    opciones: number[];
    conjuros: number[];
}

/** Las listas vacías (una dote nueva). */
export function extrasDisponiblesVacios(): ExtrasDisponiblesDeDote {
    return { armas: [], armaduras: [], escuelas: [], habilidades: [], materiales: [], energias: [], dragones: [], opciones: [], conjuros: [] };
}

/** La clave del alta de cada lista de `Extras_disponibles` (`LISTAS_DE_EXTRAS_DISPONIBLES`). */
const CLAVE_DEL_ALTA: Record<ListaDeExtrasDisponibles, Exclude<keyof ExtrasDisponiblesDeDote, 'conjuros'>> = {
    Armas: 'armas', Armaduras: 'armaduras', Escuelas: 'escuelas', Habilidades: 'habilidades', Materiales: 'materiales',
    Energias: 'energias', Dragones: 'dragones', Opciones: 'opciones',
};

/**
 * Los ids de `Extras_disponibles` de la dote, por la clave del alta (el 0 «Elegir» incluido), y los de la lista de su
 * conjuro elegido. Los extras seguidos, para elegir uno, son `extrasDisponiblesDeDote` (`dote-mapper.ts`).
 */
export function idsDeExtrasDisponiblesPorClave(dote: Dote): ExtrasDisponiblesDeDote {
    const ids = (items: { Id: number; }[] | undefined) => (items ?? []).map((item) => toInt(item?.Id, -1)).filter((id) => id >= 0);
    const salida = extrasDisponiblesVacios();
    LISTAS_DE_EXTRAS_DISPONIBLES.forEach((lista) => salida[CLAVE_DEL_ALTA[lista]] = ids(dote?.Extras_disponibles?.[lista]));
    salida.conjuros = ids(dote?.Conjuro_elegido?.Conjuros);
    return salida;
}

/**
 * Los grupos de dotes excluyentes que ya existen (`Grupo` de `Prerrequisitos.exclusiva` de las dotes del catálogo), sin
 * repetir y en orden: las sugerencias del prerrequisito «Exclusiva con» del formulario (contenido de los manuales, lote 1).
 */
export function gruposExcluyentesDelCatalogo(dotes: readonly Pick<Dote, 'Prerrequisitos'>[] | null | undefined): string[] {
    return textosDistintos((dotes ?? []).flatMap((dote) => dote?.Prerrequisitos?.['exclusiva'] ?? []), (item) => item?.['Grupo']);
}

/**
 * Los prerrequisitos de la dote como filas del editor compartido, de los tipos que edita la dote (`tipos`): los demás
 * (los de Magic of Incarnum y la psiónica) no los escribe el alta y la edición los conserva. Las filas que apuntan al
 * comodín 0 de su catálogo y que el editor no puede elegir (los que no tienen `comodinLabel` en el registro) van aparte
 * (`conservados`), con la `Frase` de la API, y también los rangos en una habilidad personalizada (`Custom`); la «Competencia con el arma elegida» ya es una fila.
 */
export function prerrequisitosDeDote(
    dote: Dote,
    tipos: ReadonlySet<PrerequisiteType>,
    uid: () => string,
): { filas: PrerequisiteRowModel[]; conservados: PrerrequisitoConservado[]; } {
    const filas: PrerequisiteRowModel[] = [];
    const conservados: PrerrequisitoConservado[] = [];
    Object.entries(dote?.Prerrequisitos ?? {}).forEach(([clave, items]) => {
        const tipo = clave as PrerequisiteType;
        if (!tipos.has(tipo))
            return;
        (items ?? []).forEach((item) => {
            const fila = filaDeLectura(tipo, item, uid());
            const definicion = getPrerequisiteDefinition(tipo);
            if (fila.custom || ID_DE_LECTURA[tipo] && fila.id <= 0 && tipo !== 'dote' && tipo !== 'clase_especial' && !definicion.isComplete(fila))
                conservados.push({ fila, frase: toText(item?.Frase).trim() || definicion.label });
            else
                filas.push(fila);
        });
    });
    return { filas, conservados };
}
