import { normalizarResistenciasEnergia } from './resistencias-energia';
import { camposDeEfectosEnergia } from './vulnerabilidades-energia';
import { datoDePreferencia } from 'src/app/services/utils/alineamiento-contrato';
import { Alineamiento } from "src/app/interfaces/alineamiento";
import { AptitudSortilega } from "src/app/interfaces/aptitud-sortilega";
import { DoteContextual } from "src/app/interfaces/dote-contextual";
import { IdiomaDetalle } from "src/app/interfaces/idioma";
import { RacialDetalle } from "src/app/interfaces/racial";
import {
    AvanceDgRaza, AvanceRaza, CambioMutacion, CategoriaEdadRaza, ClaveCaracteristicaRaza, EspecialSustituido, LanzamientoRaza, ListaLanzamientoRaza, ListasAElegirRaza, OpcionAvanceDg, PasoEdadRaza,
    PrerrequisitoMutacion, Raza, RazaHabilidades, RazaPrerrequisitos, ReferenciasEdicionRaza,
    SujetoPrerrequisitoMutacion
} from "src/app/interfaces/raza";
import { SubtipoRef } from "src/app/interfaces/subtipo";
import { toDoteContextualArray } from "./dote-mapper";
import { idNombres, normalizarTexto, toArray, toBoolean, toInt, toNullableText, toNumber, toNumberOrNull, idNombre, toText } from 'src/app/services/utils/normalizacion';
import { normalizeConjuroApi } from './conjuro-mapper';
import { leerComodin } from './comodin';
import { normalizeManualApi } from './manual-mapper';
import { camposDeEleccionRacial, camposEdadRacial, normalizarBonificadoresCondicionales, normalizarCuentaComo, normalizarProgresionRacial } from './racial-mapper';
import { parteCondicionalHabilidadRaza } from 'src/app/services/utils/habilidad-raza-condicional';
import { leerArmasNaturales } from './armas-naturales';
import { leerCosteAlAdquirir } from './coste-al-adquirir';
import { leerRangosDg } from './avance-dg';
import { leerCompetencias } from './competencias';
import { leerArmasComoTipo } from './competencias-armas';

function toStrictArray<T = any>(value: any): T[] {
    return Array.isArray(value) ? value : [];
}

/**
 * Las aptitudes de clase que sustituye una raza mutada (`Especiales_sustituidos`, desde el 2026-11-20): cada una con las
 * dos aptitudes con su id (`Especial` y `Especial_nuevo`). Por HTTP (`estricto`), solo un array; desde la caché `Razas`,
 * que hasta la 36 no lo trae, también el objeto de la RTDB (sin el campo, ninguna). Las que no tienen las dos, fuera.
 */
export function leerEspecialesSustituidos(raw: any, estricto: boolean): EspecialSustituido[] {
    const ref = (valor: any) => idNombre(valor) ?? { Id: 0, Nombre: '' };
    return (estricto ? toStrictArray(raw) : toArray(raw))
        .map((item: any) => ({ Especial: ref(item?.Especial), Especial_nuevo: ref(item?.Especial_nuevo) }))
        .filter((s) => s.Especial.Id > 0 && s.Especial_nuevo.Id > 0 && s.Especial.Id !== s.Especial_nuevo.Id);
}

function normalizeModificadoresApi(raw: any): Raza["Modificadores"] {
    return {
        Fuerza: toNumber(raw?.Fuerza),
        Destreza: toNumber(raw?.Destreza),
        Constitucion: toNumber(raw?.Constitucion),
        Inteligencia: toNumber(raw?.Inteligencia),
        Sabiduria: toNumber(raw?.Sabiduria),
        Carisma: toNumber(raw?.Carisma),
    };
}

function normalizeAlineamientoApi(raw: any): Alineamiento {
    return {
        Id: toNumber(raw?.Id),
        Basico: {
            Id_basico: toNumber(raw?.Basico?.Id_basico),
            Nombre: toText(raw?.Basico?.Nombre).trim(),
        },
        Ley: {
            Id_ley: toNumber(raw?.Ley?.Id_ley),
            Nombre: toText(raw?.Ley?.Nombre).trim(),
            ...datoDePreferencia(raw?.Ley),
        },
        Moral: {
            Id_moral: toNumber(raw?.Moral?.Id_moral),
            Nombre: toText(raw?.Moral?.Nombre).trim(),
            ...datoDePreferencia(raw?.Moral),
        },
        Prioridad: {
            Id_prioridad: toNumber(raw?.Prioridad?.Id_prioridad),
            Nombre: toText(raw?.Prioridad?.Nombre).trim(),
        },
        Descripcion: toText(raw?.Descripcion).trim(),
    };
}

/** Los sujetos de un prerrequisito de mutación (lo que no es uno de ellos se lee como `raza_base`). */
export const SUJETOS_MUTACION: SujetoPrerrequisitoMutacion[] = ['raza_base', 'personaje', 'creacion'];

