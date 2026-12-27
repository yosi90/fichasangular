import { datoDePreferencia } from 'src/app/services/utils/alineamiento-contrato';
import { HttpClient } from "@angular/common/http";
import { Injectable } from "@angular/core";
import { Auth } from "@angular/fire/auth";
import { Database } from "@angular/fire/database";
import { Observable, Subject, firstValueFrom, map } from "rxjs";
import { environment } from "src/environments/environment";
import { Alineamiento } from "../interfaces/alineamiento";
import {
    ClaseHabilidadPorDisciplina,
    Clase,
    ClaseConjuroRef,
    ClaseEspecialMascota,
    ClaseDoteNivel,
    ClaseEspecialNivel,
    ClaseConjurosConfig,
    ClaseEscuelaEspecialista,
    ClaseIntercambioConjuros,
    ClaseLibroConjuros,
    ClaseMutationApiResponse,
    ClaseMutationRequest,
    ClaseMutationResponse,
    ClaseNivelDetalle,
    ClasePrerequisitosUpdateRequest,
    ClaseProgressionCatalogItem,
    ClaseProgressionCatalogs,
    ClasePrerrequisitos,
    ClasePrerrequisitosFlags,
    SustitucionDetalle,
    SustitucionNivel,
    SustitucionRef,
} from "../interfaces/clase";
import { FirebaseInjectionContextService } from "./firebase-injection-context.service";
import { cabeceraApiConFirebase } from './platform-session.service';
import { idNombre, idNombres, idsUnicosOrdenados, normalizarTexto, toArray, toBoolean, toInt, toIntOrNull, toNullableText, toNumber, toNumberOrNull, toText } from 'src/app/services/utils/normalizacion';
import { leerCumpleComo } from 'src/app/services/utils/requisitos-de-extras';
import { normalizeRacial } from 'src/app/services/utils/racial-mapper';
import { normalizeManualApi } from 'src/app/services/utils/manual-mapper';
import { cacheRtdbOApi, escucharRtdb, listaRtdb } from './catalogo-api';
import { errorDeCatalogo } from "src/app/services/utils/error-catalogo";
import { CLASE } from "src/app/services/utils/nombres-de-catalogo";
import { leerComodin } from "src/app/services/utils/comodin";
import { eleccionesDeLaFila } from "src/app/services/utils/aptitudes-clase";
import { normalizarCapacidadExtra, normalizarChakrasConNivel, normalizarClaseMoldeado, normalizarHabilidadesPorAlineamiento, normalizarSustitucionMoldeado } from "src/app/services/utils/incarnum-mapper";
import { CLAVES_PRERREQUISITOS_COMPARTIDOS } from "src/app/services/utils/prerrequisitos-compartidos";
import { CLAVES_PRERREQUISITOS_INCARNUM } from "src/app/services/utils/incarnum";
import { normalizeManualOpcional } from "src/app/services/utils/manual-mapper";
import { normalizarResistenciasEnergiaDeAptitud } from "src/app/services/utils/resistencias-energia";

/** Los tipos de prerrequisito de las clases (`Prerrequisitos` de la API y de sus escrituras). */
export const CLAVES_PRERREQUISITOS: (keyof ClasePrerrequisitos)[] = [
    "subtipo",
    "caracteristica",
    "dg",
    "dominio",
    "nivel_escuela",
    "ataque_base",
    "reserva_psionica",
    "lanzar_poder_psionico_nivel",
    "conocer_poder_psionico",
    "genero",
    "competencia_arma",
    "competencia_armadura",
    "competencia_grupo_arma",
    "competencia_grupo_armadura",
    "dote_elegida",
    "rangos_habilidad",
    "idioma",
    "alineamiento_requerido",
    "alineamiento_prohibido",
    "actitud_requerido",
    "actitud_prohibido",
    "lanzador_arcano",
    "lanzador_divino",
    "lanzar_conjuros_arcanos_nivel",
    "lanzar_conjuros_divinos_nivel",
    "conjuro_conocido",
    "aptitud_especial",
    "clase_especial",
    "tamano_maximo",
    "tamano_minimo",
    "raza",
    "no_raza",
    "deidad",
    "tipo_criatura",
    "tipo_criatura_prohibido",
    "subtipo_prohibido",
    // Tener una deidad tutelar (el emisario divino y el sumo conversor; caché `clases` 46, tanda 8a de las reglas épicas).
    "deidad_patrona",
    // Unas salvaciones base mínimas (el diabolista; caché `clases` 47, tanda 8b de las reglas épicas).
    "salvacion_minimo",
    // Unos requisitos que confirma el jugador o el máster (la misión del emisario divino; caché `clases` 48, tanda 8c).
    "narrativo",
    // Ser ex de otra clase (el asolador; caché `clases` 49, tanda 8d).
    "ex_clase",
    // Las que comparten con las dotes y las tres propias (caché `clases` 76).
    ...(CLAVES_PRERREQUISITOS_COMPARTIDOS as (keyof ClasePrerrequisitos)[]),
    "conjuros",
    "enemigo_predilecto",
    "competencia_armas",
    ...(CLAVES_PRERREQUISITOS_INCARNUM as (keyof ClasePrerrequisitos)[]),
];

