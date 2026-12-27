import {
    Clase, ClaseConjuroRef, ClaseDoteNivel, ClaseEspecialNivel, ClaseNivelDetalle, SustitucionDetalle, SustitucionEspecialNivel,
    SustitucionNivel, SustitucionQuita, SustitucionRef,
} from 'src/app/interfaces/clase';
import { SustitucionMoldeado } from 'src/app/interfaces/incarnum';
import { unirLista } from 'src/app/components/detalles/ficha/ficha';
import { textoCdFusiones, textoNivelEntre } from 'src/app/components/detalles/ficha/incarnum';
import { textoAtaqueBase } from './ataque-base';
import { filaDeNivel } from './clase-niveles';
import { textoConSigno } from './equipo-texto';
import { ClaveEntidadPrerrequisito, IdentidadPrerrequisitos, existeCoincidenciaClaveEntidad } from './identidad-prerrequisitos';
import {
    AptitudParaPrerrequisitos, DeidadDelPersonaje, HabilidadParaPrerrequisitos, MotivosPrerrequisitos, compararActitud, compararAlineamientoBasico,
    compararDeidad, compararGenero, compararRangosHabilidad, compararSubtipo,
} from './prerrequisitos-evaluacion';
import { minusculaInicial } from './formato-registros';
import type { ManualesDeLaCampana } from './manuales-campana';
import { textoDelManual } from './manual-mapper';
import { mismoExtra, primerEntero, toInt } from './normalizacion';
import { nivelDeClaveConjuro } from './reglas-magia';

/**
 * Los niveles de sustitución (R8; contrato: catalogos.md y personajes.md, «Los niveles de sustitución»; dictamen del
 * máster de Rol, D1-D15). Un nivel de sustitución es un nivel de la clase que se toma en lugar del estándar: lo que da y lo
 * que quita de la tabla de la clase, su DG, sus puntos y sus habilidades de clase salen de los datos del juego
 * (`Clase.Sustituciones`); aquí, sin estado, lo que el motor necesita para calcularlo.
 */

/** Un nivel de clase tomado como nivel de sustitución: el nivel de la clase y el `Id` de su `SustitucionNivel`. */
export interface NivelSustitucionTomado {
    nivelClase: number;
    idNivelSustitucion: number;
}

/** Un nivel de un juego, con su juego. */
export interface NivelDeSustitucion {
    juego: SustitucionDetalle;
    nivel: SustitucionNivel;
}

/** Una opción del selector del nivel: el nivel del juego y lo que dicen sus requisitos. */
export type OpcionDeSustitucion = NivelDeSustitucion & EvaluacionRequisitosSustitucion;

const PREFIJO_ORIGEN = 'Sustitución ';

/** El origen de las habilidades de clase de un juego (`habilidadesDeClasePorOrigen` del motor). */
export function origenDeSustitucion(juego: SustitucionDetalle): string {
    return `${PREFIJO_ORIGEN}${toInt(juego?.Id)}`;
}

export function esOrigenDeSustitucion(origen: string): boolean {
    return origen.startsWith(PREFIJO_ORIGEN);
}

/** Los juegos de la clase (vacío si no tiene o si la caché es de antes de la versión 26). */
export function juegosDeLaClase(clase: Clase | null | undefined): SustitucionDetalle[] {
    return clase?.Sustituciones ?? [];
}

/** El nivel de sustitución con ese `Id` en los juegos de la clase, o `null`. */
export function nivelDeSustitucion(clase: Clase | null | undefined, idNivelSustitucion: unknown): NivelDeSustitucion | null {
    const id = toInt(idNivelSustitucion);
    if (id <= 0)
        return null;
    for (const juego of juegosDeLaClase(clase)) {
        const nivel = juego.Niveles.find((n) => n.Id === id);
        if (nivel)
            return { juego, nivel };
    }
    return null;
}

/** Los niveles de sustitución que se pueden tomar en ese nivel de la clase: uno por juego que lo tenga. */
export function opcionesDeSustitucion(clase: Clase | null | undefined, nivelClase: number): NivelDeSustitucion[] {
    return juegosDeLaClase(clase).flatMap((juego) => juego.Niveles
        .filter((nivel) => nivel.Nivel === toInt(nivelClase))
        .map((nivel) => ({ juego, nivel })));
}

/** Los niveles de sustitución de la clase en un orden de niveles (`Orden_niveles` o `niveles` de la API). */
export function sustitucionesDeLaClase(
    orden: ReadonlyArray<{ idClase?: unknown; nivelClase?: unknown; idNivelSustitucion?: unknown; }> | null | undefined,
    idClase: number,
): NivelSustitucionTomado[] {
    return (orden ?? [])
        .filter((n) => toInt(n?.idClase) === toInt(idClase) && toInt(n?.idNivelSustitucion) > 0)
        .map((n) => ({ nivelClase: toInt(n?.nivelClase), idNivelSustitucion: toInt(n?.idNivelSustitucion) }));
}

/** El nivel de sustitución de ese nivel de la clase entre los tomados, o `null` si es estándar. */
export function sustitucionDelNivel(clase: Clase | null | undefined, tomados: readonly NivelSustitucionTomado[], nivelClase: number): NivelDeSustitucion | null {
    const tomado = tomados.find((t) => t.nivelClase === toInt(nivelClase));
    const encontrado = tomado ? nivelDeSustitucion(clase, tomado.idNivelSustitucion) : null;
    return encontrado && encontrado.nivel.Nivel === toInt(nivelClase) ? encontrado : null;
}

/** Los tomados con su nivel del catálogo (sin los que no están en la caché o no cuadran con su nivel). */
function tomadosConDatos(clase: Clase | null | undefined, tomados: readonly NivelSustitucionTomado[]): NivelDeSustitucion[] {
    return tomados
        .map((t) => sustitucionDelNivel(clase, tomados, t.nivelClase))
        .filter((t): t is NivelDeSustitucion => !!t);
}

/** El nombre del DG de ese nivel (`Tipo_dado` del juego, o el de la clase). */
export function dadoDelNivel(clase: Clase | null | undefined, sustitucion: NivelDeSustitucion | null): string {
    return `${sustitucion?.juego.Tipo_dado?.Nombre ?? clase?.Tipo_dado?.Nombre ?? ''}`;
}

/** Los puntos de habilidad por nivel de ese nivel (los del juego, o los de la clase). */
export function puntosHabilidadDelNivel(clase: Clase | null | undefined, sustitucion: NivelDeSustitucion | null): number {
    return toInt(sustitucion?.juego.Puntos_habilidad?.Valor ?? clase?.Puntos_habilidad?.Valor);
}