/**
 * Lo que pide una raza mutada (`pr` de la API, `Prerrequisitos` de su caché): por la clave de su tipo, que es un dato
 * (fase 3 de las razas mutadas). Lo comparten la lectura HTTP y la de la caché, que tienen la misma forma.
 */
export function normalizarPrerrequisitosMutacion(raw: any): RazaPrerrequisitos {
    const salida: RazaPrerrequisitos = {};
    if (!raw || typeof raw !== 'object' || Array.isArray(raw))
        return salida;
    Object.keys(raw).forEach((clave) => {
        const items: PrerrequisitoMutacion[] = toStrictArray(raw[clave]).map((item: any) => ({
            Id: toNumber(item?.Id),
            Tipo: `${item?.Tipo ?? clave}`,
            Sujeto: SUJETOS_MUTACION.includes(item?.Sujeto) ? item.Sujeto : 'raza_base',
            Id_referencia: toNumberOrNull(item?.Id_referencia),
            Referencia: toNullableText(item?.Referencia),
            Clave_referencia: toNullableText(item?.Clave_referencia),
            Cantidad: toNumberOrNull(item?.Cantidad),
            Texto: toNullableText(item?.Texto),
            Opcional: toNumber(item?.Opcional),
            Frase: toText(item?.Frase),
        }));
        if (items.length > 0)
            salida[clave] = items;
    });
    return salida;
}

/** Lo que cambia una raza mutada de su raza base (`Cambios_mutacion`), igual en la API y en la caché. */
export function normalizarCambiosMutacion(raw: any): CambioMutacion[] {
    return toStrictArray(raw)
        .map((item: any): CambioMutacion => ({
            Campo: toText(item?.Campo),
            Nombre: toText(item?.Nombre),
            Operacion: toText(item?.Operacion),
            Valor: toNumberOrNull(item?.Valor),
            Elementos: toStrictArray(item?.Elementos).map((e: any) => ({ Id: toNumber(e?.Id), Nombre: toNullableText(e?.Nombre) })),
            Frase: toText(item?.Frase),
        }))
        .filter((cambio: CambioMutacion) => cambio.Campo.length > 0 && cambio.Operacion.length > 0);
}

function normalizeDgsAdicionalesApi(raw: any): Raza["Dgs_adicionales"] {
    return {
        Cantidad: toNumber(raw?.Cantidad),
        Dado: toText(raw?.Dado),
        Tipo_criatura: toText(raw?.Tipo_criatura),
        Ataque_base: toNumber(raw?.Ataque_base),
        Dotes_extra: toNumber(raw?.Dotes_extra),
        Puntos_habilidad: toNumber(raw?.Puntos_habilidad),
        Multiplicador_puntos_habilidad: toNumber(raw?.Multiplicador_puntos_habilidad),
        Fortaleza: toNumber(raw?.Fortaleza),
        Reflejos: toNumber(raw?.Reflejos),
        Voluntad: toNumber(raw?.Voluntad),
    };
}

function normalizeSubtiposApi(raw: any): SubtipoRef[] {
    const output: SubtipoRef[] = [];
    const seen = new Set<string>();

    toStrictArray(raw).forEach((item: any) => {
        const id = toNumber(item?.Id);
        const nombre = toText(item?.Nombre).trim();
        if (id <= 0 && nombre.length < 1)
            return;

        const key = id > 0 ? `id:${id}` : `name:${normalizarTexto(nombre)}`;
        if (seen.has(key))
            return;

        seen.add(key);
        output.push({
            Id: id > 0 ? id : 0,
            Nombre: nombre,
        });
    });

    return output;
}

function normalizePlantillasPorSubtipoApi(raw: any): Raza["Plantillas_por_subtipo"] {
    return toStrictArray(raw)
        .map((item: any) => {
            const subtipoRaw = item?.Subtipo ?? item?.subtipo;
            const subtipo = {
                Id: toNumber(subtipoRaw?.Id ?? subtipoRaw?.id),
                Nombre: toText(subtipoRaw?.Nombre ?? subtipoRaw?.nombre).trim(),
            };
            const plantillas = toStrictArray(item?.Plantillas ?? item?.plantillas)
                .map((plantilla: any) => ({
                    Id: toNumber(plantilla?.Id ?? plantilla?.id),
                    Nombre: toText(plantilla?.Nombre ?? plantilla?.nombre).trim(),
                    Descripcion: toText(plantilla?.Descripcion ?? plantilla?.descripcion).trim(),
                }))
                .filter((plantilla) => plantilla.Id > 0 || plantilla.Nombre.length > 0);
            return { Subtipo: subtipo, Plantillas: plantillas };
        })
        .filter((item) => (item.Subtipo.Id > 0 || item.Subtipo.Nombre.length > 0) && item.Plantillas.length > 0);
}

function normalizeIdiomasApi(raw: any): IdiomaDetalle[] {
    return toStrictArray(raw)
        .map((item: any) => ({
            Id: toNumber(item?.Id),
            Nombre: toText(item?.Nombre),
            Descripcion: toText(item?.Descripcion),
            Secreto: toBoolean(item?.Secreto),
            Oficial: toBoolean(item?.Oficial),
        }))
        .filter((item) => item.Nombre.trim().length > 0);
}