const ALIAS_PRERREQUISITOS: Record<keyof ClasePrerrequisitos, string[]> = {
    subtipo: ["subtipo"],
    caracteristica: ["caracteristica"],
    dg: ["dg"],
    dominio: ["dominio"],
    nivel_escuela: ["nivel_escuela", "nivel_minimo_escuela"],
    ataque_base: ["ataque_base"],
    reserva_psionica: ["reserva_psionica", "reserva_psionica_minima"],
    lanzar_poder_psionico_nivel: ["lanzar_poder_psionico_nivel", "lanzar_conjuros_psionicos_nivel"],
    conocer_poder_psionico: ["conocer_poder_psionico", "poder_psionico_conocido"],
    genero: ["genero"],
    competencia_arma: ["competencia_arma"],
    competencia_armadura: ["competencia_armadura"],
    competencia_grupo_arma: ["competencia_grupo_arma"],
    competencia_grupo_armadura: ["competencia_grupo_armadura"],
    dote_elegida: ["dote_elegida", "dote"],
    rangos_habilidad: ["rangos_habilidad", "habilidad"],
    idioma: ["idioma"],
    alineamiento_requerido: ["alineamiento_requerido"],
    alineamiento_prohibido: ["alineamiento_prohibido"],
    actitud_requerido: ["actitud_requerido"],
    actitud_prohibido: ["actitud_prohibido"],
    lanzador_arcano: ["lanzador_arcano"],
    lanzador_divino: ["lanzador_divino"],
    lanzar_conjuros_arcanos_nivel: ["lanzar_conjuros_arcanos_nivel"],
    lanzar_conjuros_divinos_nivel: ["lanzar_conjuros_divinos_nivel"],
    conjuro_conocido: ["conjuro_conocido"],
    aptitud_especial: ["aptitud_especial"],
    clase_especial: ["clase_especial"],
    tamano_maximo: ["tamano_maximo"],
    tamano_minimo: ["tamano_minimo"],
    raza: ["raza"],
    no_raza: ["no_raza"],
    deidad: ["deidad"],
    tipo_criatura: ["tipo_criatura"],
    tipo_criatura_prohibido: ["tipo_criatura_prohibido"],
    subtipo_prohibido: ["subtipo_prohibido"],
    deidad_patrona: ["deidad_patrona"],
    salvacion_minimo: ["salvacion_minimo"],
    narrativo: ["narrativo"],
    ex_clase: ["ex_clase"],
    tipo_dote: ["tipo_dote"],
    forma_de_lanzar: ["forma_de_lanzar"],
    region: ["region"],
    sortilega_conjuro: ["sortilega_conjuro"],
    plantilla: ["plantilla"],
    ficha: ["ficha"],
    lanzador_psionico: ["lanzador_psionico"],
    poder_seleccionar_companero: ["poder_seleccionar_companero"],
    conjuros: ["conjuros"],
    enemigo_predilecto: ["enemigo_predilecto"],
    competencia_armas: ["competencia_armas"],
    esencia_minima: ["esencia_minima"],
    sin_esencia: ["sin_esencia"],
    nivel_moldeador: ["nivel_moldeador"],
    fusiones_minimas: ["fusiones_minimas"],
    vinculo_chakra: ["vinculo_chakra"],
    vinculos_minimos: ["vinculos_minimos"],
    sin_lanzador_arcano: ["sin_lanzador_arcano"],
};

function hasVisiblePrerrequisitos(prerrequisitos: ClasePrerrequisitos): boolean {
    return CLAVES_PRERREQUISITOS.some((key) => {
        const value = prerrequisitos?.[key];
        if (Array.isArray(value))
            return value.length > 0;
        if (value && typeof value === "object")
            return Object.keys(value).length > 0;
        return !!value;
    });
}

function normalizeLibro(raw: any): ClaseLibroConjuros | null {
    if (!raw || typeof raw !== 'object')
        return null;
    return {
        Nivel_cero_completo: toBoolean(raw?.Nivel_cero_completo),
        Iniciales: Math.max(0, toInt(raw?.Iniciales)),
        Iniciales_suman_caracteristica: toBoolean(raw?.Iniciales_suman_caracteristica),
        Por_nivel: Math.max(0, toInt(raw?.Por_nivel)),
    };
}

/** `Conjuros.Intercambio` de la API y de la caché: `null` sin él o con `Desde` 0. */
export function normalizeIntercambio(raw: any): ClaseIntercambioConjuros | null {
    const desde = toInt(raw?.Desde);
    if (!raw || typeof raw !== 'object' || desde < 1)
        return null;
    return { Desde: desde, Cada: Math.max(1, toInt(raw?.Cada, 1)), Margen: Math.max(0, toInt(raw?.Margen, 2)) };
}

function normalizeConjuros(raw: any): ClaseConjurosConfig {
    return {
        Dependientes_alineamiento: toBoolean(raw?.Dependientes_alineamiento),
        Divinos: toBoolean(raw?.Divinos),
        Arcanos: toBoolean(raw?.Arcanos),
        Psionicos: toBoolean(raw?.Psionicos),
        Conocidos_total: toBoolean(raw?.Conocidos_total),
        Conocidos_nivel_a_nivel: toBoolean(raw?.Conocidos_nivel_a_nivel),
        Dominio: toBoolean(raw?.Dominio),
        Dominio_cantidad: Math.max(0, toInt(raw?.Dominio_cantidad)),
        puede_elegir_especialidad: toBoolean(
            raw?.puede_elegir_especialidad
            ?? raw?.Puede_elegir_especialidad
            ?? raw?.Escuela
            ?? raw?.escuela
        ),
        Lanzamiento_espontaneo: toBoolean(raw?.Lanzamiento_espontaneo),
        Libro: normalizeLibro(raw?.Libro),
        Intercambio: normalizeIntercambio(raw?.Intercambio),
        Nivel_lanzador_divisor: Math.max(1, toInt(raw?.Nivel_lanzador_divisor, 1)),
        Suma_nivel_lanzador: toBoolean(raw?.Suma_nivel_lanzador),
        Clase_origen: {
            Id: toNumber(raw?.Clase_origen?.Id),
            Nombre: toText(raw?.Clase_origen?.Nombre),
        },
        Listado: toArray(raw?.Listado).map(normalizeConjuroDelListado),
        Escuela_especialista: normalizeEscuelaEspecialista(raw?.Escuela_especialista),
        Listado_por_especial: toArray(raw?.Listado_por_especial).map((item: any) => ({
            ...normalizeConjuroDelListado(item),
            Especial: { Id: toNumber(item?.Especial?.Id), Nombre: toText(item?.Especial?.Nombre) },
            Extra: idNombre(item?.Extra),
        })),
        Niveles_con_requisito: toArray(raw?.Niveles_con_requisito).map((item: any) => ({
            Nivel: toInt(item?.Nivel),
            Especial: idNombre(item?.Especial),
            Dote: idNombre(item?.Dote),
        })),
    };
}

function normalizeConjuroDelListado(item: any): ClaseConjuroRef {
    return {
        Id: toNumber(item?.Id),
        Nombre: toText(item?.Nombre),
        Nivel: toNumber(item?.Nivel),
        Espontaneo: toBoolean(item?.Espontaneo),
    };
}

