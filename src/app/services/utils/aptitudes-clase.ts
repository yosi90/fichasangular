import { unirLista } from 'src/app/components/detalles/ficha/ficha';
import { ArmaNatural } from 'src/app/interfaces/arma-natural';
import { Clase, ClaseConjuroRef, ClaseEspecialNivel, ClaseNivelConjuroRequisito } from 'src/app/interfaces/clase';
import { CARACTERISTICAS, Caracteristica } from 'src/app/interfaces/caracteristica';
import { EspecialClaseDetalle, EspecialDoteDeLista, EspecialExtraRef, EspecialNivelesComoClase, EspecialPrerrequisitos } from 'src/app/interfaces/especial';
import { leerArmasNaturales } from 'src/app/services/utils/armas-naturales';
import { apilarPorTipo } from 'src/app/services/utils/bonificadores-apilados';
import { caracteristicaPorId } from 'src/app/services/utils/caracteristicas';
import { idNombre, primerEntero, toArray, toBoolean, toInt, toText } from 'src/app/services/utils/normalizacion';
import { porNombre } from 'src/app/services/utils/orden-texto';
import { MotivosPrerrequisitos, compararActitud } from 'src/app/services/utils/prerrequisitos-evaluacion';
import { frasePrerrequisito, grupoOpcionalPrerrequisito } from 'src/app/services/utils/prerrequisito-frase';
import { tieneTextoVisible } from 'src/app/services/utils/texto-visible';
import { ContextoDeRequisitosDeExtra, motivosDelExtra } from 'src/app/services/utils/requisitos-de-extras';
import type { ClaseEspecialExtraPendiente, SeleccionExtrasEspecialesClase } from 'src/app/services/nuevo-personaje.service';

/*
 * Lo que las aptitudes de una clase cambian en la creación (guía `docs/publica/CLASES_PROPIAS_FRONT.md`), siempre desde
 * los datos, nunca por el nombre ni el id de una clase, una aptitud o una dote:
 * - una aptitud puede pedir una actitud (`Prerrequisitos.actitud_requerido` / `actitud_prohibido`): la senda esandy del
 *   convocador divino, un alineamiento bueno;
 * - una aptitud puede sumar conjuros a la lista de la clase (`Conjuros.Listado_por_especial`), algunos solo con un extra
 *   que se elige al tomarla (el elemento de la senda del asenda: `extrasElegiblesEspecial`);
 * - un nivel de conjuro de la clase puede pedir una aptitud o una dote (`Conjuros.Niveles_con_requisito`);
 * - una aptitud puede cambiar el tamaño (`Tamano_pasos`; ver `tamano-efectivo.ts`);
 * - una aptitud puede mejorar la armadura natural (`Armadura_natural`, o la cifra de su extra con `Extra_da_armnat`);
 * - una aptitud puede sumar a la CA (`Ca`, la cifra de su extra con `Extra_da_ca` y el modificador de su característica
 *   `Id_caracteristica_ca`: el bonificador a la CA del monje) y a la velocidad en tierra (la cifra de su extra con
 *   `Extra_da_vel`: el movimiento rápido del monje y del bárbaro), con su tipo (`Tipo_bonificador`: de dos de un tipo que
 *   no se apila, la mayor; `sumarPorTipoDeBonificador`) y sumando niveles a la tabla de otra clase (`Niveles_como_clase`:
 *   el discípulo del ojo, como monje; `nivelesComoClaseEspecialNivel`);
 * - una aptitud puede mejorar unas habilidades (`Habilidades`, sus rangos: el bonificador de habilidad del engendro
 *   vampírico), dar una reducción del daño (la de su extra con `Extra_da_rd`: «5/plateada») y dar armas naturales
 *   (`Armas_naturales`, con el daño de su extra si no traen el suyo: el golpetazo de las clases de monstruo).
 */

/** Una aptitud especial que tiene el personaje: su id y el de su extra (0 o sin él, ninguno). */
export interface AptitudDelPersonaje {
    id: number;
    idExtra?: number | null;
}

/** Los prerrequisitos de actitud de un especial (`Prerrequisitos` de `GET /clases/habilidades` y del de cada nivel). */
export function normalizarPrerrequisitosEspecial(raw: any): EspecialPrerrequisitos {
    return {
        actitud_requerido: toArray(raw?.actitud_requerido),
        actitud_prohibido: toArray(raw?.actitud_prohibido),
    };
}

/** El especial de un nivel de la clase (`Desglose_niveles[].Especiales[].Especial`, que la web guarda tal cual). */
function especialDelNivel(especialNivel: ClaseEspecialNivel | null | undefined): Record<string, any> {
    return (especialNivel?.Especial ?? {}) as Record<string, any>;
}

/** Las categorías de tamaño que suma el especial de un nivel de la clase (`Modificadores.Tamano_pasos`). */
export function pasosTamanoEspecialNivel(especialNivel: ClaseEspecialNivel | null | undefined): number {
    return toInt(especialDelNivel(especialNivel)?.['Modificadores']?.['Tamano_pasos']);
}

/** Las columnas de características del especial de un nivel de la clase (`Modificadores.Fuerza`…); 0 las que no da. */
export function modificadoresCaracteristicaEspecialNivel(especialNivel: ClaseEspecialNivel | null | undefined): Record<Caracteristica, number> {
    const modificadores = especialDelNivel(especialNivel)?.['Modificadores'] ?? {};
    return Object.fromEntries(CARACTERISTICAS.map((key) => [key, toInt(modificadores?.[key])])) as Record<Caracteristica, number>;
}

/**
 * Lo que el especial de un nivel de la clase suma a la armadura natural del personaje que lo tiene con el extra `extra`:
 * su columna (`Modificadores.Armadura_natural`: los +2 de «Cuerpo férreo» del guardaespaldas) o, si la cifra la da el
 * extra (`Extras_soportados.Extra_da_armnat`: el «+1» del discípulo del ojo), la de ese extra. 0 si no da.
 */