/** El nombre que se enseña de una raza sin clase predilecta (la API da `null`: su libro no le da una, como los dragones). */
export const SIN_CLASE_PREDILECTA = 'Ninguna';

/**
 * El nombre de la clase predilecta de la raza, o «Ninguna» si no tiene: la API y la caché dan `null` (o no lo dan) para
 * la fila de relleno «Ninguna», y entonces todas sus clases cuentan para la penalización de PX.
 */
export function textoClasePredilecta(valor: unknown): string {
    const nombre = toText(valor).trim();
    return nombre.length > 0 ? nombre : SIN_CLASE_PREDILECTA;
}

/** Los campos de la raza que usan las reglas de la creación, leídos igual en la API y en la caché. */
type CamposCreacionRaza = 'Dotes_adicionales' | 'Puntos_habilidad_extra_primer_nivel' | 'Puntos_habilidad_extra_por_nivel'
    | 'Cuadrupedo' | 'Manos' | 'Competencias' | 'Armas_como_tipo' | 'Idiomas_adicionales' | 'Idiomas_adicionales_cualquiera'
    | 'Id_clase_predilecta' | 'Clase_predilecta_comodin' | 'Edad_maxima_dados' | 'Edad_maxima_caras'
    | 'Edad_inicial_dados_1' | 'Edad_inicial_caras_1' | 'Edad_inicial_dados_2' | 'Edad_inicial_caras_2'
    | 'Edad_inicial_dados_3' | 'Edad_inicial_caras_3' | 'Vd' | 'Vd_mod_clases_pj' | 'Vd_mod_clases_pnj' | 'Clases_asociadas'
    | 'Clases_predilectas_extra' | 'Clases_multiclase_libre' | 'Armas_naturales' | 'Coste_al_adquirir' | 'Solo_pnj'
    | 'Monstruo' | 'Avance_dg' | 'Pg_adicionales' | 'Avance' | 'Dotes_epicas_desde_categoria' | 'Dotes_epicas_sin_nivel_epico'
    | 'Dotes_por_nivel_lanzador' | 'Grupos_raciales';

/**
 * Lo que la raza aporta a las reglas de la creación: su dote adicional y sus puntos de habilidad extra, si carga como un
 * cuadrúpedo, sus competencias y sus idiomas adicionales. Lo usan la lectura de la API y la de la caché (`Razas/{id}`),
 * que guardan estos campos con el mismo nombre: un campo nuevo de este tipo se añade solo aquí (y en `raza-mutacion.ts`
 * si la raza mutada lo cambia).
 */