/** Un `{ Id, Nombre }` que puede no estar (`null`): sin id, `null`. */
/** La clase de la condición de una compatible con una restringida (`{ Id, Nombre }`), o `null`. */
function condicionDeCompatible(raw: any): { Id: number; Nombre: string; } | null {
    const id = toNumber(raw?.Id);
    return id > 0 ? { Id: id, Nombre: toText(raw?.Nombre) } : null;
}

function normalizeEscuelaEspecialista(raw: any): ClaseEscuelaEspecialista | null {
    const id = toNumber(raw?.Id);
    return id > 0 ? { Id: id, Nombre: toText(raw?.Nombre), Nombre_esp: toText(raw?.Nombre_esp) } : null;
}

function normalizeAlineamiento(raw: any): Alineamiento {
    return {
        Id: toNumber(raw?.Id),
        Basico: {
            Id_basico: toNumber(raw?.Basico?.Id_basico),
            Nombre: toText(raw?.Basico?.Nombre),
        },
        Ley: {
            Id_ley: toNumber(raw?.Ley?.Id_ley),
            Nombre: toText(raw?.Ley?.Nombre),
            ...datoDePreferencia(raw?.Ley),
        },
        Moral: {
            Id_moral: toNumber(raw?.Moral?.Id_moral),
            Nombre: toText(raw?.Moral?.Nombre),
            ...datoDePreferencia(raw?.Moral),
        },
        Prioridad: {
            Id_prioridad: toNumber(raw?.Prioridad?.Id_prioridad),
            Nombre: toText(raw?.Prioridad?.Nombre),
        },
        Descripcion: toText(raw?.Descripcion),
    };
}

/**
 * Una progresión de ataque base o de salvación (`{ Id, Nombre, Valores }`, la de `GET /clases/catalogos/progresion`): la de
 * una clase y la de un tipo de criatura (`normalizarProgresionDeTipo`).
 */
export function normalizarProgresion(raw: any): ClaseProgressionCatalogItem {
    return {
        Id: toNumber(raw?.Id),
        Nombre: toText(raw?.Nombre),
        Valores: toArray(raw?.Valores).map((item) => toText(item)),
    };
}

/**
 * Una dote o un especial que da un nivel de clase. Sin extra, la API (y la caché) dan `Id_extra` y `Extra` a `null`
 * (o no los traen): quedan `null` y vacío, sin volver a poner el «No aplica» de antes.
 */
function normalizeOtorgadoNivel(item: any) {
    return {
        Nivel: toNumber(item?.Nivel),
        Id_extra: item?.Id_extra === null || item?.Id_extra === undefined ? null : toNumber(item.Id_extra),
        Extra: toText(item?.Extra),
        Extra_comodin: leerComodin(item?.Extra_comodin),
        Opcional: toNumber(item?.Opcional),
        Id_interno: toNumber(item?.Id_interno),
        Id_especial_requerido: toNumber(item?.Id_especial_requerido),
        Id_dote_requerida: toNumber(item?.Id_dote_requerida),
        // Con el arma predilecta de su deidad (B18 (3)): solo si es verdad.
        ...(item?.Extra_arma_deidad === true ? { Extra_arma_deidad: true } : {}),
        // La dote de las sustituciones que toma el extra de otra del nivel y la de un arma cuerpo a cuerpo (el aasimar
        // encarnado; tanda 8u): solo si las tiene.
        ...(toInt(item?.Mismo_extra_que?.Id) > 0
            ? { Mismo_extra_que: { Id: toInt(item.Mismo_extra_que.Id), Nombre: toText(item.Mismo_extra_que.Nombre) } } : {}),
        ...(item?.Extra_cuerpo_a_cuerpo === true ? { Extra_cuerpo_a_cuerpo: true } : {}),
        // La que pierde la clase ex (C1 de la revisión de la tanda 9), también la de un nivel de sustitución: solo si la pierde.
        ...(item?.Se_pierde_ex === true ? { Se_pierde_ex: true } : {}),
        // El enemigo predilecto fijo de la aptitud (el matagigantes gnomo): solo si lo tiene.
        ...(toInt(item?.Id_enemigo_predilecto_fijo) > 0 ? { Id_enemigo_predilecto_fijo: toInt(item.Id_enemigo_predilecto_fijo) } : {}),
        // La clase como la que cuentan sus niveles para el especial (la furia del ojo de Gruumsh, como bárbaro; tanda 8b):
        // solo si la tiene.
        ...(item?.Cuenta_como_clase && typeof item.Cuenta_como_clase === 'object'
            ? { Cuenta_como_clase: { Id: toInt(item.Cuenta_como_clase.Id), Nombre: toText(item.Cuenta_como_clase.Nombre) } }
            : {}),
    };
}

/**
 * Lo propio de las dotes de la tabla (caché `clases` 63, tanda 9; regla 6.1 del dictamen): otra a elegir si ya la tiene,
 * su extra de entre los que tiene con otra dote y el extra solo de un arma a distancia. Solo si los tiene.
 */
function normalizeDoteDeLaTabla(item: any): Pick<ClaseDoteNivel, 'Otra_si_la_tiene' | 'Otra_que_la_pida' | 'Dote_extra_de' | 'Extra_a_distancia'> {
    return {
        ...(item?.Otra_si_la_tiene === true ? { Otra_si_la_tiene: true } : {}),
        ...(item?.Otra_que_la_pida === true ? { Otra_que_la_pida: true } : {}),
        ...(toInt(item?.Dote_extra_de?.Id) > 0
            ? { Dote_extra_de: { Id: toInt(item.Dote_extra_de.Id), Nombre: toText(item.Dote_extra_de.Nombre) } } : {}),
        ...(item?.Extra_a_distancia === true ? { Extra_a_distancia: true } : {}),
    };
}

/**
 * Cómo cuenta la clase para la mascota que da la aptitud (`Mascota`, desde el 2026-11-21); `null` si no da mascota o si
 * no lo trae (la caché no escribe los `null`).
 */