export function armaduraNaturalEspecialNivel(especialNivel: ClaseEspecialNivel | null | undefined, extra: string | null | undefined): number {
    const especial = especialDelNivel(especialNivel);
    const columna = toInt(especial?.['Modificadores']?.['Armadura_natural']);
    if (columna !== 0)
        return columna;
    return especial?.['Extras_soportados']?.['Extra_da_armnat'] === true ? primerEntero(extra) ?? 0 : 0;
}

/**
 * Lo que el especial de un nivel de la clase suma a la CA del personaje que lo tiene con el extra `extra`, sin su
 * característica: su columna (`Modificadores.Ca`) y, si la cifra la da el extra (`Extras_soportados.Extra_da_ca`: el «+1»
 * del monje 5), la de ese extra. Sin tipo: se apila (Manual del jugador, pág. 41).
 */
export function caEspecialNivel(especialNivel: ClaseEspecialNivel | null | undefined, extra: string | null | undefined): number {
    const especial = especialDelNivel(especialNivel);
    const delExtra = especial?.['Extras_soportados']?.['Extra_da_ca'] === true ? primerEntero(extra) ?? 0 : 0;
    return toInt(especial?.['Modificadores']?.['Ca']) + delExtra;
}

/** La característica que el especial de un nivel suma a la CA (`Modificadores.Id_caracteristica_ca`: la Sabiduría del
 * monje); `null` si ninguna. */
export function caracteristicaCaEspecialNivel(especialNivel: ClaseEspecialNivel | null | undefined): Caracteristica | null {
    return caracteristicaPorId(toInt(especialDelNivel(especialNivel)?.['Modificadores']?.['Id_caracteristica_ca']));
}

/** Los pies que el especial de un nivel suma a la velocidad en tierra con el extra `extra` (`Extra_da_vel`: los 10' del
 * movimiento rápido); 0 si no da. */
export function velocidadEspecialNivel(especialNivel: ClaseEspecialNivel | null | undefined, extra: string | null | undefined): number {
    return especialDelNivel(especialNivel)?.['Extras_soportados']?.['Extra_da_vel'] === true ? primerEntero(extra) ?? 0 : 0;
}

/**
 * Los PG de más que da el especial de un nivel con el extra `extra` (`Extra_da_pg`: Ignorar castigo, «+12 PG»; tanda 8a
 * de las reglas épicas); 0 si no da. El extra es el total a ese nivel, no se suman.
 */
export function pgEspecialNivel(especialNivel: ClaseEspecialNivel | null | undefined, extra: string | null | undefined): number {
    return especialDelNivel(especialNivel)?.['Extras_soportados']?.['Extra_da_pg'] === true ? primerEntero(extra) ?? 0 : 0;
}

/** El tipo de bonificador de lo que suma el especial de un nivel a la CA y a la velocidad (`Tipo_bonificador`, API
 * 1.32.0); `null`, sin tipo. */
export function tipoBonificadorEspecialNivel(especialNivel: ClaseEspecialNivel | null | undefined): { Id: number; Apila: boolean; } | null {
    const tipo = especialDelNivel(especialNivel)?.['Tipo_bonificador'];
    const id = toInt(tipo?.Id);
    return id > 0 ? { Id: id, Apila: tipo?.Apila === true } : null;
}

/**
 * La suma de unas cifras con su tipo de bonificador, como la API (`utils/cifras_de_aptitudes.py`), con la regla de
 * siempre (`apilarPorTipo`): las sin tipo o de un tipo que se apila se suman; de las de un tipo que no se apila, la mayor
 * (el movimiento rápido del monje y el del puño sagrado, de mejora, no se suman; el del bárbaro, sin tipo, sí; Manual
 * del jugador, págs. 305 y 307) y el peor penalizador.
 */
export function sumarPorTipoDeBonificador(partes: Array<{ tipo: { Id: number; Apila: boolean; } | null; valor: number; }>): number {
    return apilarPorTipo(partes.map(({ tipo, valor }) => ({ idTipo: tipo?.Id ?? 0, apila: !tipo || tipo.Apila, valor })))
        .reduce((total, parte) => total + parte.valor, 0);
}

/**
 * `Niveles_como_clase` de un especial (API 1.32.0; cachés `especiales` 13 y `clases` 40), la única lectura de la web: la
 * del detalle del especial (`especial.service.ts`) y la de los especiales de la tabla de una clase
 * (`nivelesComoClaseEspecialNivel`). Sin la aptitud o la clase, la fila no cuenta; sin dato, ninguna.
 */
export function leerNivelesComoClase(raw: unknown): EspecialNivelesComoClase[] {
    return toArray<any>(raw).flatMap((item) => {
        const especial = idNombre(item?.Especial);
        const clase = idNombre(item?.Clase);
        return especial && clase ? [{ Especial: especial, Clase: clase, Aun_sin_niveles: toBoolean(item?.Aun_sin_niveles) }] : [];
    });
}

/**
 * Las aptitudes de otra clase a las que quien tiene el especial de un nivel suma los niveles de las clases que se lo dan
 * (`Niveles_como_clase`, API 1.32.0): el discípulo del ojo, al movimiento rápido del monje, también sin niveles de monje
 * (`Aun_sin_niveles`); el monje tatuado, solo si ya los tiene.
 */
export function nivelesComoClaseEspecialNivel(especialNivel: ClaseEspecialNivel | null | undefined): EspecialNivelesComoClase[] {
    return leerNivelesComoClase(especialDelNivel(especialNivel)?.['Niveles_como_clase']);
}

/** Los ids de los especiales que da la tabla de una clase, uno por cada vez que sale. */
function idsDeLaTabla(clase: Clase | null | undefined): number[] {
    return (clase?.Desglose_niveles ?? []).flatMap((nivel) => (nivel?.Especiales ?? []).map((especialNivel) => toInt(especialDelNivel(especialNivel)?.['Id'])));
}

/** Las clases que dan cada especial en su tabla, por su id y en orden alfabético. */
export function clasesPorAptitud(clases: Clase[] | null | undefined): Map<number, { id: number; nombre: string; }[]> {
    const porAptitud = new Map<number, { id: number; nombre: string; }[]>();
    for (const clase of [...(clases ?? [])].filter((una) => toInt(una?.Id) > 0).sort(porNombre)) {
        for (const id of new Set(idsDeLaTabla(clase)))
            if (id > 0)
                porAptitud.set(id, [...(porAptitud.get(id) ?? []), { id: toInt(clase.Id), nombre: clase.Nombre }]);
    }
    return porAptitud;
}