/** Una habilidad del juego como las referencias de `Clase.Habilidades.Base` (`Id_habilidad`, `Habilidad`, `Id_extra`, `Extra`). */
export interface RefHabilidadDeSustitucion {
    Id_habilidad: number;
    Habilidad: string;
    Id_extra: number;
    Extra: string;
}

/** Las habilidades de clase que el juego añade y las que quita, como referencias de la tabla de la clase. */
export function habilidadesDelJuego(juego: SustitucionDetalle | null | undefined): { anade: RefHabilidadDeSustitucion[]; quita: RefHabilidadDeSustitucion[]; } {
    const ref = (h: SustitucionDetalle['Habilidades'][number]): RefHabilidadDeSustitucion => ({
        Id_habilidad: toInt(h.Habilidad?.Id),
        Habilidad: `${h.Habilidad?.Nombre ?? ''}`,
        Id_extra: h.Extra ? toInt(h.Extra.Id) : -1,
        Extra: h.Extra ? `${h.Extra.Nombre ?? ''}` : '',
    });
    const habilidades = juego?.Habilidades ?? [];
    return { anade: habilidades.filter((h) => !h.Quita).map(ref), quita: habilidades.filter((h) => h.Quita).map(ref) };
}

// --- La tabla de la clase con sus niveles de sustitución --------------------------------------------------------------

function esDeLaQuita(fila: ClaseEspecialNivel | ClaseDoteNivel, quita: SustitucionQuita, tipo: 'especial' | 'dote', conExtra = true): boolean {
    const id = tipo === 'especial'
        ? toInt(((fila as ClaseEspecialNivel).Especial as Record<string, any>)?.['Id'])
        : toInt(((fila as ClaseDoteNivel).Dote as any)?.Id);
    if (id <= 0 || id !== toInt(quita.Elemento?.Id))
        return false;
    return !conExtra || quita.Id_extra === null || mismoExtra(fila.Id_extra, quita.Id_extra);
}

function filasDe(detalle: ClaseNivelDetalle, tipo: 'especial' | 'dote'): (ClaseEspecialNivel | ClaseDoteNivel)[] {
    return tipo === 'especial' ? detalle.Especiales : detalle.Dotes;
}

function ponerFilas(detalle: ClaseNivelDetalle, tipo: 'especial' | 'dote', filas: (ClaseEspecialNivel | ClaseDoteNivel)[]): void {
    if (tipo === 'especial')
        detalle.Especiales = filas as ClaseEspecialNivel[];
    else
        detalle.Dotes = filas as ClaseDoteNivel[];
}

/** Suma `delta` a cada cifra de una casilla de la tabla (una salvación: «+2» con −1, «+1»). */
export function ajustarCifras(texto: string, delta: number): string {
    if (!delta)
        return texto;
    return `${texto ?? ''}`.replace(/[+\-−]?\d+/g, (cifra) => textoConSigno(Number(cifra.replace('−', '-')) + delta));
}

/**
 * El ataque base de una fila de la tabla con `delta` (los ajustes de los niveles de sustitución), con sus ataques
 * adicionales de nuevo (`textoAtaqueBase`: «+6/+1» con −1 es «+5», no «+5/+0»). Sin número, tal cual.
 */
export function ajustarAtaqueBase(texto: string, delta: number): string {
    const base = primerEntero(texto);
    return !delta || base === null ? texto : textoAtaqueBase(base + delta);
}

/** Resta `cantidad` a la casilla de nivel de conjuro `nivelConjuro` (sin bajar de 0; -1, sin acceso, se queda). */
function restarConjuros(mapa: Record<string, number>, nivelConjuro: number | null, cantidad: number): Record<string, number> {
    const copia = { ...(mapa ?? {}) };
    Object.keys(copia).forEach((clave) => {
        if (nivelConjuro !== null && nivelDeClaveConjuro(clave) === nivelConjuro && copia[clave] > 0)
            copia[clave] = Math.max(0, copia[clave] - cantidad);
    });
    return copia;
}

/** Si la quita toca ese nivel de la clase: en el suyo (`nivel`, `aplaza`, `retrasa`) o desde el suyo (`desde`). */
function quitaEnElNivel(quita: SustitucionQuita, nivelTomado: number, nivelClase: number): boolean {
    return quita.Alcance === 'desde' ? nivelClase >= nivelTomado : nivelClase === nivelTomado;
}

function aplicarQuitaDeFilas(clase: Clase, detalle: ClaseNivelDetalle, nivelClase: number, nivelTomado: number, quita: SustitucionQuita,
    tipo: 'especial' | 'dote'): void {
    const filas = filasDe(detalle, tipo);
    if (quita.Alcance === 'retrasa') {
        // Las filas de la aptitud desde el nivel en que se toma, en orden: la primera se pierde y cada una da el extra de la
        // anterior (el sentido de las trampas, «menos 1»).
        const deLaAptitud = (clase.Desglose_niveles ?? [])
            .filter((n) => toInt(n.Nivel) >= nivelTomado)
            .sort((a, b) => toInt(a.Nivel) - toInt(b.Nivel))
            .flatMap((n) => filasDe(n, tipo).filter((f) => esDeLaQuita(f, quita, tipo, false)).map((f) => ({ nivel: toInt(n.Nivel), fila: f })));
        const indice = deLaAptitud.findIndex((f) => f.nivel === nivelClase);
        if (indice < 0)
            return;
        if (indice === 0) {
            ponerFilas(detalle, tipo, filas.filter((f) => !esDeLaQuita(f, quita, tipo, false)));
            return;
        }
        const anterior = deLaAptitud[indice - 1].fila;
        ponerFilas(detalle, tipo, filas.map((f) => esDeLaQuita(f, quita, tipo, false)
            ? { ...f, Id_extra: anterior.Id_extra, Extra: anterior.Extra, Extra_comodin: anterior.Extra_comodin ?? null }
            : f));
        return;
    }
    if (quita.Alcance === 'aplaza' && toInt(quita.Aplaza_a_nivel) === nivelClase && nivelClase !== nivelTomado) {
        // La aptitud del nivel en que se toma pasa a este (el tercer enemigo predilecto del explorador elfo, a 15.º).
        const original = filaDeNivel(clase, nivelTomado);
        const movidas = original ? filasDe(original, tipo).filter((f) => esDeLaQuita(f, quita, tipo)).map((f) => ({ ...f, Nivel: nivelClase })) : [];
        ponerFilas(detalle, tipo, [...filas, ...movidas]);
        return;
    }
    if (!quitaEnElNivel(quita, nivelTomado, nivelClase))
        return;
    // Con `Sustituto` (solo `desde` en una aptitud), cada fila quitada pasa a ser esa aptitud con el mismo extra: los usos
    // de más de la furia llegan como Furia de la montaña. La de su propio nivel se quita sin más: ese nivel da la suya.
    const sustituto = conSustituto(quita, tipo) ? quita.Sustituto! : null;
    ponerFilas(detalle, tipo, filas.flatMap((f) => {
        if (!esDeLaQuita(f, quita, tipo))
            return [f];
        if (!sustituto || nivelClase === nivelTomado)
            return [];
        return [{ ...f, Especial: especialSustituto(clase, sustituto, (f as ClaseEspecialNivel).Especial), Sustituida: true } as ClaseEspecialNivel];
    }));
}

