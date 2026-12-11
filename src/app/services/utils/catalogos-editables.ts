import { TipoRol, tipoRolDeListado, tipoRolDeVentaja } from './iconos-rol';

/**
 * Los catálogos que ya tienen pantalla de insertar o de modificar en la web. Lo leen el menú lateral (si una opción abre
 * algo o todavía solo cierra el menú) y las pestañas (qué formulario abren).
 *
 * Para añadir la inserción de un catálogo: su fila en `INSERCIONES_CATALOGO` y su formulario (independiente) en un
 * `@defer` de `formulario-de-catalogo.component.html`, que lo carga aparte. Para añadir su modificación: su fila en
 * `EDICIONES_CATALOGO` (las pestañas de «Modificar» de `tab-control.component.html` salen de ella) y, si tiene detalle,
 * su lista en `detallesDeEdicion` de las pestañas. El permiso de los dos, en `permisos-catalogo.ts`.
 */

/** Las inserciones con pantalla, por el listado con el que se abren, con el nombre de su pestaña. */
export const INSERCIONES_CATALOGO: Readonly<Record<string, string>> = {
    'razas': 'Nueva raza',
    'clases': 'Nueva clase',
    'dotes': 'Nueva dote',
    'conjuros': 'Nuevo conjuro',
    'raciales': 'Nuevo racial',
    'idiomas': 'Nuevo idioma',
    'especiales': 'Nuevo especial',
    'plantillas': 'Nueva plantilla',
    'monstruos': 'Nuevo monstruo',
    'armas': 'Nueva arma',
    'armaduras': 'Nueva armadura',
    // Hito 8 del roadmap de inserciones: rasgos, ventajas (y desventajas, en la misma pantalla) y el incarnum.
    'rasgos': 'Nuevo rasgo',
    'ventajas': 'Nueva ventaja',
    'crisoles de almas': 'Nuevo crisol de almas',
    'chakras': 'Nuevo chakra',
    'munición': 'Nueva munición',
    'materiales especiales': 'Nuevo material',
    'aptitudes de armas y armaduras': 'Nueva aptitud',
    'objetos': 'Nuevo objeto',
    'conjuntos de objetos': 'Nuevo conjunto',
    // Hito 9: criaturas y mundo.
    'tipos de criatura': 'Nuevo tipo de criatura',
    'subtipos': 'Nuevo subtipo',
    'deidades': 'Nueva deidad',
    'manuales': 'Nuevo manual',
};

/** Si la inserción de un listado ya tiene pantalla. */
export function tieneInsercion(lista: string | null | undefined): boolean {
    return Object.prototype.hasOwnProperty.call(INSERCIONES_CATALOGO, `${lista ?? ''}`.trim());
}

/**
 * Los catálogos que se pueden modificar: la pestaña de «Modificar» de cada uno (guía de modificaciones de catálogo). Se
 * abre desde su listado en modo modificar (la fila) o desde el lápiz de su detalle, una sola vez por entrada (clave
 * `edicion:<tipo>:<id>`), y lleva dentro la misma pantalla que la inserción, en modo `editar`.
 */
export type TipoEdicion = 'racial' | 'idioma' | 'especial' | 'clase' | 'plantilla' | 'raza' | 'dote' | 'conjuro' | 'monstruo'
    | 'arma' | 'armadura'
    | 'rasgo' | 'ventaja' | 'desventaja' | 'fusion' | 'chakra'
    | 'municion' | 'material' | 'encantamiento' | 'objeto' | 'conjunto'
    | 'tipo_criatura' | 'subtipo' | 'deidad' | 'manual';

/** Una pestaña de «Modificar» abierta. */
export interface EdicionCatalogoTab {
    key: string;
    tipo: TipoEdicion;
    id: number;
    nombre: string;
}

interface DefinicionEdicion {
    /** El listado con el que se abre «Modificar» (`LISTADOS_ROL`). */
    readonly listado: string;
    /** El nombre completo de la pestaña: su `label` y su tooltip. */
    readonly etiqueta: (nombre: string) => string;
    /** Lo que se lee en la pestaña. */
    readonly texto: (nombre: string) => string;
    /**
     * Si una entrada de su listado es de este tipo, cuando un listado lleva dos (las ventajas y las desventajas, que se
     * distinguen por el signo de su coste). Sin él, todas las del listado.
     */
    readonly admite?: (entrada: unknown) => boolean;
    /** El icono de la pestaña, si no es el de su listado (`LISTADOS_ROL`). */
    readonly icono?: TipoRol;
}

