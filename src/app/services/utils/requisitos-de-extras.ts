import { ExtraDeLosDevotos } from 'src/app/interfaces/deidad';
import { CumpleComo, RequisitosDeExtra } from 'src/app/interfaces/especial';
import { ConjuroEspontaneoCon } from 'src/app/interfaces/conjuro';
import { idNombre, toArray, toBoolean, toInt, toText } from 'src/app/services/utils/normalizacion';
import { cumpleActitud } from 'src/app/services/utils/alineamiento-contrato';
import { ClaseConNivel, compararNivelDeClase, MotivosPrerrequisitos } from 'src/app/services/utils/prerrequisitos-evaluacion';

/**
 * Lo que pide elegir un extra de una aptitud o de una dote (reglas épicas, tanda 11; la misma regla que
 * `utils/requisitos_de_extras.py` de la API, que lo vuelve a comprobar con `400 extra_sin_requisitos`): niveles de una
 * clase (el *don divino* del hierofante, con niveles de clérigo), otra aptitud con su extra (contando las que cumplen como
 * ella) o no tener una actitud, tampoco su deidad (la energía positiva del clérigo, ni maligno ni de una deidad maligna).
 * Y la deidad que fija el extra a sus devotos (`Extras_devotos`: los clérigos legales neutrales de Wee Jas, energía
 * negativa), que manda sobre lo que pide la actitud. La web no ofrece el extra que no cumple.
 */

/** Lo del personaje que miran los requisitos de un extra. */
export interface ContextoDeRequisitosDeExtra {
    /** Sus clases con su nivel (`nivelesDeClaseParaPrerrequisitos`). */
    nivelesDeClase: ReadonlyArray<ClaseConNivel>;
    /** Sus aptitudes (con las que cumplen como otras ya puestas: `conLasQueCumplenComo`), con su extra. */
    aptitudes: ReadonlyArray<{ id: number; idExtra?: number | null; }>;
    /** Su alineamiento básico (1-9; 0, sin él). */
    idBasico: number;
    /** El alineamiento básico de su deidad (0, sin ella). */
    idBasicoDeLaDeidad: number;
    /** Su deidad, con lo que fija a sus devotos; `null`, ninguna. */
    deidad: { Nombre: string; Extras_devotos?: ExtraDeLosDevotos[]; } | null;
}

/** `Prerrequisitos` de un extra (o de `Prerrequisitos_por_extra`) leído de la API; `null` si no pide nada. */
export function leerRequisitosDeExtra(raw: unknown): RequisitosDeExtra | null {
    const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, any>;
    const salida: RequisitosDeExtra = {
        nivel_de_clase: toArray(r['nivel_de_clase']).map((i: any) => ({
            Id_clase: toInt(i?.Id_clase), Clase: toText(i?.Clase), Nivel: toInt(i?.Nivel), Opcional: toInt(i?.Opcional), Frase: toText(i?.Frase),
        })).filter((i) => i.Id_clase > 0),
        clase_especial: toArray(r['clase_especial']).map((i: any) => ({
            Id_especial: toInt(i?.Id_especial), Especial: toText(i?.Especial), Id_extra: Math.max(0, toInt(i?.Id_extra)),
            Extra: toText(i?.Extra) || null, Opcional: toInt(i?.Opcional), Frase: toText(i?.Frase),
        })).filter((i) => i.Id_especial > 0),
        actitud_prohibido: toArray(r['actitud_prohibido']).map((i: any) => ({
            Id_actitud: toInt(i?.Id_actitud), Actitud: toText(i?.Actitud), Tambien_la_deidad: toBoolean(i?.Tambien_la_deidad),
            Opcional: toInt(i?.Opcional), Frase: toText(i?.Frase),
        })).filter((i) => i.Id_actitud > 0),
    };
    return frasesDeRequisitos(salida).length > 0 ? salida : null;
}

/**
 * `Cumple_como` de una aptitud con el extra con el que la cumple (tanda 11: *Reprender muertos vivientes*, como *Expulsar o
 * reprender muertos vivientes* con *Energía negativa*), o `null`.
 */
export function leerCumpleComo(raw: any): CumpleComo | null {
    const como = idNombre(raw);
    if (!como)
        return null;
    const extra = idNombre(raw?.Extra);
    return extra ? { ...como, Extra: extra } : como;
}

/** `Extras_devotos` de una deidad leído de la API. */
export function leerExtrasDeLosDevotos(raw: unknown): ExtraDeLosDevotos[] {
    return toArray(raw).map((x: any) => ({
        Especial: idNombre(x?.Especial) ?? { Id: 0, Nombre: '' },
        Extra: idNombre(x?.Extra) ?? { Id: 0, Nombre: '' },
        Alineamiento: idNombre(x?.Alineamiento),
        Frase: toText(x?.Frase),
    })).filter((x) => x.Especial.Id > 0 && x.Extra.Id > 0);
}

/** `Espontaneo_con` de un nivel de clase de un conjuro leído de la API (sin el campo, ninguno). */
export function leerEspontaneoCon(raw: unknown): ConjuroEspontaneoCon[] {
    return toArray(raw).map((x: any) => ({
        Especial: idNombre(x?.Especial) ?? { Id: 0, Nombre: '' },
        Extra: idNombre(x?.Extra),
        Frase: toText(x?.Frase),
    })).filter((x) => x.Especial.Id > 0);
}