export function normalizarCamposCreacionRaza(raw: any): Pick<Raza, CamposCreacionRaza> {
    const refs = (valor: any) => idNombres(valor, { filtro: 'conIdONombre' });
    return {
        Dotes_adicionales: toNumber(raw?.Dotes_adicionales),
        Puntos_habilidad_extra_primer_nivel: toNumber(raw?.Puntos_habilidad_extra_primer_nivel),
        Puntos_habilidad_extra_por_nivel: toNumber(raw?.Puntos_habilidad_extra_por_nivel),
        Cuadrupedo: toBoolean(raw?.Cuadrupedo),
        // Sus manos (N3); sin dato (cachés de antes), 2.
        Manos: raw?.Manos === null || raw?.Manos === undefined ? 2 : Math.max(0, toNumber(raw.Manos)),
        Competencias: leerCompetencias(raw?.Competencias, 'conIdONombre'),
        // Las armas que trata como de otro tipo (caché `razas` 50, tanda 8u); sin dato, ninguna.
        Armas_como_tipo: leerArmasComoTipo(raw?.Armas_como_tipo),
        Idiomas_adicionales: normalizeIdiomasApi(Array.isArray(raw?.Idiomas_adicionales) ? raw.Idiomas_adicionales : Object.values(raw?.Idiomas_adicionales ?? {})),
        Idiomas_adicionales_cualquiera: toBoolean(raw?.Idiomas_adicionales_cualquiera ?? true),
        // La clase predilecta por su id y su marca de comodín (la API y la caché, con el mismo nombre; en la caché, sin
        // comodín no está). Sin clase predilecta («Ninguna»: `null` en la API, sin el campo en la caché), 0 y sin comodín:
        // todas las clases cuentan para la penalización de PX. Y los dados de la edad máxima y de la inicial de cada grupo
        // de clases (0 y 0, sin dato) y lo del VD de un PNJ (`null`, sin dato).
        Id_clase_predilecta: toNumber(raw?.Id_clase_predilecta),
        Clase_predilecta_comodin: leerComodin(raw?.Clase_predilecta_comodin),
        Edad_maxima_dados: toNumber(raw?.Edad_maxima_dados),
        Edad_maxima_caras: toNumber(raw?.Edad_maxima_caras),
        Edad_inicial_dados_1: toNumber(raw?.Edad_inicial_dados_1),
        Edad_inicial_caras_1: toNumber(raw?.Edad_inicial_caras_1),
        Edad_inicial_dados_2: toNumber(raw?.Edad_inicial_dados_2),
        Edad_inicial_caras_2: toNumber(raw?.Edad_inicial_caras_2),
        Edad_inicial_dados_3: toNumber(raw?.Edad_inicial_dados_3),
        Edad_inicial_caras_3: toNumber(raw?.Edad_inicial_caras_3),
        Vd: toNumberOrNull(raw?.Vd),
        Vd_mod_clases_pj: toNumberOrNull(raw?.Vd_mod_clases_pj),
        Vd_mod_clases_pnj: toNumberOrNull(raw?.Vd_mod_clases_pnj),
        Clases_asociadas: refs(raw?.Clases_asociadas),
        // Las clases predilectas además de la principal y las de multiclase libre (desde el 2026-11-07, caché `razas` 26).
        Clases_predilectas_extra: refs(raw?.Clases_predilectas_extra),
        Clases_multiclase_libre: refs(raw?.Clases_multiclase_libre),
        // Las armas naturales como dato (desde el 2026-11-06), las mismas en la API y en la caché.
        Armas_naturales: leerArmasNaturales(raw?.Armas_naturales),
        // Lo que cuesta adquirir una raza mutada con el personaje ya creado (desde el 2026-11-19), como el de las plantillas.
        Coste_al_adquirir: leerCosteAlAdquirir(raw?.Coste_al_adquirir),
        // La raza de un monstruo (fase 5, tanda 3a; caché `razas` 38): si es solo de PNJ y su monstruo (sin él, `null`).
        Solo_pnj: toBoolean(raw?.Solo_pnj),
        Monstruo: idNombre(raw?.Monstruo, { filtro: 'conIdONombre' }),
        // El avance por DG de un PNJ (fase 5, tanda 5b; caché `razas` 41): lo que puede elegir, los PG adicionales de su
        // tipo por su tamaño y, en la raza avanzada, lo que ha avanzado.
        Avance_dg: leerAvanceDg(raw?.Avance_dg),
        Pg_adicionales: toNumber(raw?.Pg_adicionales),
        Avance: leerAvance(raw?.Avance),
        // Las dotes épicas sin nivel épico (reglas épicas, tanda 2; caché `razas` 43): desde esa categoría de edad (sin
        // ella, `null`) o siempre.
        Dotes_epicas_desde_categoria: idNombre(raw?.Dotes_epicas_desde_categoria, { filtro: 'conIdONombre' }),
        Dotes_epicas_sin_nivel_epico: toBoolean(raw?.Dotes_epicas_sin_nivel_epico),
        // La dote adicional por nivel de lanzador (los dragones épicos; reglas épicas, tanda 4, caché `razas` 44).
        Dotes_por_nivel_lanzador: toArray<any>(raw?.Dotes_por_nivel_lanzador)
            .map((fila) => ({
                Dote: idNombre(fila?.Dote, { filtro: 'conIdONombre' }) ?? { Id: 0, Nombre: '' },
                Desde: Math.max(0, toInt(fila?.Desde)),
                Cada: Math.max(1, toInt(fila?.Cada)),
            }))
            .filter((fila) => fila.Dote.Id > 0),
        // Los grupos de rasgos a elegir con más de una elección (el fey'ri, cuatro y como mucho una con asterisco; tanda 8y,
        // caché `razas` 53); sin dato, ninguno.
        Grupos_raciales: toArray<any>(raw?.Grupos_raciales)
            .map((g) => ({
                Grupo: toInt(g?.Grupo),
                Elecciones: Math.max(1, toInt(g?.Elecciones, 1)),
                Maximo_con_ajuste: g?.Maximo_con_ajuste === null || g?.Maximo_con_ajuste === undefined ? null : Math.max(0, toInt(g.Maximo_con_ajuste)),
            }))
            .filter((g) => g.Grupo > 0),
    };
}

function leerAvanceDg(raw: any): AvanceDgRaza | null {
    if (!raw || typeof raw !== 'object')
        return null;
    const opciones: OpcionAvanceDg[] = toArray(raw.Opciones)
        .map((o: any) => ({
            Dgs: toNumber(o?.Dgs),
            Tamano: idNombre(o?.Tamano, { filtro: 'conIdONombre' }),
            Vd: toNumberOrNull(o?.Vd),
            // Solo en `/sobre/{idBase}` (API 1.36.0): sin el dato, la admite.
            Admitida: o?.Admitida === undefined || o?.Admitida === null ? true : toBoolean(o.Admitida),
            Motivo: `${o?.Motivo ?? ''}`.trim() || null,
        }))
        .filter((o) => o.Dgs > 0)
        .sort((a, b) => a.Dgs - b.Dgs);
    if (opciones.length < 1)
        return null;
    return {
        Dgs_base: toNumber(raw.Dgs_base),
        Tamano_base: idNombre(raw.Tamano_base, { filtro: 'conIdONombre' }),
        Vd_base: toNumberOrNull(raw.Vd_base),
        Rangos_dg: leerRangosDg(raw.Rangos_dg),
        Opciones: opciones,
    };
}