/** Una quita `desde` de una aptitud con su `Sustituto`: se aplica después de las demás (`detalleConSustituciones`). */
function conSustituto(quita: SustitucionQuita, tipo: 'especial' | 'dote'): boolean {
    return quita.Alcance === 'desde' && tipo === 'especial' && toInt(quita.Sustituto?.Id) > 0;
}

/**
 * El `Especial` entero de la aptitud sustituta, del nivel de sustitución de la clase que la da (con sus marcas, como
 * `Otorga_enemigo_predilecto` y `Enemigos_predilectos`); si ninguno la da, el de la fila quitada con su id y su nombre.
 */
function especialSustituto(clase: Clase, sustituto: { Id: number; Nombre: string; }, original: Record<string, any> | undefined): Record<string, any> {
    const id = toInt(sustituto.Id);
    const delJuego = juegosDeLaClase(clase)
        .flatMap((juego) => juego.Niveles ?? [])
        .flatMap((nivel) => nivel.Especiales ?? [])
        .map((e) => e.Especial as Record<string, any>)
        .find((e) => toInt(e?.['Id']) === id);
    return delJuego ? { ...delJuego } : { ...(original ?? {}), Id: id, Nombre: `${sustituto.Nombre ?? ''}` };
}

/**
 * La fila de la tabla de la clase de ese nivel con los niveles de sustitución que tiene de la clase (`tomados`, también el
 * que toma ahora): sin lo que quita cada uno (con su `Alcance`), con lo que da el suyo (`Especiales` y `Dotes`) y con los
 * ajustes de ataque base y salvaciones de los tomados hasta ese nivel. `null` si la clase no tiene ese nivel. Sin
 * niveles de sustitución, la fila de la tabla tal cual (una copia).
 */
export function detalleConSustituciones(clase: Clase, nivelClase: number, tomados: readonly NivelSustitucionTomado[]): ClaseNivelDetalle | null {
    const nivel = Math.max(1, toInt(nivelClase));
    const base = filaDeNivel(clase, nivel);
    if (!base)
        return null;
    const conDatos = tomadosConDatos(clase, tomados);
    if (conDatos.length < 1)
        return base;
    const detalle: ClaseNivelDetalle = {
        ...base,
        Salvaciones: { ...base.Salvaciones },
        Conjuros_diarios: { ...(base.Conjuros_diarios ?? {}) },
        Conjuros_conocidos_nivel_a_nivel: { ...(base.Conjuros_conocidos_nivel_a_nivel ?? {}) },
        Especiales: [...(base.Especiales ?? [])],
        Dotes: [...(base.Dotes ?? [])],
    };
    const ajustes = { Ataque_base: 0, Fortaleza: 0, Reflejos: 0, Voluntad: 0 };
    conDatos.sort((a, b) => a.nivel.Nivel - b.nivel.Nivel);
    // La quita `desde` con su `Sustituto`, después de las demás (como la API, `utils/niveles_sustitucion.py`): una fila que
    // quita otra (`nivel`, `retrasa`) ya no se sustituye. El explorador elfo: Corazón firme quita la de 10.º y las demás
    // pasan a ser la suya.
    conDatos.forEach(({ nivel: tomado }) => tomado.Quita
        .filter((quita) => (quita.Tipo === 'especial' || quita.Tipo === 'dote') && !conSustituto(quita, quita.Tipo))
        .forEach((quita) => aplicarQuitaDeFilas(clase, detalle, nivel, tomado.Nivel, quita, quita.Tipo as 'especial' | 'dote')));
    conDatos.forEach(({ nivel: tomado }) => tomado.Quita
        .filter((quita) => quita.Tipo === 'especial' && conSustituto(quita, quita.Tipo))
        .forEach((quita) => aplicarQuitaDeFilas(clase, detalle, nivel, tomado.Nivel, quita, 'especial')));
    conDatos.forEach(({ juego, nivel: tomado }) => {
        tomado.Quita.forEach((quita) => {
            const cantidad = Math.max(1, toInt(quita.Cantidad ?? 1));
            switch (quita.Tipo) {
                case 'conjuros_diarios':
                    if (quitaEnElNivel(quita, tomado.Nivel, nivel))
                        detalle.Conjuros_diarios = restarConjuros(detalle.Conjuros_diarios, quita.Nivel_conjuro, cantidad);
                    break;
                case 'conjuros_conocidos':
                    if (quitaEnElNivel(quita, tomado.Nivel, nivel)) {
                        if (quita.Nivel_conjuro === null)
                            detalle.Conjuros_conocidos_total = Math.max(0, toInt(detalle.Conjuros_conocidos_total) - cantidad);
                        else
                            detalle.Conjuros_conocidos_nivel_a_nivel = restarConjuros(detalle.Conjuros_conocidos_nivel_a_nivel, quita.Nivel_conjuro, cantidad);
                    }
                    break;
                // Las competencias, el libro, la escuela y los dominios no son de la fila: `competenciasQueQuita`,
                // `conjurosDelLibroQueQuita`, `quitaLaEscuela` y `dominiosDeLaSustitucion`.
            }
        });
        if (tomado.Nivel === nivel) {
            const delJuego = conDatos.filter((t) => t.juego.Id === juego.Id);
            const especiales = tomado.Especiales
                .filter((e) => !e.Por_nivel_del_juego || primerNivelQueLaDa(delJuego, e) === tomado.Nivel)
                .map((e) => e.Por_nivel_del_juego ? conValorPorNivelesDelJuego(e, delJuego.length) : e);
            detalle.Especiales = [...detalle.Especiales, ...especiales.map((e) => ({ ...e, Nivel: nivel }))];
            detalle.Dotes = [...detalle.Dotes, ...tomado.Dotes.map((d) => ({ ...d, Nivel: nivel }))];
        }
        if (tomado.Nivel <= nivel) {
            ajustes.Ataque_base += toInt(tomado.Ajustes?.Ataque_base);
            ajustes.Fortaleza += toInt(tomado.Ajustes?.Fortaleza);
            ajustes.Reflejos += toInt(tomado.Ajustes?.Reflejos);
            ajustes.Voluntad += toInt(tomado.Ajustes?.Voluntad);
        }
    });
    detalle.Ataque_base = ajustarAtaqueBase(detalle.Ataque_base, ajustes.Ataque_base);
    detalle.Salvaciones = {
        Fortaleza: ajustarCifras(detalle.Salvaciones.Fortaleza, ajustes.Fortaleza),
        Reflejos: ajustarCifras(detalle.Salvaciones.Reflejos, ajustes.Reflejos),
        Voluntad: ajustarCifras(detalle.Salvaciones.Voluntad, ajustes.Voluntad),
    };
    return detalle;
}

