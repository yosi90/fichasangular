import { Raza } from 'src/app/interfaces/raza';
import { SubtipoRef, SubtipoResumen } from 'src/app/interfaces/subtipo';
import { TipoCriatura } from 'src/app/interfaces/tipo_criatura';
import { normalizarTexto, toArray, toNumber } from 'src/app/services/utils/normalizacion';
import { subtiposQueIncluyeElTipo } from 'src/app/services/utils/subtipos-del-tipo';

export interface ClaveEntidadPrerrequisito {
    id: number | null;
    nombre: string;
}

export interface IdentidadPrerrequisitos {
    razas: ClaveEntidadPrerrequisito[];
    tiposCriatura: ClaveEntidadPrerrequisito[];
    subtipos: ClaveEntidadPrerrequisito[];
    /**
     * El tipo que tiene ahora (el de su raza con sus plantillas: el vampiro humano, muerto viviente) y los que cuenta como
     * por sus rasgos, sin el tipo de su raza de antes de las plantillas: el de los requisitos de criatura de las clases,
     * como la API (`personaje.idTipoCriatura`, `utils/clase_requisitos_criatura.py`). Sin él, `tiposCriatura`.
     */
    tiposEfectivos?: ClaveEntidadPrerrequisito[];
}

function crearClave(id: any, nombre: any): ClaveEntidadPrerrequisito | null {
    const idNum = toNumber(id);
    const nombreLimpio = `${nombre ?? ''}`.trim();
    if (idNum <= 0 && normalizarTexto(nombreLimpio).length < 1)
        return null;

    return {
        id: idNum > 0 ? idNum : null,
        nombre: nombreLimpio,
    };
}

function dedupeClaves(claves: (ClaveEntidadPrerrequisito | null | undefined)[]): ClaveEntidadPrerrequisito[] {
    const byId = new Set<number>();
    const byName = new Set<string>();
    const resultado: ClaveEntidadPrerrequisito[] = [];

    claves.forEach((clave) => {
        if (!clave)
            return;

        const id = toNumber(clave.id);
        const nombreNorm = normalizarTexto(clave.nombre);

        if (id > 0) {
            if (byId.has(id))
                return;
            byId.add(id);
            resultado.push({
                id,
                nombre: `${clave.nombre ?? ''}`.trim(),
            });
            return;
        }

        if (nombreNorm.length < 1 || byName.has(nombreNorm))
            return;

        byName.add(nombreNorm);
        resultado.push({
            id: null,
            nombre: `${clave.nombre ?? ''}`.trim(),
        });
    });

    return resultado;
}

/** Las claves (`Id` y `Nombre`) de una lista de entidades del personaje, sin vacías ni repetidas. */
export function clavesDeEntidades(entidades: Array<{ Id?: unknown; Nombre?: unknown; }> | null | undefined): ClaveEntidadPrerrequisito[] {
    return dedupeClaves(toArray<{ Id?: unknown; Nombre?: unknown; }>(entidades).map((entidad) => crearClave(entidad?.Id, entidad?.Nombre)));
}

function extraerTipoCriatura(raza: Partial<Raza> | null | undefined): TipoCriatura | null {
    const tipo = (raza as any)?.Tipo_criatura;
    if (!tipo || typeof tipo !== 'object')
        return null;
    return tipo as TipoCriatura;
}

/** Las filas de `Cuenta_como` de todos los rasgos de la lista. */
function filasDeCuentaComo(raciales: unknown): any[] {
    return toArray<any>(raciales).flatMap((racial) => toArray<any>(racial?.Cuenta_como));
}

/**
 * Las razas y los tipos como los que cuenta por sus rasgos (`Cuenta_como` de cada racial: la sangre élfica del semielfo,
 * como elfo; la de gigante del semiogro, como gigante), de la lista que se le pase.
 */
function cuentaComoDeRaciales(raciales: unknown, catalogo: 'raza' | 'tipo_criatura'): (ClaveEntidadPrerrequisito | null)[] {
    return filasDeCuentaComo(raciales)
        .filter((c) => c?.Catalogo === catalogo)
        .map((c) => crearClave(c?.Id, c?.Nombre));
}

/** Los subtipos de las razas como las que cuenta por sus rasgos (el enano de Midgard: el de los enanos), como la API. */
function subtiposDeCuentaComo(raciales: unknown): (ClaveEntidadPrerrequisito | null)[] {
    return filasDeCuentaComo(raciales)
        .flatMap((c) => toArray<any>(c?.Subtipos))
        .map((s) => crearClave(s?.Id, s?.Nombre));
}

/** Lo que necesita la identidad para los subtipos que incluye un tipo (C24): el catálogo y el tipo de ahora. */
export interface OpcionesIdentidadPrerrequisitos {
    /** El catálogo de subtipos, con su `Incluido_en_tipo`. */
    catalogoSubtipos?: readonly SubtipoResumen[] | null;
    /** El tipo del personaje con sus plantillas (el semidragón: dragón), además de los de sus razas: cuenta en `tiposCriatura`. */
    tipoActual?: { Id?: unknown; Nombre?: unknown; } | null;
}