function leerAvance(raw: any): AvanceRaza | null {
    if (!raw || typeof raw !== 'object' || toNumber(raw.Dgs) <= 0)
        return null;
    return {
        Dgs_base: toNumber(raw.Dgs_base),
        Dgs: toNumber(raw.Dgs),
        Dgs_anadidos: toNumber(raw.Dgs_anadidos),
        Pasos_tamano: toNumber(raw.Pasos_tamano),
        Tamano_base: idNombre(raw.Tamano_base, { filtro: 'conIdONombre' }),
        Vd_base: toNumberOrNull(raw.Vd_base),
        Vd_doblado: toBoolean(raw.Vd_doblado),
        Mejoras: toArray(raw.Mejoras).map(toNumber).filter((d) => d > 0),
        Caracteristicas: {
            Fuerza: toNumber(raw.Caracteristicas?.Fuerza),
            Destreza: toNumber(raw.Caracteristicas?.Destreza),
            Constitucion: toNumber(raw.Caracteristicas?.Constitucion),
        },
        Armadura_natural: toNumber(raw.Armadura_natural),
        Dotes_anadidas: toNumber(raw.Dotes_anadidas),
        Puntos_habilidad_por_dg: toNumber(raw.Puntos_habilidad_por_dg),
    };
}

function caracteristicasDeEdad(raw: any): Record<ClaveCaracteristicaRaza, number | null> {
    return {
        Fuerza: toNumberOrNull(raw?.Fuerza),
        Destreza: toNumberOrNull(raw?.Destreza),
        Constitucion: toNumberOrNull(raw?.Constitucion),
        Inteligencia: toNumberOrNull(raw?.Inteligencia),
        Sabiduria: toNumberOrNull(raw?.Sabiduria),
        Carisma: toNumberOrNull(raw?.Carisma),
    };
}

function categoriaEdad(raw: any): CategoriaEdadRaza {
    const tamano = raw?.Tamano && typeof raw.Tamano === 'object' ? raw.Tamano : null;
    return {
        Orden: toNumber(raw?.Orden),
        Categoria: idNombre(raw?.Categoria, { filtro: 'conIdONombre' }) ?? { Id: 0, Nombre: '' },
        Edad_desde: toNumber(raw?.Edad_desde),
        Edad_hasta: toNumberOrNull(raw?.Edad_hasta),
        Tamano: tamano,
        Espacio: toNumber(raw?.Espacio),
        Alcance: toNumber(raw?.Alcance),
        Dgs: toNumber(raw?.Dgs),
        Ajuste_nivel: toNumberOrNull(raw?.Ajuste_nivel),
        Vd: toNumberOrNull(raw?.Vd),
        Caracteristicas: caracteristicasDeEdad(raw?.Caracteristicas),
        Modificadores: caracteristicasDeEdad(raw?.Modificadores),
        Armadura_natural: toNumber(raw?.Armadura_natural),
        Velocidades: {
            Correr: toNumber(raw?.Velocidades?.Correr),
            Nadar: toNumber(raw?.Velocidades?.Nadar),
            Volar: toNumber(raw?.Velocidades?.Volar),
            Trepar: toNumber(raw?.Velocidades?.Trepar),
            Excavar: toNumber(raw?.Velocidades?.Excavar),
        },
        Maniobrabilidad: idNombre(raw?.Maniobrabilidad, { filtro: 'conIdONombre' }),
        Ataques_naturales: toNullableText(raw?.Ataques_naturales),
        Armas_naturales: leerArmasNaturales(raw?.Armas_naturales),
        Rd: toNullableText(raw?.Rd),
        Rc: toNullableText(raw?.Rc),
        Re: toNullableText(raw?.Re),
        Nivel_lanzamiento: toNumber(raw?.Nivel_lanzamiento),
        Nivel_lanzador_sortilegas: toNumber(raw?.Nivel_lanzador_sortilegas),
        Raciales: toArray(raw?.Raciales).map((racial: any) => ({
            Id: toNumber(racial?.Id),
            Nombre: toText(racial?.Nombre).trim(),
            Valor: toNullableText(racial?.Valor),
            Caracteristica_cd: idNombre(racial?.Caracteristica_cd, { filtro: 'conIdONombre' }),
            Cd_bonificador: toInt(racial?.Cd_bonificador),
        })).filter((racial) => racial.Nombre.length > 0),
        Sortilegas: toArray(raw?.Sortilegas).map((sortilega: any) => ({
            Conjuro: idNombre(sortilega?.Conjuro, { filtro: 'conIdONombre' }) ?? { Id: 0, Nombre: '' },
            Usos_diarios: toText(sortilega?.Usos_diarios).trim(),
            Descripcion: toText(sortilega?.Descripcion).trim(),
        })).filter((sortilega) => sortilega.Conjuro.Nombre.length > 0),
    };
}