/** El nivel de clase del primer nivel del juego tomado que da esa aptitud (por su id). */
function primerNivelQueLaDa(delJuego: readonly NivelDeSustitucion[], especial: ClaseEspecialNivel): number {
    const id = toInt((especial.Especial as Record<string, any>)?.['Id']);
    return Math.min(...delJuego
        .filter((t) => t.nivel.Especiales.some((e) => toInt((e.Especial as Record<string, any>)?.['Id']) === id))
        .map((t) => t.nivel.Nivel));
}

/** Multiplica la primera cifra de un texto («+2» por 3, «+6»; «2/día», «6/día»); `null` si no tiene ninguna. */
export function multiplicarCifra(texto: string | null | undefined, veces: number): string | null {
    const limpio = `${texto ?? ''}`;
    const cifra = limpio.match(/[+\-−]?\d+/);
    if (!cifra)
        return null;
    const valor = Number(cifra[0].replace('−', '-')) * Math.max(1, toInt(veces));
    const conSigno = /^[+\-−]/.test(cifra[0]) ? textoConSigno(valor) : `${valor}`;
    return limpio.replace(cifra[0], conSigno);
}

/**
 * Una aptitud con `Por_nivel_del_juego` con su valor por los `niveles` del juego que tiene (catalogos.md, «Los niveles de
 * sustitución»): el número de su extra («+2», Perspicacia arcana) o, sin él, lo que suma por sí misma (sus `Modificadores`
 * y los rangos de sus `Habilidades`). Con un nivel, tal cual.
 */
export function conValorPorNivelesDelJuego<T extends ClaseEspecialNivel>(especial: T, niveles: number): T {
    const veces = Math.max(1, toInt(niveles));
    if (veces === 1)
        return especial;
    const extra = multiplicarCifra(especial.Extra, veces);
    if (extra !== null)
        return { ...especial, Extra: extra };
    const datos = (especial.Especial as Record<string, any>) ?? {};
    const modificadores = Object.fromEntries(Object.entries(datos['Modificadores'] ?? {})
        .map(([clave, valor]) => [clave, typeof valor === 'number' ? valor * veces : valor]));
    const habilidades = (Array.isArray(datos['Habilidades']) ? datos['Habilidades'] : [])
        .map((h: Record<string, any>) => ({ ...h, Rangos: toInt(h?.['Rangos']) * veces }));
    return { ...especial, Especial: { ...datos, Modificadores: modificadores, Habilidades: habilidades } };
}

/**
 * Las aptitudes de los niveles de sustitución que tiene de la clase, con el valor de las de `Por_nivel_del_juego` por los
 * niveles del juego que tiene: lo que el motor suma de ellas al recalcular (sus `Modificadores`, sus habilidades y su
 * armadura natural), como las de la tabla de la clase.
 */
export function especialesDeSusSustituciones(clase: Clase | null | undefined, tomados: readonly NivelSustitucionTomado[]): SustitucionEspecialNivel[] {
    const conDatos = tomadosConDatos(clase, tomados);
    return conDatos.flatMap(({ juego, nivel }) => {
        const delJuego = conDatos.filter((t) => t.juego.Id === juego.Id);
        return nivel.Especiales
            .filter((e) => !e.Por_nivel_del_juego || primerNivelQueLaDa(delJuego, e) === nivel.Nivel)
            .map((e) => e.Por_nivel_del_juego ? conValorPorNivelesDelJuego(e, delJuego.length) : e);
    });
}

/**
 * El moldeado que dan a la clase sus niveles de sustitución (el monje skarn de 10.º: la lista del nacido del alma), con el
 * nivel de la clase en que se tomó el primero que lo da, o `null` si ninguno lo da.
 */
export function moldeadoDeSusSustituciones(
    clase: Clase | null | undefined, tomados: readonly NivelSustitucionTomado[],
): { moldeado: SustitucionMoldeado; nivel: number; } | null {
    const conMoldeado = tomadosConDatos(clase, tomados)
        .filter(({ nivel }) => !!nivel.Moldeado)
        .sort((a, b) => a.nivel.Nivel - b.nivel.Nivel);
    return conMoldeado.length > 0 ? { moldeado: conMoldeado[0].nivel.Moldeado!, nivel: conMoldeado[0].nivel.Nivel } : null;
}

/** Los tipos de quita que no son de una fila de la tabla: las competencias de la clase. */
const QUITA_DE_COMPETENCIA: Record<keyof Clase['Competencias'], string> = {
    Armas: 'competencia_arma',
    Armaduras: 'competencia_armadura',
    Grupos_arma: 'competencia_grupo_arma',
    Grupos_armadura: 'competencia_grupo_armadura',
};

/**
 * Las competencias de la clase (`Competencias[fuente]`) que no gana por sus niveles de sustitución (`competencia_*`): sus
 * ids. Una que le dé otra fuente la conserva (quien llama solo las quita de las de esta clase).
 */
export function competenciasQueQuita(clase: Clase | null | undefined, tomados: readonly NivelSustitucionTomado[],
    fuente: keyof Clase['Competencias']): Set<number> {
    const tipo = QUITA_DE_COMPETENCIA[fuente];
    return new Set(tomadosConDatos(clase, tomados)
        .flatMap(({ nivel }) => nivel.Quita.filter((q) => q.Tipo === tipo).map((q) => toInt(q.Elemento?.Id)))
        .filter((id) => id > 0));
}

