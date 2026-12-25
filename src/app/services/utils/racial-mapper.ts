import { modificadoresDeCaracteristicaDe } from 'src/app/services/utils/modificadores-de-caracteristica';
import { normalizarRcFormulas } from 'src/app/services/utils/resistencia-conjuros';
import { Conjuro } from "src/app/interfaces/conjuro";
import { RacialBonificadorCondicional, RacialBonificadorContra, RacialCuentaComo, RacialDetalle, RacialProgresion, RacialProgresionVelocidad } from "src/app/interfaces/racial";
import { toArray, toBoolean, toInt, toNullableText, toNumber, toNumberOrNull, idNombre, idNombres, toText } from 'src/app/services/utils/normalizacion';
import { normalizeConjuroLegacy } from './conjuro-mapper';
import { cifraFichaObjetivo, normalizeTipoBonificador } from './equipo-mapper';
import { normalizarEsenciaRasgo, normalizarRacialMoldeado } from './incarnum-mapper';
import { normalizarLineaDeSangre } from './linea-de-sangre-mapper';
import { normalizarResistenciasEnergia } from './resistencias-energia';
import { camposDeEfectosEnergia } from './vulnerabilidades-energia';

function toOptionalNumber(value: any): number {
    const n = Number(value);
    if (!Number.isFinite(n))
        return 0;
    return Math.max(0, Math.trunc(n));
}

function pick(raw: any, ...keys: string[]): any {
    if (!raw || typeof raw !== "object")
        return undefined;
    for (const key of keys) {
        if (Object.prototype.hasOwnProperty.call(raw, key))
            return raw[key];
    }
    return undefined;
}

/**
 * Lo que trae un racial en una raza por edades y en la ficha (dragones jugables, `docs/publica/DRAGONES_FRONT.md`): la
 * característica de su CD, su cifra a esa edad, la categoría en la que se ganó y la CD ya calculada; y los puntos de poder. Igual en la API, la
 * caché y la ficha; sin dato, cada campo es `null`.
 */
export function camposEdadRacial(raw: any): Pick<RacialDetalle, 'Caracteristica_cd' | 'Cd_dg_totales' | 'Cd_bonificador' | 'Puntos_poder' | 'Puntos_poder_por_nivel'
    | 'Valor' | 'Categoria_edad' | 'Cd'> {
    return {
        Caracteristica_cd: idNombre(raw?.Caracteristica_cd, { filtro: 'conIdONombre' }),
        // Si la CD cuenta todos los DG del personaje (caché `razas` 29); sin el campo, no.
        Cd_dg_totales: toBoolean(raw?.Cd_dg_totales),
        // Lo que se suma además a la CD (caché `razas` 42, API 1.34.0); sin el campo, 0.
        Cd_bonificador: toInt(raw?.Cd_bonificador),
        // Los puntos de poder que da a la reserva (caché `razas` 56, API 1.81.0); sin los campos, 0.
        Puntos_poder: toInt(raw?.Puntos_poder),
        Puntos_poder_por_nivel: toInt(raw?.Puntos_poder_por_nivel),
        Valor: toNullableText(raw?.Valor),
        Categoria_edad: idNombre(raw?.Categoria_edad, { filtro: 'conIdONombre' }),
        Cd: toNumberOrNull(raw?.Cd),
        ...(toArray(raw?.Cd_dotes).length > 0
            ? { Cd_dotes: toArray(raw.Cd_dotes).map((d: any) => ({ Dote: toText(d?.Dote), Bonificador: toInt(d?.Bonificador) })) }
            : {}),
    };
}

/** Las velocidades de un personaje, como se llaman en la ficha y en la progresión de un rasgo. */
export const TIPOS_VELOCIDAD: readonly RacialProgresionVelocidad['Tipo'][] = ['Correr', 'Nadar', 'Volar', 'Trepar', 'Excavar'];

/**
 * La `Progresion` de un racial (lo que da o cambia a N DG o a nivel N), igual en la API, la caché y la ficha.
 * `normalizarGana` mapea el rasgo que gana (el mapper estricto de HTTP o el permisivo de la caché); una fila sin
 * `Desde` válido se descarta.
 */
