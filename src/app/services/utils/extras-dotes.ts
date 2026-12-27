import { ElementoConTipoArma } from './competencias-armas';
import { toBoolean, toInt } from './normalizacion';

/*
 * Los catálogos con los que el motor de la creación ofrece el extra de una dote (el arma, la armadura o el escudo, el
 * grupo, la escuela) y resuelve las competencias por grupo (`NuevoPersonajeService.setCatalogo…Dotes`). Una sola copia
 * para la creación y la subida de nivel, que cargan los mismos catálogos.
 */

interface ElementoDeCatalogo {
    Id?: number | null;
    Nombre?: string | null;
}

/** Un elemento del catálogo como extra de una dote: su id y su nombre (un grupo de armaduras, una escuela). */
export function extraDeDote(elemento: ElementoDeCatalogo | null | undefined): { Id: number; Nombre: string; } {
    return { Id: toInt(elemento?.Id), Nombre: `${elemento?.Nombre ?? ''}`.trim() };
}

/**
 * Un arma o un grupo de armas, con el tipo de arma que es o que cubre (sencilla, marcial, exótica): las competencias
 * por grupo («Todas las armas marciales») lo necesitan (`armasDeGrupos`).
 */
export function extraConTipoArma(
    elemento: (ElementoDeCatalogo & {
        Tipo_arma?: { Id?: number | null; } | null;
        Tipo_arma_alternativo?: { Id?: number | null; } | null;
        Manejo?: { Id?: number | null; } | null;
        Equivalentes?: Array<{ Id?: number | null; }> | null;
        Grupo_competencia?: { Id?: number | null; } | null;
        A_distancia?: boolean | null;
        Arrojadiza?: boolean | null;
        Sin_tirada_de_ataque?: boolean | null;
    }) | null | undefined,
): ElementoConTipoArma {
    const equivalentes = (elemento?.Equivalentes ?? []).map((eq) => toInt(eq?.Id)).filter((id) => id > 0);
    const alternativo = toInt(elemento?.Tipo_arma_alternativo?.Id);
    const grupo = toInt(elemento?.Grupo_competencia?.Id);
    const manejo = toInt(elemento?.Manejo?.Id);
    return {
        ...extraDeDote(elemento), Id_tipo_arma: elemento?.Tipo_arma?.Id ?? null,
        ...(alternativo > 0 ? { Id_tipo_arma_alternativo: alternativo } : {}),
        ...(manejo > 0 ? { Id_manejo: manejo } : {}),
        ...(equivalentes.length > 0 ? { Equivalentes: equivalentes } : {}),
        ...(grupo > 0 ? { Id_grupo_competencia: grupo } : {}),
        // Si es a distancia (el arma cuerpo a cuerpo del aasimar encarnado; tanda 8u).
        ...(toBoolean(elemento?.A_distancia) ? { A_distancia: true } : {}),
        // Si se puede lanzar (Desarmar a distancia; tanda 8v).
        ...(toBoolean(elemento?.Arrojadiza) ? { Arrojadiza: true } : {}),
        // Si no hace tirada de ataque: no vale para Desarmar a distancia (el explosionador de arena; tanda 8w).
        ...(toBoolean(elemento?.Sin_tirada_de_ataque) ? { Sin_tirada_de_ataque: true } : {}),
    };
}

/** Una armadura o un escudo: las dotes de armadura y las de escudo ofrecen cada una lo suyo (`Es_escudo`). */
export function extraDeArmadura(
    armadura: (ElementoDeCatalogo & { Es_escudo?: boolean | null; }) | null | undefined,
): { Id: number; Nombre: string; Es_escudo: boolean; } {
    return { ...extraDeDote(armadura), Es_escudo: toBoolean(armadura?.Es_escudo) };
}