/**
 * La lista de conjuros de la clase con sus niveles de sustitución hasta `nivelClase`: los que entran (al nivel de conjuro
 * del juego) y sin los que salen. `conocidos`, los que conoce sin elegirlos (los del nivel que toma ahora y los de antes).
 */
export function listadoConSustituciones(clase: Clase | null | undefined, listado: readonly ClaseConjuroRef[], tomados: readonly NivelSustitucionTomado[],
    nivelClase: number): ClaseConjuroRef[] {
    const cambios = cambiosDeLaListaDeConjuros(clase, tomados, nivelClase);
    if (cambios.size < 1)
        return [...listado];
    const entran: ClaseConjuroRef[] = Array.from(cambios.values()).filter((c): c is ClaseConjuroRef => !!c);
    return [...listado.filter((r) => !cambios.has(toInt(r.Id))), ...entran];
}

/**
 * Lo que cambian en la lista de la clase sus niveles de sustitución hasta `nivelClase`, por id de conjuro: el conjuro que
 * entra (con su nivel de conjuro) o `null` si sale. Mandan los de los niveles más altos.
 */
export function cambiosDeLaListaDeConjuros(clase: Clase | null | undefined, tomados: readonly NivelSustitucionTomado[],
    nivelClase = Number.MAX_SAFE_INTEGER): Map<number, ClaseConjuroRef | null> {
    const cambios = new Map<number, ClaseConjuroRef | null>();
    tomadosConDatos(clase, tomados)
        .filter(({ nivel }) => nivel.Nivel <= toInt(nivelClase))
        .sort((a, b) => a.nivel.Nivel - b.nivel.Nivel)
        .forEach(({ nivel }) => nivel.Conjuros.forEach((c) => {
            const id = toInt(c.Conjuro?.Id);
            if (id > 0)
                cambios.set(id, c.Quita ? null : { Id: id, Nombre: `${c.Conjuro?.Nombre ?? ''}`, Nivel: toInt(c.Nivel), Espontaneo: false });
        }));
    return cambios;
}

/** Los conjuros que conoce sin elegirlos por el nivel de sustitución que toma (`Conocido`). */
export function conjurosConocidosDelNivel(sustitucion: NivelDeSustitucion | null): ClaseConjuroRef[] {
    return (sustitucion?.nivel.Conjuros ?? [])
        .filter((c) => !c.Quita && c.Conocido && toInt(c.Conjuro?.Id) > 0)
        .map((c) => ({ Id: toInt(c.Conjuro.Id), Nombre: `${c.Conjuro.Nombre ?? ''}`, Nivel: toInt(c.Nivel), Espontaneo: false }));
}

/**
 * Los conjuros gratis del libro que no gana en ese nivel (`libro_por_nivel`: el ilusionista gnomo de 5.º y 10.º, el mago
 * planario de 10.º): la suma de sus `Cantidad`. Se restan de los que añade al libro al tomar el nivel (`Libro.Por_nivel`).
 */
export function conjurosDelLibroQueQuita(sustitucion: NivelDeSustitucion | null): number {
    return (sustitucion?.nivel.Quita ?? []).filter((q) => q.Tipo === 'libro_por_nivel')
        .reduce((total, q) => total + Math.max(0, toInt(q.Cantidad ?? 0)), 0);
}

/**
 * Si sus niveles de sustitución hasta `nivelClase` le quitan la especialización en una escuela (`escuela`: el mago elfo y
 * el replicante de 1.er nivel). Con `desde`, para el resto de su carrera; con `nivel`, solo si es ese nivel.
 */
export function quitaLaEscuela(clase: Clase | null | undefined, tomados: readonly NivelSustitucionTomado[], nivelClase: number): boolean {
    return tomadosConDatos(clase, tomados).some(({ nivel }) => nivel.Quita.some((q) => q.Tipo === 'escuela'
        && (q.Alcance === 'desde' ? nivel.Nivel <= toInt(nivelClase) : nivel.Nivel === toInt(nivelClase))));
}

/**
 * Si el nivel le quita los dominios de la clase (`dominios`: el clérigo planario de 7.º) y, si es así, entre cuáles elige
 * el que los sustituye (`Dominios`; vacía, sin ninguno). `null` si no los quita.
 */
export function dominiosDeLaSustitucion(sustitucion: NivelDeSustitucion | null): SustitucionRef[] | null {
    if (!(sustitucion?.nivel.Quita ?? []).some((q) => q.Tipo === 'dominios'))
        return null;
    return (sustitucion?.nivel.Dominios ?? []).filter((d) => toInt(d?.Id) > 0);
}

/** Por qué no se puede tomar un nivel que quita los dominios de la clase y no deja ninguno entre los que elegir. */
export const MOTIVO_SUSTITUCION_SIN_DOMINIOS = 'quita los dominios de la clase y no da ninguno que pueda elegir en su lugar';

// --- Los requisitos -----------------------------------------------------------------------------------------------------

/** Lo que hace falta saber del personaje para los requisitos de un juego, al tomar el nivel. */
export interface ContextoRequisitosSustitucion {
    /** Su raza, su raza base y por la que se le considera, sus tipos y sus subtipos (`buildIdentidadPrerrequisitos`). */
    identidad: IdentidadPrerrequisitos;
    /** El alineamiento básico (1-9). */
    alineamientoBasicoId: number;
    genero: string;
    deidad: DeidadDelPersonaje | null;
    habilidades: HabilidadParaPrerrequisitos[];
    /** Los tipos de sus dotes (para `tipo_dote`). */
    tiposDeDote: ClaveEntidadPrerrequisito[];
    /** La escuela de la que es especialista, o `null`. */
    escuelaEspecialista: ClaveEntidadPrerrequisito | null;
    /** Sus dominios (para `dominio`: el clérigo raptorán, Aire o Cielo; B2 (1b)). Sin el dato, ninguno. */
    dominios?: ClaveEntidadPrerrequisito[];
    /**
     * Sus aptitudes con su extra y con las que cumplen como otras (para `clase_especial`: el 9.º nivel del Bastón Púrpura,
     * con la expulsión de energía positiva; tanda 11, E6). Sin el dato, no se puede comprobar.
     */
    aptitudes?: AptitudParaPrerrequisitos[];
}

/**
 * El aviso de un requisito de dominio cuando aún no tiene ninguno (el 1.er nivel de clérigo, que los elige después): se
 * deja elegir y la API lo comprueba al guardar con los que elija.
 */