export function normalizarProgresionRacial(raw: any, normalizarGana: (gana: any) => RacialDetalle): RacialProgresion[] {
    return toArray(raw)
        .filter((fila: any) => fila && typeof fila === 'object' && Number(fila.Desde) >= 1)
        .map((fila: any) => {
            const velocidad = fila.Velocidad && typeof fila.Velocidad === 'object' ? fila.Velocidad : null;
            const tipo = TIPOS_VELOCIDAD.find(t => t === velocidad?.Tipo);
            return {
                Medida: fila.Medida === 'nivel' || fila.Medida === 'linea' ? fila.Medida : 'dg',
                Desde: Math.trunc(Number(fila.Desde)),
                Gana: fila.Gana && typeof fila.Gana === 'object' ? { ...normalizarGana(fila.Gana), Progresion: [] } : null,
                Sustituye: idNombre(fila.Sustituye, { filtro: 'conIdONombre' }),
                Tipo_dote: idNombre(fila.Tipo_dote, { filtro: 'conIdONombre' }),
                Velocidad: tipo ? { Tipo: tipo, Pies: toNumber(velocidad.Pies), Maniobrabilidad: idNombre(velocidad.Maniobrabilidad, { filtro: 'conIdONombre' }), ...(toBoolean(velocidad.Se_suma) ? { Se_suma: true } : {}), ...(toBoolean(velocidad.Como_terrestre) ? { Como_terrestre: true } : {}), ...(toInt(velocidad.Pies_si_la_tiene) > 0 ? { Pies_si_la_tiene: toInt(velocidad.Pies_si_la_tiene) } : {}) } : null,
                Valor: toNullableText(fila.Valor),
                Elige_opcional: toNumber(fila.Elige_opcional) > 0 ? Math.trunc(toNumber(fila.Elige_opcional)) : null,
                // Una opción de una elección (API 1.82.0), solo si lo es.
                ...(toInt(fila.Alternativa) > 0 ? { Alternativa: toInt(fila.Alternativa), Condicion: toNullableText(fila.Condicion) } : {}),
                Frase: toText(fila.Frase),
            } as RacialProgresion;
        });
}

const CATALOGOS_CONTRA: RacialBonificadorContra['Catalogo'][] = ['tipo_criatura', 'subtipo', 'raza'];
const CATALOGOS_CUENTA_COMO: RacialCuentaComo['Catalogo'][] = ['raza', 'tipo_criatura'];

/**
 * Las criaturas `{ Catalogo, Id, Nombre }` de una lista (las de `Contra` y las de `Cuenta_como`, con la misma forma): una
 * de un catálogo que no está en `catalogos` se descarta.
 */
function criaturasDeCatalogos<C extends string>(lista: unknown[], catalogos: readonly C[]): { Catalogo: C; Id: number; Nombre: string; }[] {
    return lista
        .filter((c: any) => catalogos.includes(c?.Catalogo))
        .map((c: any) => ({ Catalogo: c.Catalogo, Id: toNumber(c.Id), Nombre: toText(c.Nombre).trim() }));
}

/**
 * El «cuenta como» de un racial (`Cuenta_como`: las razas y los tipos como los que cuenta), igual en la API, la caché y
 * la ficha: uno de un catálogo que no se conoce o sin id se descarta.
 */
export function normalizarCuentaComo(raw: any): RacialCuentaComo[] {
    return toArray(raw).flatMap((fila: any) => {
        const subtipos = idNombres(fila?.Subtipos);
        return criaturasDeCatalogos([fila], CATALOGOS_CUENTA_COMO)
            .filter((c) => c.Id > 0)
            .map((c) => (subtipos.length > 0 ? { ...c, Subtipos: subtipos } : c));
    });
}

/**
 * Contra qué criaturas cuenta un bonificador condicional (`Contra` del racial y `contra` de la ficha, con la misma forma):
 * una de un catálogo que no se conoce se descarta.
 */
export function normalizarContraBonificador(lista: unknown[]): RacialBonificadorContra[] {
    return criaturasDeCatalogos(lista, CATALOGOS_CONTRA);
}

/**
 * Los `Bonificadores_condicionales` de un racial (lo que suma solo en un caso), igual en la API, la caché y la ficha.
 * Uno sin objetivo o con cantidad 0 se descarta, y una criatura de un catálogo que no se conoce, también.
 */
export function normalizarBonificadoresCondicionales(raw: any): RacialBonificadorCondicional[] {
    return toArray(raw)
        .filter((b: any) => b && typeof b === 'object' && idNombre(b.Objetivo, { filtro: 'conIdONombre' }) !== null && toNumber(b.Cantidad) !== 0)
        .map((b: any) => ({
            Objetivo: { ...idNombre(b.Objetivo, { filtro: 'conIdONombre' })!, Cifra_ficha: cifraFichaObjetivo(b.Objetivo?.Cifra_ficha) },
            // La misma lectura que el tipo de un modificador de un objeto (una sola forma en el contrato).
            Tipo_bonificador: normalizeTipoBonificador(b.Tipo_bonificador)
                ?? { Id: 0, Nombre: '', Apila: false, Cuenta_toque: true, Cuenta_desprevenido: true, Campo_ficha: null },
            Cantidad: toNumber(b.Cantidad),
            Condicion: toNullableText(b.Condicion),
            Contra: normalizarContraBonificador(toArray(b.Contra)),
            Caracteristica: idNombre(b.Caracteristica, { filtro: 'conIdONombre' }),
            Cantidad_del_valor: toBoolean(b.Cantidad_del_valor),
            Tope_dg: toBoolean(b.Tope_dg),
            Frase: toText(b.Frase).trim(),
        }));
}