const editar = (tipo: string): Pick<DefinicionEdicion, 'etiqueta' | 'texto'> => ({
    etiqueta: (nombre) => `Editar ${tipo}: ${nombre}`,
    texto: (nombre) => `Editar ${nombre}`,
});

/** En el orden en que van las pestañas. */
export const EDICIONES_CATALOGO: Readonly<Record<TipoEdicion, DefinicionEdicion>> = {
    racial: { listado: 'raciales', ...editar('racial') },
    idioma: { listado: 'idiomas', ...editar('idioma') },
    especial: { listado: 'especiales', ...editar('especial') },
    clase: { listado: 'clases', ...editar('clase') },
    plantilla: { listado: 'plantillas', etiqueta: (nombre) => `Modificar: ${nombre}`, texto: (nombre) => `Modificar: ${nombre}` },
    raza: { listado: 'razas', ...editar('raza') },
    dote: { listado: 'dotes', ...editar('dote') },
    conjuro: { listado: 'conjuros', ...editar('conjuro') },
    monstruo: { listado: 'monstruos', ...editar('monstruo') },
    arma: { listado: 'armas', ...editar('arma') },
    armadura: { listado: 'armaduras', ...editar('armadura') },
    rasgo: { listado: 'rasgos', ...editar('rasgo') },
    ventaja: { listado: 'ventajas', ...editar('ventaja'), admite: (entrada) => tipoRolDeVentaja(entrada as { Coste?: unknown; }) === 'ventaja' },
    desventaja: { listado: 'ventajas', icono: 'desventaja', ...editar('desventaja'), admite: (entrada) => tipoRolDeVentaja(entrada as { Coste?: unknown; }) === 'desventaja' },
    fusion: { listado: 'crisoles de almas', ...editar('crisol de almas') },
    chakra: { listado: 'chakras', ...editar('chakra') },
    municion: { listado: 'munición', ...editar('munición') },
    material: { listado: 'materiales especiales', ...editar('material') },
    encantamiento: { listado: 'aptitudes de armas y armaduras', ...editar('aptitud') },
    objeto: { listado: 'objetos', ...editar('objeto') },
    conjunto: { listado: 'conjuntos de objetos', ...editar('conjunto') },
    tipo_criatura: { listado: 'tipos de criatura', ...editar('tipo de criatura') },
    subtipo: { listado: 'subtipos', ...editar('subtipo') },
    deidad: { listado: 'deidades', ...editar('deidad') },
    manual: { listado: 'manuales', ...editar('manual') },
};

export const TIPOS_EDICION = Object.keys(EDICIONES_CATALOGO) as TipoEdicion[];

/** Las pestañas abiertas de cada catálogo, vacías. */
export function edicionesVacias(): Record<TipoEdicion, EdicionCatalogoTab[]> {
    return TIPOS_EDICION.reduce((todas, tipo) => ({ ...todas, [tipo]: [] }), {} as Record<TipoEdicion, EdicionCatalogoTab[]>);
}

/**
 * El catálogo que se modifica desde un listado («raciales» → `racial`), o `null` si no se puede modificar aún. Con la
 * entrada elegida, el tipo que la admite (una desventaja del listado de ventajas → `desventaja`).
 */
export function tipoEdicionDeListado(lista: string | null | undefined, entrada?: unknown): TipoEdicion | null {
    const texto = `${lista ?? ''}`.trim();
    return TIPOS_EDICION.find((tipo) => EDICIONES_CATALOGO[tipo].listado === texto
        && (entrada === undefined || EDICIONES_CATALOGO[tipo].admite?.(entrada) !== false)) ?? null;
}

/** El icono de la pestaña de «Modificar» de un catálogo: el de su listado o el suyo (la desventaja). */
export function tipoRolDeEdicion(tipo: TipoEdicion): TipoRol | null {
    const definicion = EDICIONES_CATALOGO[tipo];
    return definicion.icono ?? tipoRolDeListado(definicion.listado);
}

export function claveEdicion(tipo: TipoEdicion, id: number): string {
    return `edicion:${tipo}:${Math.trunc(Number(id ?? 0))}`;
}