export const AVISO_DOMINIO_POR_ELEGIR = 'hace falta entre los dominios que elijas';

export interface EvaluacionRequisitosSustitucion {
    /** Se puede tomar: cumple todo lo que se puede comprobar. */
    cumple: boolean;
    /** «No cumple: …» de cada requisito o grupo que no cumple, y lo que no se ha podido comprobar por falta de datos. */
    motivos: string[];
    /** Lo mismo sin «No cumple:»: la frase de cada requisito o grupo que no cumple, y lo que no se ha podido comprobar. */
    faltan: string[];
    /** Lo que nadie puede comprobar (D6): se deja elegir con el aviso. */
    avisos: string[];
}

/** El aviso de un requisito que la web no puede comprobar (D6): se deja elegir y no vuelve homebrew la ficha. */
export const AVISO_NO_VERIFICABLE = 'La web no puede comprobar este requisito';

/**
 * Los requisitos del juego para tomar el nivel `nivelClase` (los de todo el juego y los de ese nivel), con lo que tiene el
 * personaje **ahora** (D3: no se vuelven a mirar después). Los grupos `Opcional` son alternativas: basta uno.
 */
export function evaluarRequisitosDeSustitucion(juego: SustitucionDetalle, nivelClase: number, ctx: ContextoRequisitosSustitucion): EvaluacionRequisitosSustitucion {
    const motivos = new MotivosPrerrequisitos();
    juego.Prerrequisitos
        .filter((p) => p.Nivel === null || p.Nivel === toInt(nivelClase))
        .forEach((p) => {
            const e = p.Elemento;
            const base = { grupoOpcional: Math.max(0, toInt(p.Opcional)), frase: p.Frase, clave: p.Tipo, razonUnknown: `No se ha podido comprobar: ${p.Frase}` };
            const registrar = (evaluable: boolean, cumple: boolean) => motivos.registrar({ ...base, evaluable, cumple });
            switch (p.Tipo) {
                case 'raza':
                    registrar(!!e, !!e && existeCoincidenciaClaveEntidad(ctx.identidad.razas, e.Id, e.Nombre));
                    break;
                case 'subtipo': {
                    const r = compararSubtipo({ Id: e?.Id, Nombre: e?.Nombre }, ctx.identidad.subtipos, false);
                    registrar(r.evaluable, r.cumple);
                    break;
                }
                case 'tipo_criatura':
                    registrar(!!e, !!e && existeCoincidenciaClaveEntidad(ctx.identidad.tiposCriatura, e.Id, e.Nombre));
                    break;
                case 'tipo_criatura_prohibido':
                    registrar(!!e, !!e && !existeCoincidenciaClaveEntidad(ctx.identidad.tiposCriatura, e.Id, e.Nombre));
                    break;
                case 'alineamiento_requerido': {
                    const r = compararAlineamientoBasico(toInt(e?.Id), ctx.alineamientoBasicoId, false);
                    registrar(r.evaluable, r.cumple);
                    break;
                }
                case 'actitud_requerido': {
                    const r = compararActitud({ Id_actitud: e?.Id }, ctx.alineamientoBasicoId, false);
                    registrar(r.evaluable, r.cumple);
                    break;
                }
                case 'deidad': {
                    const r = compararDeidad({ Id_deidad: e?.Id, Deidad: e?.Nombre }, ctx.deidad);
                    registrar(r.evaluable, r.cumple);
                    break;
                }
                case 'deidad_arma_predilecta':
                    registrar(!!e, !!e && !!ctx.deidad && toInt(ctx.deidad.idArma) > 0 && toInt(ctx.deidad.idArma) === toInt(e.Id));
                    break;
                case 'genero': {
                    const r = compararGenero(e?.Nombre, ctx.genero);
                    registrar(r.evaluable, r.cumple);
                    break;
                }
                case 'habilidad': {
                    const r = compararRangosHabilidad({
                        Id_habilidad: e?.Id, Habilidad: e?.Nombre, Rangos: p.Cantidad ?? 0,
                        Extras: p.Extra && toInt(p.Extra.Id) > 0 ? [{ Id_extra: p.Extra.Id }] : [],
                    }, ctx.habilidades);
                    registrar(r.evaluable, r.cumple);
                    break;
                }
                case 'tipo_dote':
                    registrar(!!e, !!e && existeCoincidenciaClaveEntidad(ctx.tiposDeDote, e.Id, e.Nombre));
                    break;
                case 'escuela_especialista':
                    registrar(!!e, !!e && !!ctx.escuelaEspecialista && existeCoincidenciaClaveEntidad([ctx.escuelaEspecialista], e.Id, e.Nombre));
                    break;
                case 'dominio': {
                    const dominios = ctx.dominios ?? [];
                    if (dominios.length < 1) {
                        motivos.registrar({ ...base, evaluable: true, cumple: false, aviso: `${p.Frase}: ${AVISO_DOMINIO_POR_ELEGIR}.` });
                        break;
                    }
                    registrar(!!e, !!e && existeCoincidenciaClaveEntidad(dominios, e.Id, e.Nombre));
                    break;
                }
                case 'no_verificable':
                    motivos.registrar({ ...base, evaluable: true, cumple: false, aviso: `${p.Texto || p.Frase}: ${minusculaInicial(AVISO_NO_VERIFICABLE)}.` });
                    break;
                case 'clase_especial': {
                    // La aptitud, con el extra pedido si lo pide (la energía de la expulsión).
                    const idExtra = toInt(p.Extra?.Id);
                    registrar(!!e && !!ctx.aptitudes, !!e && (ctx.aptitudes ?? []).some((a) =>
                        existeCoincidenciaClaveEntidad([{ id: toInt(a.id), nombre: a.nombre }], e.Id, e.Nombre)
                        && (idExtra <= 0 || toInt(a.idExtra) === idExtra)));
                    break;
                }
                default:
                    registrar(false, false);
            }
        });
    motivos.cerrarGrupos();
    const fallos = Array.from(new Set([...motivos.fail, ...motivos.unknown]));
    return {
        cumple: fallos.length < 1, motivos: fallos, faltan: Array.from(new Set([...motivos.frasesFail, ...motivos.unknown])),
        avisos: Array.from(new Set(motivos.avisos)),
    };
}

// --- Los textos ---------------------------------------------------------------------------------------------------------

/** «1.º» de un nivel de clase. */
export function ordinalDeNivel(nivel: number): string {
    return `${toInt(nivel)}.º`;
}

