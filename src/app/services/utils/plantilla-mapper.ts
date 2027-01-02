import { normalizarCaModificadores } from './ca-de-plantillas';
import { normalizarRcFormulas } from './resistencia-conjuros';
import { normalizarResistenciasEnergia } from './resistencias-energia';
import { datoDePreferencia } from 'src/app/services/utils/alineamiento-contrato';
import {
    Plantilla,
    PlantillaCaracteristicas,
    PlantillaCompatibilidadTipo,
    PlantillaPrerrequisitos,
    PlantillaPrerrequisitosFlags,
    PlantillaRacialContextual,
    PlantillaSePierde,
} from "src/app/interfaces/plantilla";
import { SubtipoRef } from "src/app/interfaces/subtipo";
import { toDoteContextualArray } from "./dote-mapper";
import { normalizeMovimientos } from "./movimientos-mapper";
import { normalizeSubtipoRefArray } from "./subtipo-mapper";
import { leerComodin } from "./comodin";
import { idNombres, normalizarTexto, toArray, toBoolean, toNullableText, toNumber, toNumberOrNull, toText } from 'src/app/services/utils/normalizacion';
import { normalizeManualApi, normalizeManualLegacy } from './manual-mapper';
import { normalizeRacial } from './racial-mapper';
import { normalizarGruposRaciales } from './racial-opcionales';
import { leerArmasNaturalesPlantilla } from './armas-naturales';
import { leerCosteAlAdquirirPlantilla } from './coste-al-adquirir';

function toStrictArray<T = any>(raw: any): T[] {
    return Array.isArray(raw) ? raw : [];
}

function normalizeCaracteristicas(raw: any): PlantillaCaracteristicas {
    return {
        Fuerza: toNumber(raw?.Fuerza),
        Destreza: toNumber(raw?.Destreza),
        Constitucion: toNumber(raw?.Constitucion),
        Inteligencia: toNumber(raw?.Inteligencia),
        Sabiduria: toNumber(raw?.Sabiduria),
        Carisma: toNumber(raw?.Carisma),
    };
}

/** Las aptitudes raciales y los ataques especiales de la plantilla: el `RacialDetalle` y los DG desde los que los da. */
function normalizeRacialesContextuales(raw: any): PlantillaRacialContextual[] {
    return toArray(raw).map((item: any) => ({
        Racial: normalizeRacial(item?.Racial),
        Dg: toNumber(item?.Dg),
        ...(toNumber(item?.Opcional) > 0 ? { Opcional: toNumber(item.Opcional) } : {}),
    }));
}

function normalizePrerrequisitosFlags(raw: any): PlantillaPrerrequisitosFlags {
    if (!raw || typeof raw !== "object")
        return {};

    return {
        actitud_requerido: toBoolean(raw?.actitud_requerido),
        actitud_prohibido: toBoolean(raw?.actitud_prohibido),
        alineamiento_requerido: toBoolean(raw?.alineamiento_requerido),
        caracteristica: toBoolean(raw?.caracteristica),
        criaturas_compatibles: toBoolean(raw?.criaturas_compatibles),
        nivel_lanzador: toBoolean(raw?.nivel_lanzador),
        dote: toBoolean(raw?.dote),
        tamano_minimo: toBoolean(raw?.tamano_minimo),
        tamano_maximo: toBoolean(raw?.tamano_maximo),
        dg: toBoolean(raw?.dg),
        subtipo: toBoolean(raw?.subtipo),
        subtipo_prohibido: toBoolean(raw?.subtipo_prohibido),
        nivel_de_clase: toBoolean(raw?.nivel_de_clase),
        lanzar_poder_psionico_nivel: toBoolean(raw?.lanzar_poder_psionico_nivel),
        plantilla: toBoolean(raw?.plantilla),
    };
}

function normalizePrerrequisitosApi(raw: any): PlantillaPrerrequisitos {
    return {
        actitud_requerido: toStrictArray(raw?.actitud_requerido),
        actitud_prohibido: toStrictArray(raw?.actitud_prohibido),
        alineamiento_requerido: toStrictArray(raw?.alineamiento_requerido),
        caracteristica: toStrictArray(raw?.caracteristica),
        criaturas_compatibles: toStrictArray(raw?.criaturas_compatibles),
        nivel_lanzador: toStrictArray(raw?.nivel_lanzador),
        dote: toStrictArray(raw?.dote),
        tamano_minimo: toStrictArray(raw?.tamano_minimo),
        tamano_maximo: toStrictArray(raw?.tamano_maximo),
        dg: toStrictArray(raw?.dg),
        subtipo: toStrictArray(raw?.subtipo),
        subtipo_prohibido: toStrictArray(raw?.subtipo_prohibido),
        nivel_de_clase: toStrictArray(raw?.nivel_de_clase),
        lanzar_poder_psionico_nivel: toStrictArray(raw?.lanzar_poder_psionico_nivel),
        plantilla: toStrictArray(raw?.plantilla),
    };
}