/**
 * La identidad del personaje para los prerrequisitos de dotes, clases, plantillas y rasgos: su raza y su raza base (una
 * mutada cuenta como su raza original), sus tipos de criatura, sus subtipos y lo que cuenta como por sus rasgos
 * (`Cuenta_como`, de los rasgos de su raza o de `raciales` si se pasan: los que tiene ya). Con el catálogo de subtipos
 * (`opciones`), cuenta también como si tuviera los que incluyen sus tipos y el de ahora (C24: el dragón cumple lo que
 * pide la sangre dracónica; *Races of the Dragon*, pág. 4).
 */
export function buildIdentidadPrerrequisitos(
    razaEfectiva: Partial<Raza> | null | undefined,
    razaBase: Partial<Raza> | null | undefined,
    subtiposActuales?: SubtipoRef[] | null,
    raciales?: unknown[] | null,
    opciones: OpcionesIdentidadPrerrequisitos = {},
): IdentidadPrerrequisitos {
    const rasgos = raciales ?? (razaEfectiva as any)?.Raciales;
    const tipoRazaEfectiva = extraerTipoCriatura(razaEfectiva);
    const tipoRazaBase = extraerTipoCriatura(razaBase);

    const subtiposRazaEfectiva = toArray<SubtipoRef>((razaEfectiva as any)?.Subtipos);
    const subtiposRazaBase = toArray<SubtipoRef>((razaBase as any)?.Subtipos);
    const subtiposDerivados = toArray<SubtipoRef>(subtiposActuales);
    // Con el tipo de ahora, el que le dan sus plantillas (el semidragón: dragón), como la API
    // (`utils/niveles_sustitucion`, el tipo de la ficha).
    const tiposCriatura = dedupeClaves([
        crearClave(opciones.tipoActual?.Id, opciones.tipoActual?.Nombre),
        crearClave(tipoRazaEfectiva?.Id, tipoRazaEfectiva?.Nombre),
        crearClave(tipoRazaBase?.Id, tipoRazaBase?.Nombre),
        ...cuentaComoDeRaciales(rasgos, 'tipo_criatura'),
    ]);
    const subtiposPorSuTipo = subtiposQueIncluyeElTipo(opciones.catalogoSubtipos, extraerIdsPositivos(tiposCriatura));
    const tipoAhora = crearClave(opciones.tipoActual?.Id, opciones.tipoActual?.Nombre)
        ?? crearClave(tipoRazaEfectiva?.Id, tipoRazaEfectiva?.Nombre);
    const tiposEfectivos = dedupeClaves([tipoAhora, ...cuentaComoDeRaciales(rasgos, 'tipo_criatura')]);

    return {
        razas: dedupeClaves([
            crearClave((razaEfectiva as any)?.Id, (razaEfectiva as any)?.Nombre),
            crearClave((razaBase as any)?.Id, (razaBase as any)?.Nombre),
            ...cuentaComoDeRaciales(rasgos, 'raza'),
        ]),
        tiposCriatura,
        tiposEfectivos,
        subtipos: dedupeClaves([
            ...subtiposRazaEfectiva.map((s) => crearClave((s as any)?.Id, (s as any)?.Nombre)),
            ...subtiposRazaBase.map((s) => crearClave((s as any)?.Id, (s as any)?.Nombre)),
            ...subtiposDerivados.map((s) => crearClave((s as any)?.Id, (s as any)?.Nombre)),
            ...subtiposDeCuentaComo(rasgos),
            ...subtiposPorSuTipo.map((s) => crearClave(s.Id, s.Nombre)),
        ]),
    };
}

export function coincideClaveEntidad(
    clave: ClaveEntidadPrerrequisito,
    requeridoId: number | null | undefined,
    requeridoNombre?: string | null,
): boolean {
    const reqId = toNumber(requeridoId);
    if (reqId > 0 && toNumber(clave.id) === reqId)
        return true;

    const reqNombre = normalizarTexto(`${requeridoNombre ?? ''}`);
    if (reqNombre.length < 1)
        return false;

    return normalizarTexto(clave.nombre) === reqNombre;
}

export function existeCoincidenciaClaveEntidad(
    claves: ClaveEntidadPrerrequisito[],
    requeridoId: number | null | undefined,
    requeridoNombre?: string | null,
): boolean {
    return (claves ?? []).some((clave) => coincideClaveEntidad(clave, requeridoId, requeridoNombre));
}

export function extraerIdsPositivos(claves: ClaveEntidadPrerrequisito[]): number[] {
    return dedupeClaves(claves)
        .map((clave) => toNumber(clave.id))
        .filter((id) => id > 0);
}