/** Los ids de las clases del catálogo que dan en su tabla el especial `idEspecial`. */
export function clasesQueDanLaAptitud(clases: Clase[] | null | undefined, idEspecial: number): number[] {
    return (clases ?? [])
        .filter((clase) => idsDeLaTabla(clase).includes(idEspecial))
        .map((clase) => toInt(clase?.Id));
}

/**
 * El especial `idEspecial` de la tabla de `clase` a su nivel `nivel`: el de la fila más alta a la que llega, con su extra,
 * que es el total a ese nivel (el movimiento rápido del monje 6.º, «20'»); `null` si no llega a ninguna.
 */
export function especialDeLaTablaAlNivel(clase: Clase | null | undefined, idEspecial: number, nivel: number): ClaseEspecialNivel | null {
    let encontrado: ClaseEspecialNivel | null = null;
    let nivelEncontrado = 0;
    (clase?.Desglose_niveles ?? []).forEach((fila) => {
        const nivelFila = toInt(fila?.Nivel);
        if (nivelFila > nivel || nivelFila < nivelEncontrado)
            return;
        const especialNivel = (fila?.Especiales ?? []).find((e) => toInt(especialDelNivel(e)?.['Id']) === idEspecial);
        if (especialNivel) {
            encontrado = especialNivel;
            nivelEncontrado = nivelFila;
        }
    });
    return encontrado;
}

/** Una habilidad que mejora el especial de un nivel de la clase (`Especial.Habilidades`). */
export interface HabilidadDeAptitud {
    Id_habilidad: number;
    Habilidad: string;
    /** La especialidad (Saber (naturaleza)); `null` sin ella. */
    Id_extra: number | null;
    Extra: string;
    Rangos: number;
}

/**
 * Las habilidades que mejora el especial de un nivel de la clase, con sus rangos (`Especial.Habilidades`, de
 * `especiales_habilidades`: +2 a siete habilidades el «Bonificador de habilidad (Engendro vampírico)»). Sin las de 0.
 */
export function habilidadesEspecialNivel(especialNivel: ClaseEspecialNivel | null | undefined): HabilidadDeAptitud[] {
    return toArray(especialDelNivel(especialNivel)?.['Habilidades'])
        .map((habilidad) => ({
            Id_habilidad: toInt(habilidad?.Id_habilidad),
            Habilidad: toText(habilidad?.Habilidad).trim(),
            Id_extra: toInt(habilidad?.Id_extra, -1) > 0 ? toInt(habilidad.Id_extra) : null,
            Extra: toText(habilidad?.Extra).trim(),
            Rangos: toInt(habilidad?.Rangos),
        }))
        .filter((habilidad) => habilidad.Id_habilidad > 0 && habilidad.Rangos !== 0);
}

/**
 * La reducción del daño que da el especial de un nivel de la clase al personaje que lo tiene con el extra `extra`: si la
 * cifra la da el extra (`Extras_soportados.Extra_da_rd`: «5/plateada» del engendro, «3/-» de la momia), ese extra; `''`
 * si no da o el extra no lleva una cifra.
 */
export function reduccionDanoEspecialNivel(especialNivel: ClaseEspecialNivel | null | undefined, extra: string | null | undefined): string {
    const especial = especialDelNivel(especialNivel);
    const texto = toText(extra).trim();
    return especial?.['Extras_soportados']?.['Extra_da_rd'] === true && (primerEntero(texto) ?? 0) > 0 ? texto : '';
}

/** Los dados de un texto («1d6», «2d4+1»); `null` si no los lleva. */
function dadosDe(texto: string | null | undefined): string | null {
    return /\d+d\d+(?:[+-]\d+)?/i.exec(toText(texto))?.[0] ?? null;
}

/**
 * Las armas naturales que da el especial de un nivel de la clase al personaje que lo tiene con el extra `extra`
 * (`Especial.Armas_naturales`): las que no traen su daño llevan el del extra, que crece con la clase (el golpetazo, 1d4 a
 * 1.er nivel y 1d6 a 7.º, como el «Impacto sin arma» del monje).
 */
export function armasNaturalesEspecialNivel(especialNivel: ClaseEspecialNivel | null | undefined, extra: string | null | undefined): ArmaNatural[] {
    return leerArmasNaturales(especialDelNivel(especialNivel)?.['Armas_naturales'])
        .map((arma) => ({ ...arma, Dano: arma.Dano ?? dadosDe(extra) }));
}

/** Los prerrequisitos de actitud del especial de un nivel de la clase. */
export function prerrequisitosEspecialNivel(especialNivel: ClaseEspecialNivel | null | undefined): EspecialPrerrequisitos {
    return normalizarPrerrequisitosEspecial(especialDelNivel(especialNivel)?.['Prerrequisitos']);
}

/** Si un especial tiene algún prerrequisito de actitud. */
export function tienePrerrequisitosActitud(prerrequisitos: EspecialPrerrequisitos | null | undefined): boolean {
    return (prerrequisitos?.actitud_requerido?.length ?? 0) + (prerrequisitos?.actitud_prohibido?.length ?? 0) > 0;
}

/**
 * Si el alineamiento básico (1-9) cumple los prerrequisitos de actitud de un especial, con los motivos («No cumple:
 * Cualquier alineamiento bueno») si no. Las alternativas (el mismo `Opcional` > 0) bastan con una; sin alineamiento no
 * se cumple ninguno.
 */