function pasoEdad(raw: any): PasoEdadRaza {
    return {
        Id: toNumber(raw?.Id),
        Edad: toNumber(raw?.Edad),
        Categoria: idNombre(raw?.Categoria, { filtro: 'conIdONombre' }) ?? { Id: 0, Nombre: '' },
        Orden: toNumber(raw?.Orden),
        Dgs: toNumber(raw?.Dgs),
        Ajuste_nivel: toNumberOrNull(raw?.Ajuste_nivel),
        Armadura_natural: toNumber(raw?.Armadura_natural),
        Nep_base: toNumberOrNull(raw?.Nep_base),
        Jugable: toBoolean(raw?.Jugable),
        Vd: toNumberOrNull(raw?.Vd),
    };
}

/**
 * Las listas que se lanzan además con la clase del lanzamiento racial (`Lanzamiento.Listas` de la raza y `listas` del
 * `lanzamientoRacial` de la ficha, con la misma forma): `clase` o `dominio`, su id y su nombre.
 */
export function normalizarListasLanzamiento(raw: any): ListaLanzamientoRaza[] {
    return toArray(raw)
        .map((lista: any) => ({
            Tipo: (toText(lista?.Tipo).trim().toLowerCase() === 'dominio' ? 'dominio' : 'clase') as ListaLanzamientoRaza['Tipo'],
            Id: toNumber(lista?.Id),
            Nombre: toText(lista?.Nombre).trim(),
        }))
        .filter((lista) => lista.Id > 0 || lista.Nombre.length > 0);
}

function lanzamientoRaza(raw: any): LanzamientoRaza | null {
    const clase = idNombre(raw?.Clase, { filtro: 'conIdONombre' });
    if (!clase)
        return null;
    return {
        Clase: { ...clase, Con_dominios: raw?.Clase?.Con_dominios === true },
        Nivel: toNumber(raw?.Nivel),
        Listas: normalizarListasLanzamiento(raw?.Listas),
        Listas_a_elegir: listasAElegir(raw?.Listas_a_elegir),
    };
}

/** `Lanzamiento.Listas_a_elegir` de la raza (tandas 8o y 8p), o `null` sin cantidad o sin candidatas. */
function listasAElegir(raw: any): ListasAElegirRaza | null {
    const cantidad = toNumber(raw?.Cantidad);
    const listas = normalizarListasLanzamiento(raw?.Listas);
    return cantidad >= 1 && listas.length > 0 ? { Cantidad: cantidad, Listas: listas, De_la_deidad: raw?.De_la_deidad === true } : null;
}

/** Lo que una raza tiene por edades (dragones jugables). */
type CamposEdadRaza = 'Categorias_edad' | 'Pasos_edad' | 'Lanzamiento' | 'Paso_edad' | 'Categoria_edad';

/**
 * Las categorías de edad, los pasos y el lanzamiento racial de la raza (`docs/publica/DRAGONES_FRONT.md`), y, en la raza
 * resuelta a una edad (`GET /razas/{id}/pasos-edad/{idPaso}`), su paso y su categoría. La API y la caché (`Razas/{id}`,
 * versión 19) los guardan con el mismo nombre; en la caché, las listas pueden llegar como objetos.
 */
export function normalizarCamposEdadRaza(raw: any): Pick<Raza, CamposEdadRaza> {
    const paso = raw?.Paso_edad && typeof raw.Paso_edad === 'object' ? pasoEdad(raw.Paso_edad) : null;
    const categoria = raw?.Categoria_edad && typeof raw.Categoria_edad === 'object' ? categoriaEdad(raw.Categoria_edad) : null;
    return {
        Categorias_edad: toArray(raw?.Categorias_edad).map(categoriaEdad).sort((a, b) => a.Orden - b.Orden),
        Pasos_edad: toArray(raw?.Pasos_edad).map(pasoEdad).filter((p) => p.Id > 0).sort((a, b) => a.Edad - b.Edad),
        Lanzamiento: lanzamientoRaza(raw?.Lanzamiento),
        Paso_edad: paso,
        Categoria_edad: categoria,
    };
}

/**
 * Lo que necesita «Modificar raza» y el resto de la raza no da con su id (`Manual`, `Clase_predilecta` y `Dgs_raciales`
 * de `GET /razas/{id}`). Solo lo trae la API: sin ello (la caché), `null`.
 */
function referenciasEdicionRaza(raw: any): ReferenciasEdicionRaza | null {
    const manual = raw?.Manual;
    if (!manual || typeof manual !== 'object')
        return null;
    const dgs = raw?.Dgs_raciales;
    return {
        Manual: normalizeManualApi(manual),
        // `null`: sin clase predilecta («Ninguna»), que no es la 0 («Cualquiera»).
        Clase_predilecta: idNombre(raw?.Clase_predilecta, { filtro: 'conIdONombre' }),
        Dgs_raciales: {
            Cantidad: toNumber(dgs?.Cantidad),
            Id_dado: toNumber(dgs?.Id_dado),
            Id_tipo_criatura: toNumber(dgs?.Id_tipo_criatura),
            Ataque_base: toNumber(dgs?.Ataque_base),
            Fortaleza: toNumber(dgs?.Fortaleza),
            Reflejos: toNumber(dgs?.Reflejos),
            Voluntad: toNumber(dgs?.Voluntad),
            Dotes_extra: toNumber(dgs?.Dotes_extra),
            Puntos_habilidad: toNumber(dgs?.Puntos_habilidad),
            Multiplicador_puntos_habilidad: toNumber(dgs?.Multiplicador_puntos_habilidad),
        },
    };
}