function normalizeMascotaEspecial(raw: any): ClaseEspecialMascota | null {
    if (!raw || typeof raw !== 'object')
        return null;
    return {
        Divisor: Math.max(1, toInt(raw?.Divisor, 1)),
        Ajuste: toInt(raw?.Ajuste),
        Lista: { Id: toInt(raw?.Lista?.Id), Nombre: toText(raw?.Lista?.Nombre) },
        Solo_lista_propia: toBoolean(raw?.Solo_lista_propia),
        Px_perdida_por_nivel: toIntOrNull(raw?.Px_perdida_por_nivel),
        Cd_perdida: toIntOrNull(raw?.Cd_perdida),
        Po_obtener: toNumberOrNull(raw?.Po_obtener),
        Horas_obtener: toIntOrNull(raw?.Horas_obtener),
        Espera_reemplazo: toText(raw?.Espera_reemplazo) || null,
        Id_tabla_montura: toIntOrNull(raw?.Id_tabla_montura),
        Solo_mejora: toBoolean(raw?.Solo_mejora),
        Incremento_desde: toIntOrNull(raw?.Incremento_desde),
        Incremento_cada: toIntOrNull(raw?.Incremento_cada),
        Nivel_personaje_hasta: toIntOrNull(raw?.Nivel_personaje_hasta),
        Ajuste_bonos: toInt(raw?.Ajuste_bonos),
        Solo_suma: toBoolean(raw?.Solo_suma),
        Espera_hasta_nivel: toBoolean(raw?.Espera_hasta_nivel),
        Penalizacion_perdida: toIntOrNull(raw?.Penalizacion_perdida),
    };
}

/**
 * Las filas de la tabla de su mascota que no gana quien tiene la aptitud (`Sin_aptitudes_de_mascota`, desde el
 * 2026-12-02): sus `Id`, sin repetir; sin ninguna (o sin el campo: la caché no escribe las vacías), `[]`.
 */
function normalizeSinAptitudesDeMascota(raw: any): number[] {
    return idsUnicosOrdenados(toArray(raw));
}

function normalizeNivel(raw: any): ClaseNivelDetalle {
    const diariosRaw = raw?.Conjuros_diarios ?? {};
    const conocidosNivelRaw = raw?.Conjuros_conocidos_nivel_a_nivel ?? {};
    return {
        Nivel: toNumber(raw?.Nivel),
        Ataque_base: toText(raw?.Ataque_base),
        Salvaciones: {
            Fortaleza: toText(raw?.Salvaciones?.Fortaleza),
            Reflejos: toText(raw?.Salvaciones?.Reflejos),
            Voluntad: toText(raw?.Salvaciones?.Voluntad),
        },
        Nivel_max_poder_accesible_nivel_lanzadorPsionico: toNumber(raw?.nivel_max_poder_accesible_nivel_lanzadorPsionico, -1),
        Reserva_psionica: toNumber(raw?.Reserva_psionica, 0),
        Reserva_esencia: toNumber(raw?.Reserva_esencia, 0),
        Aumentos_clase_lanzadora: toArray(raw?.Aumentos_clase_lanzadora).map((item: any) => ({
            Id: toNumber(item?.Id),
            Nombre: toText(item?.Nombre),
            Arcanos: toBoolean(item?.Arcanos),
            Divinos: toBoolean(item?.Divinos),
            Psionicos: toBoolean(item?.Psionicos),
            // Sin el campo (la caché de antes de la 44), sube la tabla.
            Sube_tabla: toBoolean(item?.Sube_tabla, true),
            // Solo si lo pide (tanda 10): la aptitud del nivel con ese `Id_interno`.
            ...(toNumber(item?.Id_especial_requerido, -1) > 0 ? { Id_especial_requerido: toNumber(item?.Id_especial_requerido) } : {}),
        })),
        // Sin el campo (la caché de antes de la versión 36), ninguno.
        Aumentos_clase_moldeadora: toArray(raw?.Aumentos_clase_moldeadora).map((item: any) => ({
            Id: toNumber(item?.Id),
            Nombre: toText(item?.Nombre),
            Sube_tabla: toBoolean(item?.Sube_tabla),
            Fusiones_extra: toNumber(item?.Fusiones_extra, 0),
            Vinculos_extra: toNumber(item?.Vinculos_extra, 0),
        })).filter((item) => item.Id > 0),
        Conjuros_diarios: Object.keys(diariosRaw).reduce((acc: Record<string, number>, key) => {
            acc[key] = toNumber(diariosRaw[key], -1);
            return acc;
        }, {}),
        Conjuros_diarios_adicionales: Math.max(0, toInt(raw?.Conjuros_diarios_adicionales)),
        Conjuros_conocidos_nivel_a_nivel: Object.keys(conocidosNivelRaw).reduce((acc: Record<string, number>, key) => {
            acc[key] = toNumber(conocidosNivelRaw[key], 0);
            return acc;
        }, {}),
        Conjuros_conocidos_total: toNumber(raw?.Conjuros_conocidos_total, 0),
        Dotes: toArray(raw?.Dotes).map((item: any) => ({
            Dote: item?.Dote ?? {},
            ...normalizeOtorgadoNivel(item),
            ...normalizeDoteDeLaTabla(item),
        })),
        Especiales: toArray(raw?.Especiales).map((item: any) => ({
            Especial: especialConSuManual(item?.Especial),
            ...normalizeOtorgadoNivel(item),
            Mascota: normalizeMascotaEspecial(item?.Mascota),
            Sin_aptitudes_de_mascota: normalizeSinAptitudesDeMascota(item?.Sin_aptitudes_de_mascota),
            ...resistenciasDeLaAptitud(item?.Resistencias_energia),
            // Con «Elegir», cuántos extras distintos se eligen (caché `clases` 60, tanda 8x); solo si son más de uno.
            ...(eleccionesDeLaFila(item) > 1 ? { Elecciones: eleccionesDeLaFila(item) } : {}),
            ...identidadQueDaLaAptitud(item),
        })),
        // La tabla por nivel de una clase de monstruo. Sin tabla (y en la caché, que no escribe los `null`): un DG en cada
        // nivel, las dotes por nivel de personaje y ninguna armadura natural.
        Dg: toBoolean(raw?.Dg, true),
        Dote: raw?.Dote === undefined || raw?.Dote === null ? null : toBoolean(raw.Dote),
        Armadura_natural: Math.max(0, toNumber(raw?.Armadura_natural, 0)),
        // La progresión racial por pasos: en qué nivel de personaje se toma (la caché no escribe los `null`).
        Nivel_personaje: toIntOrNull(raw?.Nivel_personaje),
    };
}