/**
 * «1.er», «3.er», «2.º»: el ordinal de un nivel delante de «nivel», como la edición española («desde su 3.er nivel») y la
 * frase de la API (`prerrequisitos_frases.ordinal_de_nivel`).
 */
export function ordinalDelanteDeNivel(nivel: number): string {
    const n = toInt(nivel);
    return n === 1 || n === 3 ? `${n}.er` : `${n}.º`;
}

/**
 * Lo que va tras la clase en la ficha: «sustitución: guerrero enano 1.º y 2.º» (`PersonajeClase.nivelesSustitucion`); vacío
 * si no tiene ninguno. Varios juegos, separados por «;».
 */
export function textoNivelesSustitucion(niveles: ReadonlyArray<{ nivelClase: number; sustitucion: { id: number; nombre: string; }; }> | null | undefined): string {
    const porJuego = new Map<number, { nombre: string; niveles: number[]; }>();
    (niveles ?? []).forEach((n) => {
        const id = toInt(n?.sustitucion?.id);
        const actual = porJuego.get(id) ?? { nombre: `${n?.sustitucion?.nombre ?? ''}`.trim(), niveles: [] };
        actual.niveles.push(toInt(n?.nivelClase));
        porJuego.set(id, actual);
    });
    const partes = Array.from(porJuego.values())
        .filter((j) => j.nombre.length > 0)
        .map((j) => `${minusculaInicial(j.nombre)} ${unirLista(j.niveles.sort((a, b) => a - b).map(ordinalDeNivel), 'y')}`);
    return partes.length > 0 ? `sustitución: ${partes.join('; ')}` : '';
}

/** La clave del nivel estándar en el selector del nivel. */
export const CLAVE_NIVEL_ESTANDAR = 'estandar';

/** Una opción del selector del nivel (la forma de `SelectorClaseOpcionalModalOpcion`). */
export interface OpcionDelSelectorDeNivel {
    clave: string;
    tipo: 'especial';
    etiqueta: string;
    nombre: string;
    extra: string;
    bloqueada?: boolean;
    motivo?: string;
}

/** El nombre de las quitas sin elemento ni cifra de la tabla, para el resumen del nivel. */
const NOMBRE_DE_QUITA: Record<string, string> = {
    libro_por_nivel: 'los conjuros gratis del libro',
    escuela: 'la especialización',
    dominios: 'los dominios',
};

/**
 * El selector del nivel `nivelClase` de la clase: el estándar (primero, por defecto) y uno por cada nivel de sustitución,
 * con lo que da y quita, el aviso de lo que la web no puede comprobar (D6) y, si no cumple sus requisitos, bloqueado con
 * el motivo. Con `manuales`, el máster ve marcado el de un manual que su campaña no admite.
 */
export function opcionesDelSelectorDeNivel(clase: Clase, nivelClase: number, opciones: readonly OpcionDeSustitucion[],
    manuales: ManualesDeLaCampana | null = null): OpcionDelSelectorDeNivel[] {
    return [
        { clave: CLAVE_NIVEL_ESTANDAR, tipo: 'especial', etiqueta: 'Estándar', nombre: `${clase.Nombre} ${toInt(nivelClase)} (nivel estándar)`, extra: '' },
        ...opciones.map((opcion) => {
            const extra = [
                resumenDelNivelDeSustitucion(opcion),
                ...opcion.avisos,
            ].filter((t) => t.length > 0).join(' ');
            return {
                clave: `sustitucion:${opcion.nivel.Id}`, tipo: 'especial' as const, etiqueta: manuales?.marca(opcion.juego) || 'Sustitución',
                nombre: nombreDeOpcionDeSustitucion(opcion), extra,
                ...(!opcion.cumple ? { bloqueada: true, motivo: opcion.motivos.join(' · ') } : {}),
            };
        }),
    ];
}

/** El id del nivel de sustitución de una clave del selector; `null` el estándar. */
export function idDeLaClaveDelSelector(clave: string | null | undefined): number | null {
    const encontrado = `${clave ?? ''}`.match(/^sustitucion:(\d+)$/);
    return encontrado ? toInt(encontrado[1]) : null;
}

/** El nombre de una opción del selector: «Guerrero enano, 1.º (nivel de sustitución)». */
export function nombreDeOpcionDeSustitucion(opcion: NivelDeSustitucion): string {
    return `${opcion.juego.Titulo} (${ordinalDeNivel(opcion.nivel.Nivel)})`;
}

/** Lo que cambia un nivel, en una línea para el selector: su descripción o lo que da y lo que quita. */
export function resumenDelNivelDeSustitucion(opcion: NivelDeSustitucion): string {
    const da = [
        ...opcion.nivel.Especiales.map((e) => `${(e.Especial as Record<string, any>)?.['Nombre'] ?? ''}`.trim()),
        ...opcion.nivel.Dotes.map((d) => `${(d.Dote as any)?.Nombre ?? ''}`.trim()),
    ].filter((t) => t.length > 0);
    const quita = opcion.nivel.Quita.map((q) => `${q.Elemento?.Nombre ?? ''}`.trim()).filter((t) => t.length > 0);
    const partes = [
        `${opcion.nivel.Descripcion ?? ''}`.trim(),
        opcion.juego.Tipo_dado?.Nombre ? `DG ${opcion.juego.Tipo_dado.Nombre}` : '',
        da.length > 0 ? `Gana: ${unirLista(da, 'y')}` : '',
        quita.length > 0 ? `En lugar de: ${unirLista(quita, 'y')}` : '',
    ].filter((t) => t.length > 0);
    return partes.join('. ');
}

// --- El detalle de la clase -------------------------------------------------------------------------------------------

/** Un juego en el detalle de la clase (la biblioteca): sus requisitos, lo que cambia y sus niveles. */
export interface VistaJuegoSustitucion {
    id: number;
    titulo: string;
    nombreOriginal: string | null;
    descripcion: string;
    manual: string;
    oficial: boolean;
    requisitos: string[];
    /** DG y puntos de habilidad, si son otros que los de la clase. */
    datos: string[];
    habilidadesAnade: string[];
    habilidadesQuita: string[];
    /** `moldeado`: el que da el nivel a una clase que no moldea (el monje skarn de 10.º), en una frase; vacío si no da. */
    niveles: Array<{ nivel: string; gana: string; enLugarDe: string; descripcion: string; moldeado: string; }>;
}