/** Los textos de la raza: su descripción y, si la hemos traducido de un libro en inglés, su nombre original. */
type TextosRaza = 'Descripcion' | 'Nombre_original' | 'Traducido';

/**
 * La descripción, el nombre original y la marca de traducida de la raza. La API y la caché (`Razas/{id}`) los guardan con
 * el mismo nombre; en la caché, sin nombre original, la clave no está.
 */
export function normalizarTextosRaza(raw: any): Pick<Raza, TextosRaza> {
    return {
        Descripcion: toText(raw?.Descripcion).trim(),
        Nombre_original: toNullableText(raw?.Nombre_original),
        Traducido: toBoolean(raw?.Traducido),
    };
}

function normalizeHabilidadesApi(raw: any): RazaHabilidades {
    const base = toStrictArray(raw?.Base)
        .map((item: any) => ({
            Id_habilidad: toNumber(item?.Id_habilidad),
            Habilidad: toText(item?.Habilidad).trim(),
            Id_caracteristica: toNumber(item?.Id_caracteristica),
            Caracteristica: toText(item?.Caracteristica).trim(),
            Descripcion: toText(item?.Descripcion).trim(),
            Entrenada: toBoolean(item?.Entrenada),
            Id_extra: item?.Id_extra === undefined || item?.Id_extra === null || `${item?.Id_extra}`.trim() === "" ? -1 : toNumber(item?.Id_extra),
            Extra: toText(item?.Extra).trim(),
            Extra_comodin: leerComodin(item?.Extra_comodin),
            Cantidad: toNumber(item?.Cantidad),
            ...parteCondicionalHabilidadRaza(item),
            Varios: toText(item?.Varios).trim(),
            Soporta_extra: item?.Soporta_extra === undefined ? undefined : toBoolean(item?.Soporta_extra),
            Custom: toBoolean(item?.Custom),
            Clasea: toBoolean(item?.Clasea),
            Clase: toBoolean(item?.Clase),
            classSkill: toBoolean(item?.classSkill),
        }))
        .filter((item) => item.Id_habilidad > 0 || item.Habilidad.length > 0);

    const custom = toStrictArray(raw?.Custom)
        .map((item: any) => ({
            Id_habilidad: toNumber(item?.Id_habilidad),
            Habilidad: toText(item?.Habilidad).trim(),
            Id_caracteristica: toNumber(item?.Id_caracteristica),
            Caracteristica: toText(item?.Caracteristica).trim(),
            Id_extra: item?.Id_extra === undefined || item?.Id_extra === null || `${item?.Id_extra}`.trim() === "" ? -1 : toNumber(item?.Id_extra),
            Extra: toText(item?.Extra).trim(),
            Extra_comodin: leerComodin(item?.Extra_comodin),
            Cantidad: toNumber(item?.Cantidad),
            Soporta_extra
: item?.Soporta_extra === undefined ? undefined : toBoolean(item?.Soporta_extra),
            Custom: true,
            Clasea: toBoolean(item?.Clasea),
            Clase: toBoolean(item?.Clase),
            classSkill: toBoolean(item?.classSkill),
        }))
        .filter((item) => item.Id_habilidad > 0 || item.Habilidad.length > 0);

    return {
        Base: base,
        Custom: custom,
    };
}

function normalizeSortilegasApi(raw: any): AptitudSortilega[] {
    return toStrictArray(raw).map((item: any) => ({
        Conjuro: normalizeConjuroApi(item?.Conjuro),
        Nivel_lanzador: toNumber(item?.Nivel_lanzador),
        Usos_diarios: toText(item?.Usos_diarios),
        Descripcion: toText(item?.Descripcion),
        Dgs_necesarios: toNumber(item?.Dgs_necesarios),
        Origen: toText(item?.Origen),
    }));
}

function normalizeRacialesApi(raw: any): RacialDetalle[] {
    return toStrictArray(raw).map(normalizeRacialApi);
}