/** Los rasgos raciales y el tipo de criatura que da la aptitud en ese nivel (caché `clases` 68), solo si da alguno. */
function identidadQueDaLaAptitud(raw: any): Pick<ClaseEspecialNivel, 'Raciales' | 'Tipo_criatura'> {
    const raciales = toArray(raw?.Raciales).filter((fila: any) => toInt(fila?.Racial?.Id) > 0).map((fila: any) => ({
        Racial: normalizeRacial(fila.Racial), Id_extra: toIntOrNull(fila.Id_extra), Extra: toText(fila.Extra) || null, Sustituye: idNombre(fila.Sustituye),
        ...(toInt(fila.Nivel) > 0 ? { Nivel: toInt(fila.Nivel) } : {}),
        ...(toInt(fila.Pies_si_lo_tiene) > 0 ? { Pies_si_lo_tiene: toInt(fila.Pies_si_lo_tiene) } : {}),
        ...(toInt(fila.Si_lo_tiene?.Id) > 0 ? { Si_lo_tiene: normalizeRacial(fila.Si_lo_tiene) } : {}),
    }));
    const tipo = idNombre(raw?.Tipo_criatura?.Tipo);
    return {
        ...(raciales.length > 0 ? { Raciales: raciales } : {}),
        ...(tipo ? { Tipo_criatura: { Tipo: tipo, Subtipo: idNombre(raw.Tipo_criatura.Subtipo),
            ...(toInt(raw.Tipo_criatura.Nivel) > 0 ? { Nivel: toInt(raw.Tipo_criatura.Nivel) } : {}) } } : {}),
    };
}

/**
 * Las resistencias a la energía de la aptitud en ese nivel de la clase (caché `clases` 59, tanda 8w): solo si tiene alguna
 * (la caché no escribe la clave sin ninguna; la API da `[]`).
 */
function resistenciasDeLaAptitud(raw: any): Pick<ClaseEspecialNivel, 'Resistencias_energia'> {
    const resistencias = normalizarResistenciasEnergiaDeAptitud(raw);
    return resistencias.length > 0 ? { Resistencias_energia: resistencias } : {};
}

/**
 * El especial de un nivel tal cual, con su `Manual` leído (cachés `clases` 56, tanda 8l, API 1.57.0): con él se cita la
 * aptitud que da la mascota. `null` sin manual o sin dato.
 */
function especialConSuManual(raw: any): Record<string, any> {
    const especial = raw && typeof raw === 'object' ? raw : {};
    return { ...especial, Manual: normalizeManualOpcional(especial.Manual) };
}

function normalizePrerrequisitos(raw: any): ClasePrerrequisitos {
    const base = {} as ClasePrerrequisitos;

    CLAVES_PRERREQUISITOS.forEach((key) => {
        const aliases = ALIAS_PRERREQUISITOS[key] ?? [key];
        const sourceKey = aliases.find((alias) => raw?.[alias] !== undefined && raw?.[alias] !== null);
        (base[key] as any) = toArray(sourceKey ? raw?.[sourceKey] : undefined);
    });

    return base;
}

function normalizePrerrequisitosFlags(raw: any): ClasePrerrequisitosFlags {
    if (!raw || typeof raw !== "object")
        return {};
    return Object.keys(raw).reduce((acc: ClasePrerrequisitosFlags, key: string) => {
        (acc as any)[key] = toBoolean(raw[key]);
        return acc;
    }, {});
}

/** `{ Id, Nombre }`, o `null` sin dato (la caché no escribe los `null`): la lectura común de una referencia (`idNombre`). */
function refSustitucion(raw: any): SustitucionRef | null {
    return idNombre(raw, { filtro: 'conIdONombre' });
}

function normalizeNivelSustitucion(raw: any): SustitucionNivel {
    return {
        Id: toInt(raw?.Id),
        Nivel: toInt(raw?.Nivel),
        Ajustes: {
            Ataque_base: toInt(raw?.Ajustes?.Ataque_base),
            Fortaleza: toInt(raw?.Ajustes?.Fortaleza),
            Reflejos: toInt(raw?.Ajustes?.Reflejos),
            Voluntad: toInt(raw?.Ajustes?.Voluntad),
        },
        Descripcion: toText(raw?.Descripcion),
        Especiales: toArray(raw?.Especiales).map((item: any) => ({
            Especial: especialConSuManual(item?.Especial),
            ...normalizeOtorgadoNivel(item),
            Mascota: normalizeMascotaEspecial(item?.Mascota),
            Sin_aptitudes_de_mascota: normalizeSinAptitudesDeMascota(item?.Sin_aptitudes_de_mascota),
            Por_nivel_del_juego: toBoolean(item?.Por_nivel_del_juego),
            Extra_del_juego: toBoolean(item?.Extra_del_juego),
            // Las resistencias de la aptitud en ese nivel de sustitución (tanda 8y: el discípulo del Fénix, fuego 5).
            ...resistenciasDeLaAptitud(item?.Resistencias_energia),
        })),
        Dotes: toArray(raw?.Dotes).map((item: any) => ({
            Dote: item?.Dote ?? {},
            ...normalizeOtorgadoNivel(item),
        })),
        Quita: toArray(raw?.Quita).map((item: any) => ({
            Tipo: toText(item?.Tipo),
            Elemento: refSustitucion(item?.Elemento),
            Id_extra: toIntOrNull(item?.Id_extra),
            Extra: toText(item?.Extra) || null,
            Nivel_conjuro: toIntOrNull(item?.Nivel_conjuro),
            Cantidad: toIntOrNull(item?.Cantidad),
            Alcance: (['nivel', 'desde', 'retrasa', 'aplaza'].includes(toText(item?.Alcance)) ? toText(item?.Alcance) : 'nivel') as SustitucionNivel['Quita'][number]['Alcance'],
            Aplaza_a_nivel: toIntOrNull(item?.Aplaza_a_nivel),
            Sustituto: refSustitucion(item?.Sustituto),
        })),
        Conjuros: toArray(raw?.Conjuros).map((item: any) => ({
            Conjuro: refSustitucion(item?.Conjuro) ?? { Id: 0, Nombre: '' },
            Nivel: toInt(item?.Nivel),
            Quita: toBoolean(item?.Quita),
            Conocido: toBoolean(item?.Conocido),
        })),
        Dominios: toArray(raw?.Dominios).map(refSustitucion).filter((d): d is SustitucionRef => !!d && d.Id > 0),
        Moldeado: normalizarSustitucionMoldeado(raw?.Moldeado),
    };
}