/** Lo que pide elegir el extra `idExtra` de una dote (`Prerrequisitos_por_extra`), o `null`. */
export function requisitosDelExtraDeDote(
    dote: { Prerrequisitos_por_extra?: { Id_extra: number; Prerrequisitos: RequisitosDeExtra; }[]; } | null | undefined,
    idExtra: number,
): RequisitosDeExtra | null {
    return toArray(dote?.Prerrequisitos_por_extra).find((fila) => toInt(fila?.Id_extra) === toInt(idExtra))?.Prerrequisitos ?? null;
}

/** Las frases de lo que pide un extra, en el orden de la API («Clérigo de nivel 1»), cada una tal cual. */
export function frasesDeRequisitos(requisitos: RequisitosDeExtra | null | undefined): string[] {
    return condicionesDe(requisitos).map((i) => i.Frase);
}

/**
 * Lo que pide un extra en una línea, como Companion (`Detalles.requisitosDelExtra`, con el reparto de sus prerrequisitos):
 * las obligatorias (y los grupos de una sola) unidas con «y» y, detrás, cada grupo de alternativas (`Opcional` mayor que 0)
 * con «o» («Clérigo de nivel 1 y Expulsar (Energía negativa) o Reprender»). Vacío si no pide nada.
 */
export function textoDeRequisitos(requisitos: RequisitosDeExtra | null | undefined): string {
    const condiciones = condicionesDe(requisitos);
    const grupos = new Map<number, string[]>();
    condiciones.filter((i) => i.Opcional > 0).forEach((i) => grupos.set(i.Opcional, [...(grupos.get(i.Opcional) ?? []), i.Frase]));
    const ordenados = [...grupos.entries()].sort(([a], [b]) => a - b).map(([, frases]) => frases);
    const obligatorias = [...condiciones.filter((i) => i.Opcional <= 0).map((i) => i.Frase), ...ordenados.filter((g) => g.length === 1).flat()];
    return unirLista([...obligatorias, ...ordenados.filter((g) => g.length > 1).map((frases) => unirLista(frases, 'o'))], 'y');
}

function condicionesDe(requisitos: RequisitosDeExtra | null | undefined): Array<{ Opcional: number; Frase: string; }> {
    return [...toArray(requisitos?.nivel_de_clase), ...toArray(requisitos?.clase_especial), ...toArray(requisitos?.actitud_prohibido)]
        .map((i) => ({ Opcional: toInt(i?.Opcional), Frase: `${i?.Frase ?? ''}`.trim() }))
        .filter((i) => i.Frase.length > 0);
}

/** «a», «a o b», «a, b o c». */
function unirLista(textos: string[], conjuncion: string): string {
    return textos.length < 2 ? textos.join('') : `${textos.slice(0, -1).join(', ')} ${conjuncion} ${textos[textos.length - 1]}`;
}

/**
 * El extra que fija su deidad a los devotos con su alineamiento en esa aptitud (el de su alineamiento antes que el de
 * todos), o `null`.
 */
export function extraFijadoPorLaDeidad(
    contexto: Pick<ContextoDeRequisitosDeExtra, 'deidad' | 'idBasico'>,
    idEspecial: number,
): ExtraDeLosDevotos | null {
    const filas = toArray(contexto.deidad?.Extras_devotos).filter((x) => toInt(x?.Especial?.Id) === toInt(idEspecial));
    return filas.find((x) => x.Alineamiento && toInt(x.Alineamiento.Id) === toInt(contexto.idBasico))
        ?? filas.find((x) => !x.Alineamiento)
        ?? null;
}

/**
 * Por qué no se puede elegir el extra `idExtra` (`[]`, sí): de una aptitud (`idEspecial`, que mira también lo que fija su
 * deidad) o de una dote (`idEspecial` 0), con lo que pide (`requisitos`). Los motivos, «No cumple: Clérigo de nivel 1» o
 * «Los devotos de Wee Jas con su alineamiento eligen Energía negativa».
 */
export function motivosDelExtra(
    idEspecial: number,
    idExtra: number,
    requisitos: RequisitosDeExtra | null | undefined,
    contexto: ContextoDeRequisitosDeExtra,
): string[] {
    const fijado = toInt(idEspecial) > 0 ? extraFijadoPorLaDeidad(contexto, idEspecial) : null;
    if (fijado && toInt(fijado.Extra.Id) !== toInt(idExtra))
        return [`Los devotos de ${contexto.deidad?.Nombre ?? ''} con su alineamiento eligen ${fijado.Extra.Nombre}`];
    if (!requisitos)
        return [];
    const motivos = new MotivosPrerrequisitos();
    const registrar = (cumple: boolean, item: { Opcional: number; Frase: string; }, clave: string) => motivos.registrar({
        grupoOpcional: toInt(item.Opcional), evaluable: true, cumple, razonUnknown: '', frase: item.Frase, clave,
    });
    toArray(requisitos.nivel_de_clase).forEach((item) =>
        registrar(compararNivelDeClase(item, contexto.nivelesDeClase).cumple, item, 'nivel_de_clase'));
    toArray(requisitos.clase_especial).forEach((item) => registrar(contexto.aptitudes.some((a) => toInt(a.id) === toInt(item.Id_especial)
        && (toInt(item.Id_extra) <= 0 || toInt(a.idExtra) === toInt(item.Id_extra))), item, 'clase_especial'));
    // La excepción de su deidad manda sobre lo que pide la actitud (MJ, pág. 33).
    if (!fijado)
        toArray(requisitos.actitud_prohibido).forEach((item) => registrar(!cumpleActitud(item.Id_actitud, contexto.idBasico)
            && !(item.Tambien_la_deidad && cumpleActitud(item.Id_actitud, contexto.idBasicoDeLaDeidad)), item, 'actitud_prohibido'));
    motivos.cerrarGrupos();
    return [...motivos.fail];
}