export function normalizeRacial(raw: any): RacialDetalle {
    const dotesRaw = pick(raw, "Dotes", "dotes", "dot");
    const habilidadesRaw = pick(raw, "Habilidades", "habilidades", "hab");
    const baseHabilidadesRaw = pick(habilidadesRaw, "Base", "base", "b");
    const customHabilidadesRaw = pick(habilidadesRaw, "Custom", "custom", "c");
    const caracteristicasRaw = pick(raw, "Caracteristicas", "caracteristicas", "car");
    const salvacionesRaw = pick(raw, "Salvaciones", "salvaciones", "sal");
    const sortilegasRaw = pick(raw, "Sortilegas", "sortilegas", "sor");
    const ataquesRaw = pick(raw, "Ataques", "ataques", "ata");
    const flagsRaw = pick(raw, "Prerrequisitos_flags", "prerrequisitos_flags", "pres_c", "prf");
    const prerrequisitosRaw = pick(raw, "Prerrequisitos", "prerrequisitos", "pres", "pre");

    return {
        Id: toNumber(pick(raw, "Id", "id", "i")),
        Nombre: toText(pick(raw, "Nombre", "nombre", "n")),
        Descripcion: toText(pick(raw, "Descripcion", "descripcion", "d")),
        Oficial: toBoolean(pick(raw, "Oficial", "oficial", "o"), true),
        Origen: toText(raw?.Origen ?? raw?.origen).trim(),
        Opcional: toOptionalNumber(pick(raw, "Opcional", "opcional", "o")),
        // Tanda 8y (caché `razas` 53): lo que sube el ajuste si se elige y si su energía es la de otro rasgo.
        ...camposDeEleccionRacial(raw),
        Dotes: toArray(dotesRaw).map((item: any) => ({
            Id_dote: toNumber(pick(item, "Id_dote", "id_dote", "id_d", "id")),
            Dote: toText(pick(item, "Dote", "dote", "Nombre", "nombre", "n")),
            Id_extra: toNumber(pick(item, "Id_extra", "id_extra", "i_ex", "ie")),
            Extra: toText(pick(item, "Extra", "extra", "x")),
            ...(toBoolean(item?.Otra_si_la_tiene) ? { Otra_si_la_tiene: true } : {}),
        })),
        Habilidades: {
            Base: toArray(baseHabilidadesRaw),
            Custom: toArray(customHabilidadesRaw),
        },
        // Las de «solo entrenada» que deja usar sin rangos (API 1.24.0, caché `razas` 39); sin id, fuera.
        Habilidades_sin_entrenar: idNombres(pick(raw, "Habilidades_sin_entrenar")),
        Caracteristicas: toArray(caracteristicasRaw),
        Salvaciones: toArray(salvacionesRaw),
        Sortilegas: toArray(sortilegasRaw).map((item: any) => ({
            Conjuro: normalizeConjuroLegacy(pick(item, "Conjuro", "conjuro", "c")),
            Nivel_lanzador: toText(pick(item, "Nivel_lanzador", "nivel_lanzador", "nl")),
            Usos_diarios: toText(pick(item, "Usos_diarios", "usos_diarios", "ud")),
        })),
        Ataques: toArray(ataquesRaw).map((item: any) => ({
            Descripcion: toText(pick(item, "Descripcion", "descripcion", "d")),
        })),
        Esencia: normalizarEsenciaRasgo(pick(raw, "Esencia")),
        Moldeado: normalizarRacialMoldeado(pick(raw, "Moldeado")),
        ...camposEdadRacial(raw),
        Cuenta_como: normalizarCuentaComo(pick(raw, "Cuenta_como")),
        // Un ataque especial de la raza (B8 (5)): solo si es verdad.
        ...(toBoolean(pick(raw, "Ataque_especial"), false) ? { Ataque_especial: true } : {}),
        ...(toBoolean(raw?.De_aptitud, false) ? { De_aptitud: true, Nivel_de_su_clase: toInt(raw?.Nivel_de_su_clase) } : {}),
        Prerrequisitos_flags: {
            raza: toBoolean(pick(flagsRaw, "raza", "r")),
            caracteristica_minima: toBoolean(pick(flagsRaw, "caracteristica_minima", "caracteristica", "c")),
        },
        Prerrequisitos: {
            raza: toArray(pick(prerrequisitosRaw, "raza", "r")),
            caracteristica: toArray(pick(prerrequisitosRaw, "caracteristica", "caracteristicas", "c")),
        },
        Progresion: normalizarProgresionRacial(pick(raw, "Progresion"), normalizeRacial),
        Bonificadores_condicionales: normalizarBonificadoresCondicionales(pick(raw, "Bonificadores_condicionales")),
        // Las resistencias a la energía que da el rasgo (cachés `razas` 52, `monstruos` 38 y `plantillas` 33; tanda 8w).
        Resistencias_energia: normalizarResistenciasEnergia(pick(raw, "Resistencias_energia")),
        // Las energías a las que hace vulnerable e inmune (cachés `razas` 54, `monstruos` 40 y `plantillas` 34; tanda 8z).
        ...camposDeEfectosEnergia(raw),
    };
}