/** Un juego de niveles de sustitución (`SustitucionDetalle`; catalogos.md, «Los niveles de sustitución»). */
export function normalizeSustitucion(raw: any): SustitucionDetalle {
    const puntos = raw?.Puntos_habilidad && typeof raw.Puntos_habilidad === 'object'
        ? { Id: toInt(raw.Puntos_habilidad.Id), Valor: toInt(raw.Puntos_habilidad.Valor) }
        : null;
    return {
        Id: toInt(raw?.Id),
        Nombre: toText(raw?.Nombre),
        Nombre_original: toText(raw?.Nombre_original) || null,
        Traducido: toBoolean(raw?.Traducido),
        Familia: toText(raw?.Familia) || 'racial',
        Titulo: toText(raw?.Titulo) || toText(raw?.Nombre),
        Clase: refSustitucion(raw?.Clase) ?? { Id: 0, Nombre: '' },
        Tipo_dado: refSustitucion(raw?.Tipo_dado),
        Puntos_habilidad: puntos,
        Retroactivo: toBoolean(raw?.Retroactivo),
        Descripcion: toText(raw?.Descripcion),
        Manual: { Id: toInt(raw?.Manual?.Id), Nombre: toText(raw?.Manual?.Nombre), Pagina: toInt(raw?.Manual?.Pagina) },
        Oficial: toBoolean(raw?.Oficial, true),
        Prerrequisitos: toArray(raw?.Prerrequisitos).map((item: any) => ({
            Tipo: toText(item?.Tipo),
            Nivel: toIntOrNull(item?.Nivel),
            Opcional: toInt(item?.Opcional),
            Elemento: refSustitucion(item?.Elemento),
            Extra: refSustitucion(item?.Extra),
            Cantidad: toIntOrNull(item?.Cantidad),
            Texto: toText(item?.Texto) || null,
            Frase: toText(item?.Frase),
            Comprueba_la_api: toBoolean(item?.Comprueba_la_api),
        })),
        Habilidades: toArray(raw?.Habilidades).map((item: any) => ({
            Habilidad: refSustitucion(item?.Habilidad) ?? { Id: 0, Nombre: '' },
            Extra: refSustitucion(item?.Extra),
            Quita: toBoolean(item?.Quita),
        })),
        Niveles: toArray(raw?.Niveles).map(normalizeNivelSustitucion).sort((a, b) => a.Nivel - b.Nivel),
    };
}

/** `Habilidades.Por_disciplina` (de la API o de la caché, que no guarda los `null`). */
function normalizarHabilidadesPorDisciplina(raw: any): ClaseHabilidadPorDisciplina[] {
    return toArray(raw).map((item: any) => ({
        Id_habilidad: toInt(item?.Id_habilidad) || null,
        Id_habilidad_custom: toInt(item?.Id_habilidad_custom) || null,
        Habilidad: toText(item?.Habilidad).trim(),
        Id_extra: toInt(item?.Id_extra, -1),
        Extra: toNullableText(item?.Extra),
        Disciplina: { Id: toInt(item?.Disciplina?.Id), Nombre: toText(item?.Disciplina?.Nombre).trim() },
    })).filter((item) => (item.Id_habilidad ?? item.Id_habilidad_custom) !== null && item.Disciplina.Id > 0);
}