/**
 * «Moldea crisoles de almas de la lista de Nacido del alma: 1 a la vez (como mucho, su Constitución − 10) y 1 vínculo, en
 * Brazos; nivel de moldeador, la mitad de su nivel de clase; CD 10 + mod. de Sabiduría + esencia invertida».
 */
export function textoMoldeadoDeSustitucion(m: SustitucionMoldeado | null | undefined): string {
    if (!m)
        return '';
    const chakras = unirLista(m.Chakras.map((c) => c.Nombre), 'o');
    const cd = textoCdFusiones(m.Caracteristica_cd);
    return [
        `Moldea crisoles de almas de la lista de ${m.Lista.Nombre}: ${m.Fusiones} a la vez`
            + (m.Caracteristica_fusiones?.Nombre ? ` (como mucho, su ${m.Caracteristica_fusiones.Nombre} − 10)` : '')
            + (m.Vinculos > 0 ? ` y ${m.Vinculos} ${m.Vinculos === 1 ? 'vínculo' : 'vínculos'}${chakras ? `, en ${chakras}` : ''}` : ''),
        `nivel de moldeador, ${minusculaInicial(textoNivelEntre('su nivel de clase', m.Divisor_nivel_moldeador))}`,
        cd ? `CD ${cd}` : '',
        m.Esencia > 0 ? `${m.Esencia} de esencia` : '',
    ].filter((t) => t.length > 0).join('; ');
}

function nombreDeHabilidad(h: SustitucionDetalle['Habilidades'][number]): string {
    return `${h.Habilidad?.Nombre ?? ''}${h.Extra && `${h.Extra.Nombre ?? ''}`.trim() ? ` (${h.Extra.Nombre})` : ''}`.trim();
}

function textoDeQuita(q: SustitucionQuita): string {
    const nombre = `${q.Elemento?.Nombre ?? ''}`.trim()
        || (q.Tipo === 'conjuros_diarios' ? `${Math.max(1, toInt(q.Cantidad ?? 1))} conjuro${Math.max(1, toInt(q.Cantidad ?? 1)) > 1 ? 's' : ''} al día de nivel ${toInt(q.Nivel_conjuro)}`
            : q.Tipo === 'conjuros_conocidos' ? `${Math.max(1, toInt(q.Cantidad ?? 1))} conjuro${Math.max(1, toInt(q.Cantidad ?? 1)) > 1 ? 's' : ''} conocido${Math.max(1, toInt(q.Cantidad ?? 1)) > 1 ? 's' : ''}${q.Nivel_conjuro !== null ? ` de nivel ${toInt(q.Nivel_conjuro)}` : ''}`
                : NOMBRE_DE_QUITA[q.Tipo] ?? q.Tipo);
    const conExtra = `${nombre}${`${q.Extra ?? ''}`.trim() ? ` (${q.Extra})` : ''}`;
    switch (q.Alcance) {
        case 'desde': return `${conExtra}, desde este nivel${`${q.Sustituto?.Nombre ?? ''}`.trim() ? ` (pasa a ${q.Sustituto!.Nombre})` : ''}`;
        case 'retrasa': return `${conExtra}, un paso más tarde`;
        case 'aplaza': return `${conExtra}, que pasa al ${ordinalDeNivel(toInt(q.Aplaza_a_nivel))}`;
        default: return conExtra;
    }
}

/** Los juegos de la clase para su detalle, por nombre. */
export function vistaDeLosJuegos(clase: Clase | null | undefined): VistaJuegoSustitucion[] {
    return juegosDeLaClase(clase).map((juego) => ({
        id: juego.Id,
        titulo: juego.Titulo,
        nombreOriginal: juego.Nombre_original,
        descripcion: juego.Descripcion,
        manual: textoDelManual(juego.Manual),
        oficial: juego.Oficial,
        requisitos: juego.Prerrequisitos.map((p) => `${p.Frase}${p.Nivel !== null ? ` (solo en el ${ordinalDeNivel(p.Nivel)})` : ''}${p.Opcional > 0 ? ' (o una de las alternativas)' : ''}`),
        datos: [
            juego.Tipo_dado?.Nombre ? `Dado de golpe: ${juego.Tipo_dado.Nombre}` : '',
            juego.Puntos_habilidad ? `Puntos de habilidad: ${toInt(juego.Puntos_habilidad.Valor)} + mod. de Int por nivel` : '',
        ].filter((t) => t.length > 0),
        habilidadesAnade: juego.Habilidades.filter((h) => !h.Quita).map(nombreDeHabilidad),
        habilidadesQuita: juego.Habilidades.filter((h) => h.Quita).map(nombreDeHabilidad),
        niveles: juego.Niveles.map((n) => ({
            nivel: ordinalDeNivel(n.Nivel),
            gana: unirLista([
                ...n.Especiales.map((e) => `${(e.Especial as Record<string, any>)?.['Nombre'] ?? ''}`.trim()),
                ...n.Dotes.map((d) => `${(d.Dote as any)?.Nombre ?? ''}`.trim()),
                ...n.Conjuros.filter((c) => !c.Quita).map((c) => `${c.Conjuro.Nombre} (conjuro de nivel ${toInt(c.Nivel)}${c.Conocido ? ', conocido' : ''})`),
            ].filter((t) => t.length > 0), 'y'),
            enLugarDe: unirLista([
                ...n.Quita.map(textoDeQuita),
                ...n.Conjuros.filter((c) => c.Quita).map((c) => `${c.Conjuro.Nombre} (fuera de su lista)`),
            ].filter((t) => t.length > 0), 'y'),
            descripcion: `${n.Descripcion ?? ''}`.trim(),
            moldeado: textoMoldeadoDeSustitucion(n.Moldeado),
        })),
    }));
}

/**
 * La fila de la que una dote de un nivel de sustitución toma su extra (`Mismo_extra_que`: el aasimar encarnado, *Soltura con
 * un arma* con el arma de su *Competencia con arma marcial*; *Magia del incarnum*, pág. 42; tanda 8u): la de esa dote con
 * «Elegir» entre `filas` (las del mismo nivel), o `null` si no la tiene o esa no está.
 */
export function doteDeLaQueTomaElExtra(doteNivel: ClaseDoteNivel | null | undefined, filas: readonly ClaseDoteNivel[]): ClaseDoteNivel | null {
    const id = toInt(doteNivel?.Mismo_extra_que?.Id);
    if (id <= 0)
        return null;
    return filas.find((fila) => fila !== doteNivel && toInt(fila?.Dote?.Id) === id && fila?.Extra_comodin === 'elegir') ?? null;
}