function normalizeRacialApi(item: any): RacialDetalle {
    return ({
        Id: toNumber(item?.Id),
        Nombre: toText(item?.Nombre),
        Descripcion: toText(item?.Descripcion),
        Oficial: item?.Oficial === undefined ? true : toBoolean(item?.Oficial),
        Origen: toText(item?.Origen).trim(),
        Opcional: toNumber(item?.Opcional),
        ...camposDeEleccionRacial(item),
        Dotes: toStrictArray(item?.Dotes).map((dote: any) => ({
            Id_dote: toNumber(dote?.Id_dote),
            Dote: toText(dote?.Dote),
            Id_extra: toNumber(dote?.Id_extra),
            Extra: toText(dote?.Extra),
        })),
        Habilidades: {
            Base: toStrictArray(item?.Habilidades?.Base),
            Custom: toStrictArray(item?.Habilidades?.Custom),
        },
        Caracteristicas: toStrictArray(item?.Caracteristicas),
        Salvaciones: toStrictArray(item?.Salvaciones),
        Sortilegas: toStrictArray(item?.Sortilegas).map((sortilega: any) => ({
            Conjuro: normalizeConjuroApi(sortilega?.Conjuro),
            Nivel_lanzador: toText(sortilega?.Nivel_lanzador),
            Usos_diarios: toText(sortilega?.Usos_diarios),
        })),
        Ataques: toStrictArray(item?.Ataques).map((ataque: any) => ({
            Descripcion: toText(ataque?.Descripcion),
        })),
        ...camposEdadRacial(item),
        Cuenta_como: normalizarCuentaComo(item?.Cuenta_como),
        Prerrequisitos_flags: {
            raza: toBoolean(item?.Prerrequisitos_flags?.raza),
            caracteristica_minima: toBoolean(item?.Prerrequisitos_flags?.caracteristica_minima),
        },
        Prerrequisitos: {
            raza: toStrictArray(item?.Prerrequisitos?.raza),
            caracteristica: toStrictArray(item?.Prerrequisitos?.caracteristica),
        },
        Progresion: normalizarProgresionRacial(item?.Progresion, normalizeRacialApi),
        Bonificadores_condicionales: normalizarBonificadoresCondicionales(toStrictArray(item?.Bonificadores_condicionales)),
        // Las resistencias a la energía que da el rasgo (tanda 8w).
        Resistencias_energia: normalizarResistenciasEnergia(item?.Resistencias_energia),
        // Las energías a las que hace vulnerable e inmune (tanda 8z).
        ...camposDeEfectosEnergia(item),
    });
}

export function normalizeRazaApi(raw: any): Raza {
    const dotesContextuales: DoteContextual[] = toDoteContextualArray(raw?.dotes);

    return {
        Id: toNumber(raw?.i),
        Nombre: toText(raw?.n),
        ...normalizarTextosRaza(raw),
        Modificadores: normalizeModificadoresApi(raw?.m),
        Alineamiento: normalizeAlineamientoApi(raw?.ali),
        Manual: toText(raw?.ma),
        Ajuste_nivel: toNumber(raw?.aju),
        Clase_predilecta: textoClasePredilecta(raw?.c),
        Oficial: toBoolean(raw?.o, true),
        Ataques_naturales: toText(raw?.an),
        Tamano: raw?.t ?? {} as any,
        Dgs_adicionales: normalizeDgsAdicionalesApi(raw?.dg),
        ...normalizarCamposCreacionRaza(raw),
        Reduccion_dano: toText(raw?.rd),
        Resistencia_magica: toText(raw?.rc),
        Resistencia_energia: toText(raw?.re),
        Resistencias_energia: normalizarResistenciasEnergia(raw?.Resistencias_energia),
        Heredada: toBoolean(raw?.he),
        Mutada: raw?.Mutada === true,
        Prerrequisitos: normalizarPrerrequisitosMutacion(raw?.pr),
        Cambios_mutacion: normalizarCambiosMutacion(raw?.Cambios_mutacion),
        Clase_de_monstruo: idNombre(raw?.Clase_de_monstruo, { filtro: 'conIdONombre' }),
        Especiales_sustituidos: leerEspecialesSustituidos(raw?.Especiales_sustituidos, true),
        Armadura_natural: toNumber(raw?.ant),
        Varios_armadura: toNumber(raw?.va),
        Correr: toNumber(raw?.co),
        Nadar: toNumber(raw?.na),
        Volar: toNumber(raw?.vo),
        Maniobrabilidad: raw?.man ?? {} as any,
        Trepar: toNumber(raw?.tr),
        Excavar: toNumber(raw?.ex),
        Altura_rango_inf: toNumber(raw?.ari),
        Altura_rango_sup: toNumber(raw?.ars),
        Peso_rango_inf: toNumber(raw?.pri),
        Peso_rango_sup: toNumber(raw?.prs),
        Edad_adulto: toNumber(raw?.ea),
        Edad_mediana: toNumber(raw?.em),
        Edad_viejo: toNumber(raw?.ev),
        Edad_venerable: toNumber(raw?.eve),
        Espacio: toNumber(raw?.esp),
        Alcance: toNumber(raw?.alc),
        Tipo_criatura: raw?.tc ?? {} as any,
        Subtipos: normalizeSubtiposApi(raw?.subtipos),
        Sortilegas: normalizeSortilegasApi(raw?.sor),
        Raciales: normalizeRacialesApi(raw?.rac),
        Habilidades: normalizeHabilidadesApi(raw?.Habilidades),
        DotesContextuales: dotesContextuales,
        Idiomas: normalizeIdiomasApi(raw?.Idiomas),
        Plantillas_por_subtipo: normalizePlantillasPorSubtipoApi(raw?.Plantillas_por_subtipo),
        ...normalizarCamposEdadRaza(raw),
        Edicion: referenciasEdicionRaza(raw),
    };
}