export function normalizeClase(raw: any): Clase {
    const prerrequisitos = normalizePrerrequisitos(raw?.Prerrequisitos);
    const prerrequisitosFlags = normalizePrerrequisitosFlags(raw?.Prerrequisitos_flags);
    const tienePrerrequisitos = toBoolean(raw?.Tiene_prerrequisitos)
        || toBoolean(raw?.tiene_prerrequisitos)
        || toBoolean(prerrequisitosFlags?.habilidad_clase)
        || hasVisiblePrerrequisitos(prerrequisitos);

    return {
        Id: toNumber(raw?.Id),
        Nombre: toText(raw?.Nombre),
        Comodin: leerComodin(raw?.Comodin),
        Descripcion: toText(raw?.Descripcion),
        Manual: normalizeManualApi(raw?.Manual),
        Tipo_dado: {
            Id: toNumber(raw?.Tipo_dado?.Id),
            Nombre: toText(raw?.Tipo_dado?.Nombre),
        },
        Puntos_habilidad: {
            Id: toNumber(raw?.Puntos_habilidad?.Id),
            Valor: toNumber(raw?.Puntos_habilidad?.Valor),
        },
        Ataque_base: normalizarProgresion(raw?.Ataque_base),
        Salvaciones: {
            Fortaleza: normalizarProgresion(raw?.Salvaciones?.Fortaleza),
            Reflejos: normalizarProgresion(raw?.Salvaciones?.Reflejos),
            Voluntad: normalizarProgresion(raw?.Salvaciones?.Voluntad),
        },
        Nivel_max_claseo: toNumber(raw?.Nivel_max_claseo),
        // La progresión épica (caché `clases` 42); sin ella, `null`.
        Dote_epica_cada: toIntOrNull(raw?.Dote_epica_cada),
        Dote_epica_primera: toIntOrNull(raw?.Dote_epica_primera),
        Nivel_max_epico: toIntOrNull(raw?.Nivel_max_epico),
        // Clase de prestigio épica (caché `clases` 45, tanda 5b).
        Solo_epica: toBoolean(raw?.Solo_epica),
        Dotes_adicionales_epicas: {
            Dotes: idNombres(raw?.Dotes_adicionales_epicas?.Dotes),
            Tipos: idNombres(raw?.Dotes_adicionales_epicas?.Tipos),
        },
        Mod_salv_conjuros: toText(raw?.Mod_salv_conjuros),
        Mod_cd_conjuros: toText(raw?.Mod_cd_conjuros) || null,
        Competencia_arma_deidad: toBoolean(raw?.Competencia_arma_deidad),
        Conjuros: normalizeConjuros(raw?.Conjuros),
        Roles: {
            Dps: toBoolean(raw?.Roles?.Dps),
            Tanque: toBoolean(raw?.Roles?.Tanque),
            Support: toBoolean(raw?.Roles?.Support),
            Utilidad: toBoolean(raw?.Roles?.Utilidad),
        },
        Aumenta_clase_lanzadora: toBoolean(raw?.Aumenta_clase_lanzadora),
        Es_predilecta: toBoolean(raw?.Es_predilecta),
        Prestigio: toBoolean(raw?.Prestigio),
        Tiene_prerrequisitos: tienePrerrequisitos,
        Multiclase_restringida: toBoolean(raw?.Multiclase_restringida),
        Alineamiento_deidad: toBoolean(raw?.Alineamiento_deidad),
        Alineamiento_deidad_igual: toBoolean(raw?.Alineamiento_deidad_igual),
        Clases_multiclase_compatibles: toArray(raw?.Clases_multiclase_compatibles)
            .map((item: any) => ({ Id: toNumber(item?.Id), Nombre: toText(item?.Nombre), Condicion: condicionDeCompatible(item?.Condicion) }))
            .filter((item) => item.Id > 0),
        Clases_multiclase_lanzadoras: toArray(raw?.Clases_multiclase_lanzadoras)
            .map((item: any) => ({ Arcanos: toBoolean(item?.Arcanos), Divinos: toBoolean(item?.Divinos), Condicion: condicionDeCompatible(item?.Condicion) }))
            .filter((item) => item.Arcanos || item.Divinos),
        Ex: {
            Pierde_magia: toBoolean(raw?.Ex?.Pierde_magia),
            Requiere_expiacion: toBoolean(raw?.Ex?.Requiere_expiacion),
            Especiales: toArray(raw?.Ex?.Especiales).map((item: any) => ({ Id: toNumber(item?.Id), Nombre: toText(item?.Nombre) })),
            Caida_sin_vuelta: toBoolean(raw?.Ex?.Caida_sin_vuelta),
            Especiales_caida: toArray(raw?.Ex?.Especiales_caida).map((item: any) => ({ Id: toNumber(item?.Id), Nombre: toText(item?.Nombre) })),
        },
        // Desde la caché `clases` 50 (tanda 8e): lo que da según los niveles de otra clase ex y el cambio de niveles. Cada
        // referencia, con la lectura común (`idNombre`); sin dato (la fila sin extra), `{ Id: 0, Nombre: '' }`.
        Segun_ex_clase: toArray(raw?.Segun_ex_clase).map((item: any) => ({
            Clase_ex: idNombre(item?.Clase_ex, { filtro: 'conIdONombre' }) ?? { Id: 0, Nombre: '' },
            Nivel_ex: toNumber(item?.Nivel_ex),
            Nivel: toNumber(item?.Nivel, 1),
            Especial: { ...(idNombre(item?.Especial, { filtro: 'conIdONombre' }) ?? { Id: 0, Nombre: '' }), Cumple_como: leerCumpleComo(item?.Especial?.Cumple_como) },
            Extra: idNombre(item?.Extra, { filtro: 'conIdONombre' }) ?? { Id: 0, Nombre: '' },
        })),
        Intercambio_ex_clase: toArray(raw?.Intercambio_ex_clase).map((item: any) => ({
            Clase_ex: idNombre(item?.Clase_ex, { filtro: 'conIdONombre' }) ?? { Id: 0, Nombre: '' },
            Nivel_ex: toNumber(item?.Nivel_ex),
        })),
        // Desde la caché `clases` 51 (tanda 8f): lo que devuelve de lo que perdió otra clase ex.
        Recupera_ex_clase: toArray(raw?.Recupera_ex_clase).map((item: any) => ({
            Clase_ex: idNombre(item?.Clase_ex, { filtro: 'conIdONombre' }) ?? { Id: 0, Nombre: '' },
            Nivel_ex: toNumber(item?.Nivel_ex),
            Nivel: toNumber(item?.Nivel, 1),
            Especial: idNombre(item?.Especial, { filtro: 'conIdONombre' }) ?? { Id: 0, Nombre: '' },
        })),
        Grupo_edad_inicial: toNumber(raw?.Grupo_edad_inicial),
        Clase_pnj: toBoolean(raw?.Clase_pnj),
        Solo_pnj: toBoolean(raw?.Solo_pnj),
        Progresion_obligatoria: toBoolean(raw?.Progresion_obligatoria),
        Sin_penalizacion_multiclase: toBoolean(raw?.Sin_penalizacion_multiclase),
        // Los niveles de una línea de sangre (caché `clases` 67, API 1.82.0).
        ...(toBoolean(raw?.Linea_de_sangre) ? { Linea_de_sangre: true } : {}),
        // En la caché, `Mutacion: null` no se escribe: su ausencia es `null`.
        Mutacion: idNombre(raw?.Mutacion),
        Alineamiento: normalizeAlineamiento(raw?.Alineamiento),
        Oficial: toBoolean(raw?.Oficial),
        Competencias: {
            Armas: toArray(raw?.Competencias?.Armas),
            Armaduras: toArray(raw?.Competencias?.Armaduras),
            Grupos_arma: toArray(raw?.Competencias?.Grupos_arma),
            Grupos_armadura: toArray(raw?.Competencias?.Grupos_armadura),
        },
        Habilidades: {
            Base: toArray(raw?.Habilidades?.Base),
            Custom: toArray(raw?.Habilidades?.Custom),
            Por_alineamiento: normalizarHabilidadesPorAlineamiento(raw?.Habilidades?.Por_alineamiento),
            Por_disciplina: normalizarHabilidadesPorDisciplina(raw?.Habilidades?.Por_disciplina),
        },
        Idiomas: toArray(raw?.Idiomas).map((item: any) => ({
            Id: toNumber(item?.Id),
            Nombre: toText(item?.Nombre),
            Descripcion: toText(item?.Descripcion),
            Secreto: toBoolean(item?.Secreto),
            Oficial: toBoolean(item?.Oficial),
        })),
        Idiomas_adicionales: toArray(raw?.Idiomas_adicionales).map((item: any) => ({
            Id: toNumber(item?.Id),
            Nombre: toText(item?.Nombre),
            Secreto: toBoolean(item?.Secreto),
            Oficial: toBoolean(item?.Oficial),
        })),
        Desglose_niveles: toArray(raw?.Desglose_niveles).map(normalizeNivel),
        Moldeado: normalizarClaseMoldeado(raw?.Moldeado),
        Chakras_abiertos: normalizarChakrasConNivel(raw?.Chakras_abiertos),
        Capacidad_extra: normalizarCapacidadExtra(raw?.Capacidad_extra),
        Sustituciones: toArray(raw?.Sustituciones).map(normalizeSustitucion),
        Prerrequisitos_flags: prerrequisitosFlags,
        Prerrequisitos: prerrequisitos,
    };
}