function normalizeSubtipoRefsApi(raw: any): SubtipoRef[] {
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

/** `Prerrequisitos.criaturas_compatibles` de la API: `{ Id_tipo_compatible, Tipo_compatible, Id_tipo_nuevo, Tipo_nuevo, Tipo_nuevo_comodin, Opcional, Frase }`. */
function normalizeCompatibilidadesApi(prerrequisitosRaw: any): PlantillaCompatibilidadTipo[] {
    return toStrictArray(prerrequisitosRaw?.criaturas_compatibles)
        .map((item: any) => ({
            Id_tipo_comp: toNumber(item?.Id_tipo_compatible),
            Id_tipo_nuevo: toNumber(item?.Id_tipo_nuevo),
            Tipo_comp: toText(item?.Tipo_compatible),
            Tipo_nuevo: toText(item?.Tipo_nuevo),
            Tipo_nuevo_comodin: leerComodin(item?.Tipo_nuevo_comodin),
            Opcional: toNumber(item?.Opcional),
        }))
        .filter((item) => item.Id_tipo_comp > 0);
}

/** Cómo se pierde (`Se_pierde`); `null` sin regla propia. En la caché, ni ella ni `Conserva` están si no dicen nada. */
function leerSePierde(raw: any): PlantillaSePierde | null {
    const Causas = toArray<any>(raw?.Causas)
        .map((causa) => ({
            Clave: toText(causa?.Clave).trim(), Nombre: toText(causa?.Nombre), Texto: toText(causa?.Texto), Manual: normalizeManualApi(causa?.Manual),
        }))
        .filter((causa) => causa.Clave.length > 0);
    const Conserva = idNombres(raw?.Conserva);
    return Causas.length > 0 || Conserva.length > 0 ? { Causas, Conserva } : null;
}

/** Lo que comparten el mapper de la API y el de la caché: todo salvo las partes que cada uno lee a su manera. */
function construirPlantilla(raw: any, partes: Pick<Plantilla, 'Dotes' | 'Subtipos' | 'Prerrequisitos' | 'Compatibilidad_tipos'>): Plantilla {
    return {
        Id: toNumber(raw?.Id),
        Nombre: toText(raw?.Nombre),
        Descripcion: toText(raw?.Descripcion),
        Manual: normalizeManualLegacy(raw?.Manual),
        Tamano: {
            Id: toNumber(raw?.Tamano?.Id),
            Nombre: toText(raw?.Tamano?.Nombre),
            Modificador: toNumber(raw?.Tamano?.Modificador),
            Modificador_presa: toNumber(raw?.Tamano?.Modificador_presa),
        },
        Tipo_dado: {
            Id_tipo_dado: toNumber(raw?.Tipo_dado?.Id_tipo_dado),
            Nombre: toText(raw?.Tipo_dado?.Nombre),
        },
        Tipo_dado_comodin: leerComodin(raw?.Tipo_dado_comodin),
        Actualiza_dg: toBoolean(raw?.Actualiza_dg),
        Modificacion_dg: {
            Id_paso_modificacion: toNumber(raw?.Modificacion_dg?.Id_paso_modificacion),
            Nombre: toText(raw?.Modificacion_dg?.Nombre),
        },
        Modificacion_tamano: {
            Id_paso_modificacion: toNumber(raw?.Modificacion_tamano?.Id_paso_modificacion),
            Nombre: toText(raw?.Modificacion_tamano?.Nombre),
        },
        Iniciativa: toNumber(raw?.Iniciativa),
        Velocidades: toText(raw?.Velocidades),
        Ca: toText(raw?.Ca),
        Ca_modificadores: normalizarCaModificadores(raw?.Ca_modificadores),
        Ataque_base: toNumber(raw?.Ataque_base),
        Presa: toNumber(raw?.Presa),
        Ataques: toText(raw?.Ataques),
        Ataque_completo: toText(raw?.Ataque_completo),
        Reduccion_dano: toText(raw?.Reduccion_dano),
        Resistencia_conjuros: toText(raw?.Resistencia_conjuros),
        Rc_formulas: normalizarRcFormulas(raw?.Rc_formulas),
        Resistencia_elemental: toText(raw?.Resistencia_elemental),
        Resistencias_energia: normalizarResistenciasEnergia(raw?.Resistencias_energia),
        Fortaleza: toNumber(raw?.Fortaleza),
        Reflejos: toNumber(raw?.Reflejos),
        Voluntad: toNumber(raw?.Voluntad),
        Modificadores_caracteristicas: normalizeCaracteristicas(raw?.Modificadores_caracteristicas),
        Modificadores_forma_animal: {
            Fuerza: toNumber(raw?.Modificadores_forma_animal?.Fuerza),
            Destreza: toNumber(raw?.Modificadores_forma_animal?.Destreza),
            Constitucion: toNumber(raw?.Modificadores_forma_animal?.Constitucion),
        },
        Minimos_caracteristicas: normalizeCaracteristicas(raw?.Minimos_caracteristicas),
        // Sin ajuste («—», API 1.29.0), solo PNJ: `null` en la API; en la caché, el campo no está.
        Ajuste_nivel: toNumberOrNull(raw?.Ajuste_nivel),
        Solo_catalogo: toBoolean(raw?.Solo_catalogo),
        Vd_ajuste: toNumberOrNull(raw?.Vd_ajuste),
        // Lo que cuesta adquirirla (desde el 2026-11-13); una caché anterior, nada.
        Coste_al_adquirir: leerCosteAlAdquirirPlantilla(raw?.Coste_al_adquirir),
        Se_pierde: leerSePierde(raw?.Se_pierde),
        // Solo los licántropos traen los DG de su animal; en las demás, la API (y la caché) los dan a `null`.
        Licantronia_dg: raw?.Licantronia_dg === null || raw?.Licantronia_dg === undefined ? null : {
            Id_dado: toNumber(raw.Licantronia_dg.Id_dado),
            Dado: toText(raw.Licantronia_dg.Dado),
            Multiplicador: toNumber(raw.Licantronia_dg.Multiplicador),
            Suma: toNumber(raw.Licantronia_dg.Suma),
            Tipo_criatura: raw.Licantronia_dg.Tipo_criatura ? {
                Id: toNumber(raw.Licantronia_dg.Tipo_criatura.Id),
                Nombre: toText(raw.Licantronia_dg.Tipo_criatura.Nombre),
                Puntos_habilidad: toNumber(raw.Licantronia_dg.Tipo_criatura.Puntos_habilidad),
            } : null,
            Ataque_base: toNumberOrNull(raw.Licantronia_dg.Ataque_base),
            Fortaleza: toNumberOrNull(raw.Licantronia_dg.Fortaleza),
            Reflejos: toNumberOrNull(raw.Licantronia_dg.Reflejos),
            Voluntad: toNumberOrNull(raw.Licantronia_dg.Voluntad),
        },
        Cd: toNumber(raw?.Cd),
        Puntos_habilidad: {
            Suma: toNumber(raw?.Puntos_habilidad?.Suma),
            Suma_fija: toNumber(raw?.Puntos_habilidad?.Suma_fija),
        },
        Nacimiento: toBoolean(raw?.Nacimiento),
        Movimientos: normalizeMovimientos(raw?.Movimientos),
        Bonificador_correr: toNumber(raw?.Bonificador_correr),
        Maniobrabilidad: {
            Id: toNumber(raw?.Maniobrabilidad?.Id),
            Nombre: toText(raw?.Maniobrabilidad?.Nombre),
            Velocidad_avance: toText(raw?.Maniobrabilidad?.Velocidad_avance),
            Flotar: toNumber(raw?.Maniobrabilidad?.Flotar),
            Volar_atras: toNumber(raw?.Maniobrabilidad?.Volar_atras),
            Contramarcha: toNumber(raw?.Maniobrabilidad?.Contramarcha),
            Giro: toText(raw?.Maniobrabilidad?.Giro),
            Rotacion: toText(raw?.Maniobrabilidad?.Rotacion),
            Giro_max: toText(raw?.Maniobrabilidad?.Giro_max),
            Angulo_ascenso: toText(raw?.Maniobrabilidad?.Angulo_ascenso),
            Velocidad_ascenso: toText(raw?.Maniobrabilidad?.Velocidad_ascenso),
            Angulo_descenso: toText(raw?.Maniobrabilidad?.Angulo_descenso),
            Descenso_ascenso: toNumber(raw?.Maniobrabilidad?.Descenso_ascenso),
        },
        Alineamiento: {
            Id: toNumber(raw?.Alineamiento?.Id),
            Basico: {
                Id_basico: toNumber(raw?.Alineamiento?.Basico?.Id_basico),
                Nombre: toText(raw?.Alineamiento?.Basico?.Nombre),
            },
            Ley: {
                Id_ley: toNumber(raw?.Alineamiento?.Ley?.Id_ley),
                Nombre: toText(raw?.Alineamiento?.Ley?.Nombre),
                ...datoDePreferencia(raw?.Alineamiento?.Ley),
            },
            Moral: {
                Id_moral: toNumber(raw?.Alineamiento?.Moral?.Id_moral),
                Nombre: toText(raw?.Alineamiento?.Moral?.Nombre),
                ...datoDePreferencia(raw?.Alineamiento?.Moral),
            },
            Prioridad: {
                Id_prioridad: toNumber(raw?.Alineamiento?.Prioridad?.Id_prioridad),
                Nombre: toText(raw?.Alineamiento?.Prioridad?.Nombre),
            },
            Descripcion: toText(raw?.Alineamiento?.Descripcion),
        },
        // En la RTDB, una clave a `null` no está: lo que falta es `null`, como en la API.
        Entorno: toNullableText(raw?.Entorno),
        Organizacion: toNullableText(raw?.Organizacion),
        Vd: toNullableText(raw?.Vd),
        Tesoro: toNullableText(raw?.Tesoro),
        Avance: toNullableText(raw?.Avance),
        Nombre_original: toNullableText(raw?.Nombre_original),
        Traducido: toBoolean(raw?.Traducido),
        Oficial: toBoolean(raw?.Oficial),
        Monstruo_forma_animal: toNumber(raw?.Monstruo_forma_animal?.Id) > 0
            ? { Id: toNumber(raw.Monstruo_forma_animal.Id), Nombre: toText(raw.Monstruo_forma_animal.Nombre) }
            : null,
        Dotes: partes.Dotes,
        Subtipos: partes.Subtipos,
        // Los rasgos de su tipo que no tiene la criatura con la plantilla (la API y la caché igual).
        Rasgos_tipo_quitados: idNombres(raw?.Rasgos_tipo_quitados, { soloLista: true }),
        Habilidades: toArray(raw?.Habilidades).map((h: any) => ({
            Id_habilidad: toNumber(h?.Id_habilidad),
            Habilidad: toText(h?.Habilidad),
            Id_caracteristica: toNumber(h?.Id_caracteristica),
            Caracteristica: toText(h?.Caracteristica),
            Descripcion: toText(h?.Descripcion),
            Soporta_extra: toBoolean(h?.Soporta_extra),
            Entrenada: toBoolean(h?.Entrenada),
            Id_extra: toNumber(h?.Id_extra),
            Extra: toText(h?.Extra),
            Extra_comodin: leerComodin(h?.Extra_comodin),
            Rangos: toNumber(h?.Rangos),
            Varios: toText(h?.Varios),
        })),
        Sortilegas: toArray(raw?.Sortilegas).map((s: any) => ({
            Conjuro: s?.Conjuro ?? {},
            Nivel_lanzador: toNumber(s?.Nivel_lanzador),
            Usos_diarios: toText(s?.Usos_diarios),
            Dg: toNumber(s?.Dg),
        })),
        Raciales: normalizeRacialesContextuales(raw?.Raciales),
        Grupos_raciales: normalizarGruposRaciales(raw?.Grupos_raciales),
        Ataques_especiales: normalizeRacialesContextuales(raw?.Ataques_especiales),
        Armas_naturales: leerArmasNaturalesPlantilla(raw?.Armas_naturales),
        Prerrequisitos_flags: normalizePrerrequisitosFlags(raw?.Prerrequisitos_flags),
        Prerrequisitos: partes.Prerrequisitos,
        Compatibilidad_tipos: partes.Compatibilidad_tipos,
    };
}

export function normalizePlantillaApi(raw: any): Plantilla {
    return construirPlantilla(raw, {
        Dotes: toDoteContextualArray(raw?.Dotes),
        Subtipos: normalizeSubtipoRefsApi(raw?.Subtipos),
        Prerrequisitos: normalizePrerrequisitosApi(raw?.Prerrequisitos),
        Compatibilidad_tipos: normalizeCompatibilidadesApi(raw?.Prerrequisitos),
    });
}

function normalizePrerrequisitos(raw: any): PlantillaPrerrequisitos {
    return {
        actitud_requerido: toArray(raw?.actitud_requerido),
        actitud_prohibido: toArray(raw?.actitud_prohibido),
        alineamiento_requerido: toArray(raw?.alineamiento_requerido),
        caracteristica: toArray(raw?.caracteristica),
        criaturas_compatibles: toArray(raw?.criaturas_compatibles),
        nivel_lanzador: toArray(raw?.nivel_lanzador),
        dote: toArray(raw?.dote),
        tamano_minimo: toArray(raw?.tamano_minimo),
        tamano_maximo: toArray(raw?.tamano_maximo),
        dg: toArray(raw?.dg),
        subtipo: toArray(raw?.subtipo),
        subtipo_prohibido: toArray(raw?.subtipo_prohibido),
        nivel_de_clase: toArray(raw?.nivel_de_clase),
        lanzar_poder_psionico_nivel: toArray(raw?.lanzar_poder_psionico_nivel),
        plantilla: toArray(raw?.plantilla),
    };
}

function getNumberFromCandidates(raw: any, candidates: string[]): number {
    if (!raw || typeof raw !== "object")
        return 0;

    for (const key of candidates) {
        if (!(key in raw))
            continue;
        const value = raw[key as keyof typeof raw];
        if (typeof value === "object" && value !== null) {
            const nested = toNumber((value as any).Id);
            if (nested > 0)
                return nested;
        }
        const n = toNumber(value);
        if (n > 0)
            return n;
    }

    return 0;
}

function getTextFromCandidates(raw: any, candidates: string[]): string {
    if (!raw || typeof raw !== "object")
        return "";

    for (const key of candidates) {
        if (!(key in raw))
            continue;
        const value = raw[key as keyof typeof raw];
        if (typeof value === "object" && value !== null) {
            const nested = toText((value as any).Nombre);
            if (nested.trim().length > 0)
                return nested;
        }
        const text = toText(value).trim();
        if (text.length > 0)
            return text;
    }

    return "";
}

function normalizeCompatibilidades(prerrequisitosRaw: any): PlantillaCompatibilidadTipo[] {
    const source = toArray(prerrequisitosRaw?.criaturas_compatibles);

    return source.map((item: any) => {
        const idTipoComp = getNumberFromCandidates(item, [
            "Id_tipo_compatible",
            "id_tipo_compatible",
            "Id_tipo_comp",
            "id_tipo_comp",
            "Id_tipo",
            "id_tipo",
            "i",
            "id",
            "Id",
        ]);
        const idTipoNuevo = getNumberFromCandidates(item, [
            "Id_tipo_nuevo",
            "id_tipo_nuevo",
            "Id_nuevo",
            "id_nuevo",
            "Id_tipo_resultante",
            "id_tipo_resultante",
            "Id_nuevo_tipo",
            "id_nuevo_tipo",
        ]);

        return {
            Id_tipo_comp: idTipoComp,
            Id_tipo_nuevo: idTipoNuevo,
            Tipo_comp: getTextFromCandidates(item, ["Tipo_comp", "tipo_comp", "Tipo_compatible", "tipo_compatible", "Nombre_tipo_comp", "nombre_tipo_comp"]),
            Tipo_nuevo: getTextFromCandidates(item, ["Tipo_nuevo", "tipo_nuevo", "Nombre_tipo_nuevo", "nombre_tipo_nuevo"]),
            Tipo_nuevo_comodin: leerComodin(item?.Tipo_nuevo_comodin),
            Opcional: toNumber(item?.opcional ?? item?.o),
        };
    }).filter(item => item.Id_tipo_comp > 0);
}

/** Mapper permisivo de la caché de la RTDB, mientras haya productores con los nombres antiguos. */
export function normalizePlantilla(raw: any): Plantilla {
    return construirPlantilla(raw, {
        Dotes: toDoteContextualArray(raw?.Dotes ?? raw?.DotesContextuales),
        Subtipos: normalizeSubtipoRefArray(raw?.Subtipos ?? raw?.subtipos),
        Prerrequisitos: normalizePrerrequisitos(raw?.Prerrequisitos),
        Compatibilidad_tipos: normalizeCompatibilidades(raw?.Prerrequisitos),
    });
}