export function evaluarActitudEspecial(
    prerrequisitos: EspecialPrerrequisitos | null | undefined,
    idAlineamientoBasico: number
): { cumple: boolean; motivos: string[]; } {
    const motivos = new MotivosPrerrequisitos();
    const registrar = (clave: 'actitud_requerido' | 'actitud_prohibido', prohibido: boolean) =>
        toArray<Record<string, any>>(prerrequisitos?.[clave]).forEach((entrada) => motivos.registrar({
            grupoOpcional: grupoOpcionalPrerrequisito(entrada),
            ...compararActitud(entrada, idAlineamientoBasico, prohibido),
            frase: frasePrerrequisito(clave, entrada),
            clave,
        }));
    registrar('actitud_requerido', false);
    registrar('actitud_prohibido', true);
    motivos.cerrarGrupos();
    const todos = [...motivos.fail, ...motivos.unknown];
    return { cumple: todos.length < 1, motivos: Array.from(new Set(todos)) };
}

/** Un extra que se puede elegir para una aptitud especial: su id y su nombre. */
export interface ExtraElegibleEspecial {
    id: number;
    nombre: string;
    /** La energía que da (tanda 8y: el aire de la especialidad elemental, electricidad); sin el campo, ninguna. */
    energia?: { Id: number; Nombre: string; } | null;
}