@Injectable({
    providedIn: "root"
})
export class ClaseService {
    private readonly clasesMutadasSubject = new Subject<Clase>();
    readonly clasesMutadas$ = this.clasesMutadasSubject.asObservable();

    constructor(
        private auth: Auth,
        private db: Database,
        private http: HttpClient,
        private firebaseContextSvc: FirebaseInjectionContextService
    ) { }

    getClase(id: number): Observable<Clase> {
        return cacheRtdbOApi({
            escuchar: escucharRtdb(this.db, this.firebaseContextSvc, `Clases/${id}`),
            desdeCache: (snapshot) => normalizeClase(snapshot.val()),
            pedir: () => this.http.get(`${environment.apiUrl}clases/${id}`),
            desdeApi: (raw) => normalizeClase(raw),
            avisos: {
                noEncontrado: { titulo: "Clase no encontrada", texto: `No existe la clase con id ${id}` },
                error: "Error al obtener la clase",
            },
        });
    }

    getClases(): Observable<Clase[]> {
        return listaRtdb(
            escucharRtdb(this.db, this.firebaseContextSvc, "Clases"),
            (valor) => normalizeClase(valor),
        );
    }

    buscarPorNombre(nombre: string): Observable<Clase | null> {
        const objetivo = normalizarTexto(nombre);
        return this.getClases().pipe(
            map(clases => clases.find(c => normalizarTexto(c.Nombre) === objetivo) ?? null)
        );
    }

    /** Todos los juegos de niveles de sustitución, por clase y nombre (`GET /clases/sustituciones`, para la biblioteca). */
    getSustituciones(): Observable<SustitucionDetalle[]> {
        return this.http.get(`${environment.apiUrl}clases/sustituciones`)
            .pipe(map((raw: any) => toArray(raw).map(normalizeSustitucion)));
    }

    getCatalogosProgresion(): Observable<ClaseProgressionCatalogs> {
        return this.http.get(`${environment.apiUrl}clases/catalogos/progresion`)
            .pipe(map((raw: any) => ({
                ataques_base: toArray(raw?.ataques_base).map(normalizarProgresion),
                salvaciones: toArray(raw?.salvaciones).map(normalizarProgresion),
                puntos_habilidad: toArray(raw?.puntos_habilidad).map((item: any) => ({
                    Id: toNumber(item?.Id),
                    Valor: toNumber(item?.Valor),
                })),
                aumentos_clase_lanzadora: idNombres(raw?.aumentos_clase_lanzadora, { filtro: 'conIdONombre' }),
            })));
    }

    getClaseFresca(id: number): Observable<Clase> {
        return this.http.get(`${environment.apiUrl}clases/${toInt(id)}`)
            .pipe(map((raw: any) => normalizeClase(raw)));
    }

    public async crearClase(payload: ClaseMutationRequest): Promise<ClaseMutationResponse> {
        try {
            const headers = await this.buildAuthHeaders();
            const response = await firstValueFrom(
                this.http.post<ClaseMutationApiResponse>(`${environment.apiUrl}clases/add`, this.sanitizeMutationPayload(payload), { headers })
            );
            const normalized = this.normalizarMutacionResponse(response, payload, "Clase creada");
            this.notificarClaseMutada(normalized.clase);
            return normalized;
        } catch (error: any) {
            throw errorDeCatalogo(error, "crear", CLASE);
        }
    }

    public async actualizarClase(idClase: number, payload: ClaseMutationRequest): Promise<ClaseMutationResponse> {
        try {
            const headers = await this.buildAuthHeaders();
            const id = toInt(idClase);
            const response = await firstValueFrom(
                this.http.put<ClaseMutationApiResponse>(`${environment.apiUrl}clases/${id}`, this.sanitizeMutationPayload(payload), { headers })
            );
            const normalized = this.normalizarMutacionResponse(response, payload, "Clase actualizada", id);
            this.notificarClaseMutada(normalized.clase);
            return normalized;
        } catch (error: any) {
            throw errorDeCatalogo(error, "actualizar", CLASE);
        }
    }

    public async actualizarPrerrequisitosClase(
        idClase: number,
        payload: ClasePrerequisitosUpdateRequest
    ): Promise<ClaseMutationResponse> {
        try {
            const headers = await this.buildAuthHeaders();
            const id = toInt(idClase);
            const response = await firstValueFrom(
                this.http.patch<ClaseMutationApiResponse>(`${environment.apiUrl}clases/${id}/prerrequisitos`, this.sanitizeMutationPayload(payload), { headers })
            );
            const normalized = this.normalizarMutacionResponse(response, { Id: id } as any, "Prerrequisitos actualizados", id);
            this.notificarClaseMutada(normalized.clase);
            return normalized;
        } catch (error: any) {
            throw errorDeCatalogo(error, "actualizar", CLASE);
        }
    }

    private buildAuthHeaders(): Promise<Record<string, string>> {
        return cabeceraApiConFirebase(this.auth, () => new Error("Debes iniciar sesión para gestionar clases"));
    }

    private sanitizeMutationPayload<T>(payload: T): T {
        const clone: any = JSON.parse(JSON.stringify(payload ?? {}));
        delete clone.uid;
        delete clone.firebaseUid;
        delete clone.actorUid;
        return clone;
    }

    private normalizarMutacionResponse(
        response: ClaseMutationApiResponse,
        payload: Partial<ClaseMutationRequest>,
        fallbackMessage: string,
        fallbackId: number = 0,
    ): ClaseMutationResponse {
        const idClase = toInt(response?.idClase ?? response?.id_clase ?? response?.clase?.Id ?? payload?.Id ?? fallbackId);
        if (!Number.isFinite(idClase) || idClase <= 0)
            throw new Error("La API no devolvió un idClase válido");
        const clase = normalizeClase(response?.clase ?? { ...payload, Id: idClase });
        return {
            message: `${response?.message ?? fallbackMessage}`,
            idClase,
            clase: { ...clase, Id: clase.Id > 0 ? clase.Id : idClase },
        };
    }

    private notificarClaseMutada(clase: Clase): void {
        if (!clase || Number(clase.Id) <= 0)
            return;
        this.clasesMutadasSubject.next(clase);
    }
}