type CamposDeEleccion = 'Ajuste_nivel' | 'Energia_elegida' | 'Energia' | 'Reduccion_dano' | 'Resistencia_conjuros' | 'Rc_formulas'
    | 'Linea_de_sangre' | 'Armadura_natural' | 'Modificadores_de_caracteristica' | 'Sentido' | 'Alcance_pies' | 'Alcance_sin_mejorar'
    | 'Pies_si_lo_tiene' | 'Pies_de_mas' | 'Caracteristica_sortilegas' | 'Cd_sortilegas';

/**
 * Los campos de un rasgo que la mayoría no tiene (`CamposDeEleccion`), solo si los lleva: los leen la caché de razas y la ficha de la API (`normalizeRacialApi` de `raza-mapper.ts`).
 */
export function camposDeEleccionRacial(raw: any): Pick<RacialDetalle, CamposDeEleccion> {
    const salida: Pick<RacialDetalle, CamposDeEleccion> = modificadoresDeCaracteristicaDe(raw);
    if (toInt(raw?.Ajuste_nivel) > 0)
        salida.Ajuste_nivel = toInt(raw.Ajuste_nivel);
    if (toBoolean(raw?.Energia_elegida))
        salida.Energia_elegida = true;
    if (raw?.Energia !== undefined)
        salida.Energia = idNombre(raw.Energia);
    // La reducción del daño que da (E4 de la revisión del máster de la 8y: la del fey'ri, «10/mágica»).
    if (toText(raw?.Reduccion_dano).trim().length > 0)
        salida.Reduccion_dano = toText(raw.Reduccion_dano).trim();
    // Y la resistencia a conjuros (la pixi de su clase de monstruo, «15 + niveles de otras clases»).
    if (toText(raw?.Resistencia_conjuros).trim().length > 0)
        salida.Resistencia_conjuros = toText(raw.Resistencia_conjuros).trim();
    const rcFormulas = normalizarRcFormulas(raw?.Rc_formulas);
    if (rcFormulas.length > 0)
        salida.Rc_formulas = rcFormulas;
    // La línea de sangre que es y la armadura natural que suma (caché `razas` 57, API 1.82.0).
    const linea = normalizarLineaDeSangre(raw?.Linea_de_sangre);
    if (linea)
        salida.Linea_de_sangre = linea;
    if (toInt(raw?.Armadura_natural) > 0)
        salida.Armadura_natural = toInt(raw.Armadura_natural);
    // El sentido que es con su alcance y la CD de sus sortílegas (cachés `razas` 59 y `raciales` 5).
    const sentido = idNombre(raw?.Sentido);
    if (sentido)
        salida.Sentido = sentido;
    (['Alcance_pies', 'Alcance_sin_mejorar', 'Pies_si_lo_tiene', 'Pies_de_mas'] as const).filter((campo) => toInt(raw?.[campo]) > 0)
        .forEach((campo) => salida[campo] = toInt(raw[campo]));
    const caracteristica = idNombre(raw?.Caracteristica_sortilegas);
    if (caracteristica)
        salida.Caracteristica_sortilegas = caracteristica;
    if (toText(raw?.Cd_sortilegas).trim().length > 0)
        salida.Cd_sortilegas = toText(raw.Cd_sortilegas).trim();
    return salida;
}

export function normalizeRaciales(raw: any): RacialDetalle[] {
    return toArray(raw).map(normalizeRacial);
}

export function createRacialPlaceholder(nombre: string, id: number = 0): RacialDetalle {
    return normalizeRacial({
        Id: id,
        Nombre: nombre,
    });
}