const ELECCIONES_EN_LETRA = ['', 'una', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez'];

/**
 * Lo que dice una fila «Elegir» de varias elecciones (`Elecciones`, tanda 8x; E3 de la revisión del máster de la 8x):
 * «elige dos» (el brujo arcano, *El arcano completo*, pág. 8); `''` con una.
 */
export function textoDeElecciones(elecciones: unknown): string {
    const n = toInt(elecciones);
    return n > 1 ? `elige ${ELECCIONES_EN_LETRA[n] ?? n}` : '';
}

/** El título del selector de una de esas elecciones: «Resistencia a la energía (1 de 2)»; con una, solo el nombre. */
export function tituloDeLaEleccion(pendiente: { nombre: string; eleccion?: number; elecciones?: number; }): string {
    const total = toInt(pendiente.elecciones);
    return total > 1 ? `${pendiente.nombre} (${Math.max(1, toInt(pendiente.eleccion))} de ${total})` : pendiente.nombre;
}

/** Cuántos extras distintos se eligen en una fila «Elegir» de la tabla de una clase (`Elecciones`, tanda 8x): de 1 a 10. */
export function eleccionesDeLaFila(fila: { Elecciones?: unknown; } | null | undefined): number {
    return Math.max(1, Math.min(10, toInt(fila?.Elecciones) || 1));
}

/**
 * El extra de cada aptitud o dote del nivel con «Elegir» (el elemento de la senda del asenda, el Gran arcano del archimago,
 * la Soltura del anacoreta de las nubes), el mismo en la creación y en las sesiones (E8 de la revisión del máster de la
 * 8x): los de una aptitud, sus extras elegibles (`extrasElegiblesEspecial`, sin los que ya tiene con la clase del nivel,
 * `idsYaTomados`, ni los elegidos en este mismo nivel); los de una dote, los que trae (`opciones`). Cada pantalla abre su
 * selector (`elegir`, con el título de `tituloDeLaEleccion`: «(1 de 2)») y su aviso si no queda ninguno (`sinExtras`).
 * `null` si se cierra un selector o no hay nada que elegir.
 */
export async function elegirExtrasDeLosPendientes(
    pendientes: readonly ClaseEspecialExtraPendiente[],
    pantalla: {
        idsYaTomados: (idEspecial: number, idClase: number) => number[];
        cargarEspecial: (idEspecial: number) => Promise<ReglasDelExtraDeAptitud | null | undefined>;
        /** Las energías que eligió con esa dote (tanda 8y: *Sustitución de energía*, para la especialidad elemental). */
        energiasDeLaDote?: (idDote: number) => number[];
        /** Lo del personaje para lo que pide cada extra (tanda 11). */
        requisitosDeLosExtras?: () => ContextoDeRequisitosDeExtra;
        sinExtras: (pendiente: ClaseEspecialExtraPendiente) => Promise<unknown>;
        elegir: (pendiente: ClaseEspecialExtraPendiente, titulo: string, extras: ExtraElegibleEspecial[]) => Promise<ExtraElegibleEspecial | null | undefined>;
    },
): Promise<SeleccionExtrasEspecialesClase | null> {
    const selecciones: SeleccionExtrasEspecialesClase = {};
    // Las aptitudes, leídas antes: la que toma su extra de otra del mismo nivel (`Extras_de`) se elige después de ella (la
    // expulsión del clérigo, tras su conversión espontánea; tanda 11).
    const detalles = new Map<string, ReglasDelExtraDeAptitud | null | undefined>();
    for (const pendiente of pendientes)
        if (!pendiente.opciones)
            detalles.set(pendiente.clave, await pantalla.cargarEspecial(pendiente.idEspecial));
    for (const pendiente of ordenarPorSusOrigenes(pendientes, detalles)) {
        const elegidosEnEsteNivelCon = (idEspecial: number) => Object.entries(selecciones)
            .filter(([clave]) => pendientes.find((p) => p.clave === clave)?.idEspecial === idEspecial)
            .map(([, elegido]) => elegido.idExtra);
        const detalle = detalles.get(pendiente.clave);
        const extras = pendiente.opciones ?? extrasDeLaAptitudConSusReglas(detalle, {
            ...pantalla,
            // Los terrenos de la familiaridad elegidos en este mismo nivel también valen para la mejorada (tanda 8z).
            idsYaTomados: (idEspecial, idClase) => [...pantalla.idsYaTomados(idEspecial, idClase), ...elegidosEnEsteNivelCon(idEspecial)],
        }, [...pantalla.idsYaTomados(pendiente.idEspecial, pendiente.idClase ?? 0), ...elegidosEnEsteNivelCon(pendiente.idEspecial)],
        pendiente.nivel);
        if (extras.length < 1) {
            await pantalla.sinExtras(pendiente);
            return null;
        }
        // La de una sola elección que ya tiene fijado su extra (la expulsión, con la energía de su conversión) no se pregunta.
        const elegido: ExtraElegibleEspecial | null | undefined = detalle?.Una_eleccion === true && extras.length === 1
            ? extras[0]
            : await pantalla.elegir(pendiente, tituloDeLaEleccion(pendiente), extras);
        if (!elegido)
            return null;
        selecciones[pendiente.clave] = { idExtra: elegido.id, extra: elegido.nombre, ...(elegido.energia !== undefined ? { energia: elegido.energia } : {}) };
    }
    return selecciones;
}

/**
 * Los pendientes en su orden, salvo que uno tome su extra de otro del mismo nivel (`Extras_de`): ese, detrás (la expulsión
 * del clérigo, tras la conversión espontánea de la que toma su energía).
 */
export function ordenarPorSusOrigenes<T extends { clave: string; idEspecial: number; }>(
    pendientes: readonly T[],
    detalles: ReadonlyMap<string, Pick<ReglasDelExtraDeAptitud, 'Extras_de'> | null | undefined>,
): T[] {
    const origenesDe = (p: T) => toArray(detalles.get(p.clave)?.Extras_de).map((o) => toInt(o?.Id));
    const salida: T[] = [];
    const quedan = [...pendientes];
    while (quedan.length > 0) {
        const i = quedan.findIndex((p) => !quedan.some((q) => q !== p && origenesDe(p).includes(q.idEspecial)));
        salida.push(...quedan.splice(i >= 0 ? i : 0, 1));
    }
    return salida;
}

/** Lo de una aptitud que decide qué extras se le ofrecen (`extrasDeLaAptitudConSusReglas`). */
export type ReglasDelExtraDeAptitud = Pick<EspecialClaseDetalle, 'Extras' | 'Energia_de_la_dote' | 'Extras_compartidos_con'
    | 'Extras_de' | 'Repite_mismo_extra_cada_niveles' | 'Una_eleccion'> & { Id?: number; };

/** Lo que miran las reglas de los extras de una aptitud: lo que ya tiene y, si lo da, lo que piden sus extras (tanda 11). */
export interface ReglasDeLosExtrasDeAptitud {
    idsYaTomados: (idEspecial: number, idClase: number) => number[];
    energiasDeLaDote?: (idDote: number) => number[];
    /** Lo del personaje para lo que pide cada extra (`requisitos-de-extras.ts`); sin él, no se mira. */
    requisitosDeLosExtras?: () => ContextoDeRequisitosDeExtra;
}

/**
 * Cuántas veces puede tener el mismo extra una elección hecha a ese nivel de su clase, con `Repite_mismo_extra_cada_niveles`
 * (tanda 8z; `tope_al_nivel` de `utils/extras_de_especial.py`): `ceil(nivel / cada) - 1`. Con 10, la familiaridad con el
 * terreno mejorada lleva un terreno a +2 entre el 11.º y el 20.º (una mejora) y a +3 entre el 21.º y el 30.º (dos).
 */
export function topeDelMismoExtraAlNivel(nivel: number, cada: number): number {
    return cada > 0 ? Math.max(0, Math.ceil(toInt(nivel) / cada) - 1) : 0;
}

/**
 * Los extras elegibles de una aptitud (`extrasElegiblesEspecial`) con lo que la ata a otra (tanda 8y; la misma regla que
 * `utils/extras_de_especial.py` de la API): sin los extras ya elegidos con `Extras_compartidos_con` (la familiaridad con el
 * terreno planario no repite un terreno de la otra) y, con `Energia_de_la_dote`, solo los que dan una energía elegida con
 * esa dote (la especialidad elemental, con *Sustitución de energía*). Con `Extras_de` (tanda 8z), solo los ya elegidos
 * con alguna de esas aptitudes (la familiaridad con el terreno mejorada, los terrenos de la familiaridad y de la
 * planaria) y, con `Repite_mismo_extra_cada_niveles` y el nivel de la clase en esta elección (`nivelClase`), solo los que
 * aún no llegan a su tope a ese nivel (`topeDelMismoExtraAlNivel`); sin el nivel, sin tope (la API lo comprueba igual).
 * Con `requisitosDeLosExtras` (tanda 11), sin los que no cumplen lo que piden (`Prerrequisitos` del extra) ni los que su
 * deidad no deja (`Extras_devotos`: los clérigos de Wee Jas). Con `Una_eleccion` (C2 de la revisión del máster de la tanda
 * 11), el extra es uno por personaje: si ya lo tiene con otra clase, o con una aptitud que cumple como ella
 * (`extrasDeUnaEleccion`), solo ese, que manda sobre `Extras_de` (el clérigo bueno vuelto muerto viviente reprende y sigue
 * convirtiendo en curar); y el que ya tiene no se quita de la lista. Cada extra que da una energía, con su `energia`.
 */
export function extrasDeLaAptitudConSusReglas(
    especial: ReglasDelExtraDeAptitud | null | undefined,
    reglas: ReglasDeLosExtrasDeAptitud,
    idsYaTomados: Iterable<number>,
    nivelClase: number | null = null,
): ExtraElegibleEspecial[] {
    const tomados = Array.from(idsYaTomados, (id) => toInt(id));
    const compartida = toInt(especial?.Extras_compartidos_con?.Id);
    const deLaOtra = compartida > 0 ? new Set(reglas.idsYaTomados(compartida, 0)) : new Set<number>();
    const unaEleccion = especial?.Una_eleccion === true;
    const deSusOrigenes = extrasDeSusOrigenes(especial, reglas);
    // En una de una sola elección, solo los extras suyos de sus orígenes (no los comodines) y, sin ninguno (no tiene su
    // conversión espontánea), cualquiera: la misma regla que `fallo_de_una_eleccion` de la API.
    const suyos = unaEleccion ? new Set(extrasElegiblesEspecial(especial).map((e) => e.id)) : null;
    const deLosOrigenesValidos = deSusOrigenes === null ? null : suyos ? deSusOrigenes.filter((id) => suyos.has(id)) : deSusOrigenes;
    const deLosOrigenes = deLosOrigenesValidos === null || (unaEleccion && deLosOrigenesValidos.length < 1) ? null : new Set(deLosOrigenesValidos);
    const cada = toInt(especial?.Repite_mismo_extra_cada_niveles);
    const tope = cada > 0 && toInt(nivelClase) > 0 ? topeDelMismoExtraAlNivel(toInt(nivelClase), cada) : null;
    const idDote = toInt(especial?.Energia_de_la_dote?.Id);
    const energias = idDote > 0 && reglas.energiasDeLaDote ? new Set(reglas.energiasDeLaDote(idDote)) : null;
    const energiaDe = new Map(toArray(especial?.Extras).map((e) => [toInt(e?.Id_extra), e?.Energia ?? null] as const));
    const contexto = reglas.requisitosDeLosExtras?.() ?? null;
    const requisitosDe = new Map(toArray(especial?.Extras).map((e) => [toInt(e?.Id_extra), e?.Prerrequisitos ?? null] as const));
    const fijados = unaEleccion ? extrasDeUnaEleccion(especial, reglas, contexto) : new Set<number>();
    return extrasElegiblesEspecial(especial, unaEleccion ? [] : tomados)
        .filter((extra) => contexto === null || motivosDelExtra(toInt(especial?.Id), extra.id, requisitosDe.get(extra.id), contexto).length < 1)
        .filter((extra) => !deLaOtra.has(extra.id))
        .filter((extra) => fijados.size > 0 ? fijados.has(extra.id) : deLosOrigenes === null || deLosOrigenes.has(extra.id))
        .filter((extra) => tope === null || tomados.filter((id) => id === extra.id).length < tope)
        .filter((extra) => energias === null || !energiaDe.get(extra.id) || energias.has(toInt(energiaDe.get(extra.id)!.Id)))
        .map((extra) => {
            const energia = energiaDe.get(extra.id);
            return energia ? { ...extra, energia } : extra;
        });
}

/**
 * Los extras que ya fijan una aptitud de una sola elección (`Una_eleccion`, tanda 11): los que tiene con ella, con cualquier
 * clase (`idsYaTomados` con 0), y los de las aptitudes que cumplen como ella (las de `requisitosDeLosExtras`, con su
 * `Cumple_como`: la reprensión del protosacerdote, energía negativa). Solo sus extras elegibles: no los comodines.
 */
export function extrasDeUnaEleccion(
    especial: Pick<ReglasDelExtraDeAptitud, 'Extras' | 'Id'> | null | undefined,
    reglas: { idsYaTomados: (idEspecial: number, idClase: number) => number[]; },
    contexto: Pick<ContextoDeRequisitosDeExtra, 'aptitudes'> | null,
): Set<number> {
    const id = toInt(especial?.Id);
    const suyos = new Set(extrasElegiblesEspecial(especial).map((e) => e.id));
    if (id <= 0)
        return new Set();
    const ya = [
        ...reglas.idsYaTomados(id, 0),
        ...toArray(contexto?.aptitudes).filter((a) => toInt(a?.id) === id).map((a) => toInt(a?.idExtra)),
    ];
    return new Set(ya.filter((x) => suyos.has(toInt(x))).map((x) => toInt(x)));
}

/**
 * Los extras ya elegidos con las aptitudes de `Extras_de` de una aptitud (tanda 8z: los terrenos de la familiaridad y de la
 * planaria, para la familiaridad con el terreno mejorada), uno por cada vez que se eligió; `null` si no tiene `Extras_de`.
 */
export function extrasDeSusOrigenes(
    especial: Pick<ReglasDelExtraDeAptitud, 'Extras_de'> | null | undefined,
    reglas: { idsYaTomados: (idEspecial: number, idClase: number) => number[]; },
): number[] | null {
    const origenes = toArray(especial?.Extras_de).map((o) => toInt(o?.Id)).filter((id) => id > 0);
    return origenes.length > 0 ? origenes.flatMap((id) => reglas.idsYaTomados(id, 0).map((x) => toInt(x))) : null;
}

/**
 * Si quitar una vez el extra `idExtra` de la aptitud `idOrigen` deja fuera de su regla el que eligió una aptitud con
 * `Extras_de` (`especial`, con sus extras elegidos en `suyos`): lo eligió, `idOrigen` es uno de sus orígenes y ninguno
 * le da otra vez ese extra. La misma regla que `extrasDeLaAptitudConSusReglas`; la usa el reciclaje de rasgos (C1 de la
 * revisión del máster de la 8z: el terreno de la familiaridad que mejoró la familiaridad mejorada no se cambia).
 */
export function loNecesitaPorSusExtras(
    especial: Pick<ReglasDelExtraDeAptitud, 'Extras_de'> | null | undefined,
    reglas: { idsYaTomados: (idEspecial: number, idClase: number) => number[]; },
    suyos: Iterable<number>,
    idOrigen: number,
    idExtra: number,
): boolean {
    const extra = toInt(idExtra);
    const esOrigen = toArray(especial?.Extras_de).some((o) => toInt(o?.Id) === toInt(idOrigen));
    if (!esOrigen || extra <= 0 || !Array.from(suyos, (id) => toInt(id)).includes(extra))
        return false;
    return (extrasDeSusOrigenes(especial, reglas) ?? []).filter((id) => id === extra).length < 2;
}

/**
 * Los extras que se pueden elegir para una aptitud cuyo extra se elige al tomarla (`Extra_comodin` «elegir» en la tabla
 * de la clase), en el orden del especial (`Orden`): los `Extras` de `GET /clases/habilidades/<id>` sin los comodines
 * («Elegir», «Cualquiera») ni los que ya tiene el personaje en esa aptitud, salvo los que se pueden elegir otra vez
 * (`Repetible` del extra: la misma categoría de *Entrenamiento de especialista*, que se apila; E10 de la revisión de la 8g,
 * antes se deducía de `Habilidades_por_extra`) hasta sus `Veces_maximas` (Q1 de las correcciones del máster a la 8h:
 * *Alcance arcano*, dos). Es del extra y no de la aptitud: `Repite_mismo_extra` lo tiene también *Gran arcano*, cuyas
 * arcanas no se repiten todas. `idsYaTomados`, uno por cada vez que lo tiene.
 */
export function extrasElegiblesEspecial(
    especial: Pick<EspecialClaseDetalle, 'Extras'> | null | undefined,
    idsYaTomados: Iterable<number> = []
): ExtraElegibleEspecial[] {
    const veces = new Map<number, number>();
    for (const id of idsYaTomados)
        veces.set(toInt(id), (veces.get(toInt(id)) ?? 0) + 1);
    const agotado = (extra: EspecialExtraRef, id: number) => {
        const tomadas = veces.get(id) ?? 0;
        if (tomadas < 1)
            return false;
        if (extra?.Repetible !== true)
            return true;
        const tope = toInt(extra?.Veces_maximas);
        return tope >= 2 && tomadas >= tope;
    };
    const elegibles: Array<ExtraElegibleEspecial & { orden: number; }> = [];
    toArray(especial?.Extras).forEach((extra) => {
        const id = toInt(extra?.Id_extra);
        const nombre = `${extra?.Extra ?? ''}`.trim();
        if (extra?.Extra_comodin || id <= 0 || nombre.length < 1 || agotado(extra, id)
            || elegibles.some((item) => item.id === id))
            return;
        elegibles.push({ id, nombre, orden: toInt(extra?.Orden) });
    });
    return elegibles
        .sort((a, b) => a.orden - b.orden)
        .map(({ id, nombre }) => ({ id, nombre }));
}

function tieneAptitud(aptitudes: AptitudDelPersonaje[], idEspecial: number, idExtra: number | null): boolean {
    return idEspecial > 0 && aptitudes.some((aptitud) => toInt(aptitud?.id) === idEspecial
        && (idExtra === null || toInt(aptitud?.idExtra) === idExtra));
}

/** Los conjuros de la lista de la clase que da cada aptitud que tiene el personaje (y su extra, si lo pide). */
export function conjurosDeAptitudes(clase: Clase | null | undefined, aptitudes: AptitudDelPersonaje[]): ClaseConjuroRef[] {
    return toArray(clase?.Conjuros?.Listado_por_especial)
        .filter((ref) => tieneAptitud(aptitudes, toInt(ref?.Especial?.Id), ref?.Extra ? toInt(ref.Extra.Id) : null))
        .map(({ Id, Nombre, Nivel, Espontaneo }) => ({ Id, Nombre, Nivel, Espontaneo }));
}

/**
 * La lista de conjuros de la clase para el personaje, sin repetir conjuros y por este orden (el de la API al comprar en
 * la tienda del libro): la suya (`Listado`), la de sus aptitudes y la de su clase de origen (`Clase_origen`), si la da.
 * Un conjuro es espontáneo si lo es su fila o la de una aptitud que tiene, con su extra (tanda 11: *Curar heridas leves*,
 * en el clérigo que canaliza energía positiva): de uno repetido se queda la primera fila, espontánea si lo es la de una
 * de sus aptitudes.
 */
export function listadoConjurosClase(
    clase: Clase | null | undefined,
    aptitudes: AptitudDelPersonaje[],
    claseOrigen: Clase | null = null
): ClaseConjuroRef[] {
    const deSusAptitudes = conjurosDeAptitudes(clase, aptitudes);
    const espontaneos = new Set(deSusAptitudes.filter((ref) => ref?.Espontaneo === true).map((ref) => toInt(ref?.Id)));
    const ids = new Set<number>();
    return [...toArray(clase?.Conjuros?.Listado), ...deSusAptitudes, ...toArray(claseOrigen?.Conjuros?.Listado)]
        .filter((ref) => {
            const id = toInt(ref?.Id);
            if (ids.has(id))
                return false;
            ids.add(id);
            return true;
        })
        .map((ref) => espontaneos.has(toInt(ref?.Id)) && ref.Espontaneo !== true ? { ...ref, Espontaneo: true } : ref);
}

/**
 * Los niveles de conjuro de la clase que el personaje no tiene porque piden una aptitud o una dote que no tiene
 * (`Conjuros.Niveles_con_requisito`; varias filas del mismo nivel son alternativas). Sin filas, ninguno.
 */
export function nivelesConjuroSinRequisito(
    clase: Clase | null | undefined,
    idsEspeciales: Iterable<number>,
    idsDotes: Iterable<number>
): Set<number> {
    const especiales = new Set(Array.from(idsEspeciales, (id) => toInt(id)).filter((id) => id > 0));
    const dotes = new Set(Array.from(idsDotes, (id) => toInt(id)).filter((id) => id > 0));
    const porNivel = new Map<number, ClaseNivelConjuroRequisito[]>();
    toArray(clase?.Conjuros?.Niveles_con_requisito).forEach((fila) => {
        const nivel = toInt(fila?.Nivel, -1);
        if (nivel >= 0)
            porNivel.set(nivel, [...(porNivel.get(nivel) ?? []), fila]);
    });
    const bloqueados = new Set<number>();
    porNivel.forEach((filas, nivel) => {
        const cumple = filas.some((fila) => (fila.Especial && especiales.has(toInt(fila.Especial.Id)))
            || (fila.Dote && dotes.has(toInt(fila.Dote.Id))));
        if (!cumple)
            bloqueados.add(nivel);
    });
    return bloqueados;
}

/** Lo que pide un nivel de conjuro con requisito, en texto («Implante craneal o Ingeniería mágica»); vacío si no pide nada. */
export function textoRequisitoNivelConjuro(clase: Clase | null | undefined, nivel: number): string {
    return unirLista(toArray(clase?.Conjuros?.Niveles_con_requisito)
        .filter((fila) => toInt(fila?.Nivel, -1) === nivel)
        .map((fila) => `${fila.Especial?.Nombre ?? fila.Dote?.Nombre ?? ''}`.trim())
        .filter((nombre) => nombre.length > 0), 'o');
}

/**
 * Lo que suma a sus habilidades la aptitud con el extra elegido (`Habilidades_por_extra`: *Entrenamiento de especialista*
 * del infiltrado épico, +3 a las de la categoría; tanda 8g), por cada vez que la eligió con ese extra (`veces`: la misma
 * categoría dos veces se apila). Con la forma de `habilidadesEspecialNivel` (sus `Rangos`, el bonificador por las veces).
 */
export function habilidadesPorExtraDeLaAptitud(especial: Record<string, any> | null | undefined, idExtra: number, veces: number): HabilidadDeAptitud[] {
    if (veces <= 0 || idExtra <= 0)
        return [];
    return toArray(especial?.['Habilidades_por_extra'])
        .filter((fila) => toInt(fila?.Id_extra) === idExtra)
        .map((fila) => ({
            Id_habilidad: toInt(fila?.Id_habilidad),
            Habilidad: toText(fila?.Habilidad).trim(),
            Id_extra: null,
            Extra: '',
            Rangos: toInt(fila?.Bonificador) * veces,
        }))
        .filter((habilidad) => habilidad.Id_habilidad > 0 && habilidad.Rangos !== 0);
}

/**
 * La lista cerrada de dotes de una aptitud que da una dote (`Dotes_lista` del especial; tanda 8g, dictamen B: la dote
 * adicional del ronin y la del mago elfo), o `null` si no la tiene (entonces, la del tipo de `tipoDeDoteDeLaAptitud`).
 * Con todas sus filas `Excluida` (tanda 9), es la de las que no puede elegir de su tipo (`esListaDeExcluidas`).
 */
export function listaDeDotesDeLaAptitud(especial: unknown): EspecialDoteDeLista[] | null {
    const lista = toArray((especial as Record<string, any> | null | undefined)?.['Dotes_lista'])
        .map((item: any) => ({
            Id_dote: toInt(item?.Id_dote),
            Dote: `${item?.Dote ?? ''}`.trim(),
            Id_extra: Math.max(0, toInt(item?.Id_extra)),
            Extra: item?.Extra === null || item?.Extra === undefined ? null : `${item.Extra}`.trim(),
            ...(item?.Excluida === true ? { Excluida: true } : {}),
        }))
        .filter((item) => item.Id_dote > 0);
    return lista.length > 0 ? lista : null;
}

/**
 * Si la lista de la aptitud es la de las dotes que no puede elegir (todas sus filas `Excluida`; tanda 9: el caballero
 * zhayino, una de guerrero salvo *Especialización con un arma*): entonces el hueco conserva su tipo.
 */
export function esListaDeExcluidas(lista: readonly EspecialDoteDeLista[] | null | undefined): boolean {
    return !!lista && lista.length > 0 && lista.every((item) => item.Excluida === true);
}

/**
 * Por qué `dote` (con `idExtra`, si ya se sabe) no va en el hueco de una aptitud con la lista cerrada `lista`
 * (`listaDeDotesDeLaAptitud`), o `null` si va (o si el hueco no tiene lista). Una fila con `Id_extra` 0 admite cualquier
 * extra de la dote; con uno, solo ese. Con la lista de las excluidas (`esListaDeExcluidas`; tanda 9), al revés: no va la
 * que está en ella (con cualquier extra, o con el suyo).
 */
export function motivoFueraDeLaListaDeLaAptitud(lista: EspecialDoteDeLista[] | null | undefined, idDote: number, nombreDote: string,
    idExtra: number | null = null): string | null {
    if (!lista || lista.length < 1)
        return null;
    const filas = lista.filter((item) => item.Id_dote === toInt(idDote));
    if (esListaDeExcluidas(lista)) {
        const excluida = filas.find((item) => item.Id_extra <= 0 || (idExtra !== null && item.Id_extra === toInt(idExtra)));
        if (!excluida)
            return null;
        const nombre = nombreDote || excluida.Dote;
        return excluida.Id_extra > 0 && excluida.Extra ? `En este hueco no va ${nombre} con ${excluida.Extra}.` : `En este hueco no va ${nombre}.`;
    }
    if (filas.length < 1)
        return `En este hueco solo va una de su lista: ${Array.from(new Set(lista.map((item) => item.Dote))).join(', ')}.`;
    if (idExtra === null || toInt(idExtra) <= 0 || filas.some((item) => item.Id_extra <= 0 || item.Id_extra === toInt(idExtra)))
        return null;
    return `En este hueco, ${nombreDote} solo va con ${unirLista(filas.map((item) => item.Extra ?? '').filter((e) => e.length > 0), 'o')}.`;
}

/**
 * Si la aptitud de una fila de la tabla de una clase (`Especial` de la caché `clases`) tiene un detalle que diga algo: lo
 * que no tiene descripción no se pulsa (los catálogos, como los lee la persona; tanda 8z). Sin el dato (la fila no trae
 * `Descripcion`), se da por sí.
 */
export function aptitudConDescripcion(especial: Record<string, any> | null | undefined): boolean {
    return !especial || !('Descripcion' in especial) || tieneTextoVisible(especial['Descripcion']);
}

/** Las de cada clase del catálogo, que no cambia por dentro: la vista previa de la creación las pide en cada revisión. */
const SIN_DESCRIPCION_DE_LA_CLASE = new WeakMap<Clase, number[]>();

function aptitudesSinDescripcionDeLaClase(clase: Clase): number[] {
    let ids = SIN_DESCRIPCION_DE_LA_CLASE.get(clase);
    if (!ids) {
        ids = [
            ...(clase.Desglose_niveles ?? []).flatMap((nivel) => nivel?.Especiales ?? []),
            ...(clase.Sustituciones ?? []).flatMap((juego) => juego?.Niveles ?? []).flatMap((nivel) => nivel?.Especiales ?? []),
        ].map((especialNivel) => especialDelNivel(especialNivel))
            .filter((especial) => toInt(especial?.['Id']) > 0 && !aptitudConDescripcion(especial))
            .map((especial) => toInt(especial['Id']));
        SIN_DESCRIPCION_DE_LA_CLASE.set(clase, ids);
    }
    return ids;
}

/**
 * Los ids de las aptitudes de las tablas de esas clases (y de sus niveles de sustitución) que se sabe que no tienen
 * descripción (`aptitudConDescripcion`): las listas que solo traen su id y su nombre (la ficha del personaje, lo que da
 * según una ex clase) no las dejan pulsar.
 */
export function aptitudesSinDescripcion(clases: ReadonlyArray<Clase | null | undefined> | null | undefined): Set<number> {
    return new Set((clases ?? []).flatMap((clase) => clase ? aptitudesSinDescripcionDeLaClase(clase) : []));
}
