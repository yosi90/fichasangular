import Swal from 'sweetalert2';
import { elegirAumentoClaseMoldeadora, elegirAumentosClaseLanzadora, elegirConjurosAdicionales } from 'src/app/components/nuevo-personaje/aumentos-de-clase';
import { DestinoConjuroAdicional } from 'src/app/services/utils/conjuros-adicionales';
import { SelectorAumentosCaracteristicaModalComponent } from 'src/app/components/nuevo-personaje/selector-aumentos-caracteristica-modal/selector-aumentos-caracteristica-modal.component';
import { SelectorClaseOpcionalModalComponent } from 'src/app/components/nuevo-personaje/selector-clase-opcional-modal/selector-clase-opcional-modal.component';
import { SelectorDominiosModalComponent } from 'src/app/components/nuevo-personaje/selector-dominios-modal/selector-dominios-modal.component';
import { SelectorDotesModalComponent } from 'src/app/components/nuevo-personaje/selector-dotes-modal/selector-dotes-modal.component';
import { SelectorEnemigoPredilectoModalComponent } from 'src/app/components/nuevo-personaje/selector-enemigo-predilecto-modal/selector-enemigo-predilecto-modal.component';
import { SelectorEspecialidadMagicaModalComponent } from 'src/app/components/nuevo-personaje/selector-especialidad-magica-modal/selector-especialidad-magica-modal.component';
import { SelectorRacialesOpcionalesModalComponent } from 'src/app/components/nuevo-personaje/selector-raciales-opcionales-modal/selector-raciales-opcionales-modal.component';
import { SelectorTrucosModalComponent } from 'src/app/components/nuevo-personaje/selector-trucos-modal/selector-trucos-modal.component';
import { CampaignCreationPolicy } from 'src/app/interfaces/campaign-management';
import { Clase } from 'src/app/interfaces/clase';
import { PersonajeCreateRequestDto } from 'src/app/interfaces/personajes-api';
import { CampanaService } from 'src/app/services/campana.service';
import { DisciplinaConjurosService } from 'src/app/services/disciplina-conjuros.service';
import { EnemigoPredilectoService } from 'src/app/services/enemigo-predilecto.service';
import { EscuelaConjurosService } from 'src/app/services/escuela-conjuros.service';
import { MotorDesdeFichaService } from 'src/app/services/motor-desde-ficha.service';
import {
    DotePendienteState, DoteSeleccionConfirmada, DoteSelectorCandidato, esFuenteDeMascotaConDg, MascotaConDg, NuevoPersonajeService, SeleccionAumentosClaseLanzadora,
    SeleccionDominiosClase, SeleccionExtrasEspecialesClase, SeleccionOpcionalesClase,
} from 'src/app/services/nuevo-personaje.service';
import { TipoDeMascota } from 'src/app/interfaces/sesiones';
import { EspecialClaseDetalle } from 'src/app/interfaces/especial';
import { EspecialService } from 'src/app/services/especial.service';
import { elegirExtrasDeLosPendientes } from 'src/app/services/utils/aptitudes-clase';
import { PgPlantilla, puntosGolpeTrasPlantilla } from 'src/app/services/utils/adquirir-plantilla';
import { caracteristicasPerdidasDe, modConstitucionQueCuenta } from 'src/app/services/utils/caracteristicas';
import { nombreDelCompanero, tituloDeLasMejorasDelCompanero } from 'src/app/services/utils/companero-dotes';
import { AVISO_TRUCOS_QUE_YA_NO_VALEN, tituloDeLosTrucosDelCompanero } from 'src/app/services/utils/companero-trucos';
import { normalizarTexto, toInt } from 'src/app/services/utils/normalizacion';
import { MAX_TIRADAS_PUNTOS_GOLPE, tiradasPuntosGolpe } from 'src/app/services/utils/puntos-golpe';
import { HuecoDeSelectores } from './hueco-selectores';
import { origenDeNivelDeClase } from 'src/app/services/utils/niveles-creacion';
import { idDeLaClaveDelSelector, opcionesDelSelectorDeNivel } from 'src/app/services/utils/niveles-sustitucion';

/*
 * Los pasos que la subida de nivel y la adquisición de una plantilla resuelven igual, con el motor de la creación en su
 * propia instancia y sus selectores en el hueco común (`HuecoDeSelectores`): el incremento de característica y las dotes
 * pendientes, las tiradas de PG que deja la campaña y el aviso de un paso que no se puede cerrar. La corrección de la ficha
 * usa además la dote que queda en un hueco (`doteElegidaEnElHueco`). Tomar un nivel de una clase con sus selectores
 * (`tomarNivelDeClase`) lo comparten la subida, la conversión en muerto viviente (el 1.er nivel de su clase de monstruo) y
 * la vuelta a la vida sin ningún DG (el 1.er nivel de una clase básica, elegida de `clasesParaElNivel`).
 */

/** El aviso de algo que no se puede aplicar en un paso (una clase, una dote, un incremento que falta), con «Entendido». */
export async function avisarPaso(titulo: string, texto: string): Promise<void> {
    await Swal.fire({ icon: 'warning', title: titulo, text: texto, confirmButtonText: 'Entendido' });
}

/**
 * La confirmación de «Empezar de nuevo» de una sesión (la subida, la plantilla, la raza mutada, la vuelta a la vida): lo
 * elegido se pierde, así que el foco empieza en «Seguir». Devuelve si la persona confirma.
 */
export async function confirmarEmpezarDeNuevo(titulo: string, texto: string): Promise<boolean> {
    const r = await Swal.fire({
        icon: 'question', title: titulo, text: texto,
        showCancelButton: true, confirmButtonText: 'Empezar de nuevo', cancelButtonText: 'Seguir', focusCancel: true,
    });
    return r.isConfirmed;
}

/**
 * Cuántas veces puede tirar los PG: un PNJ, como al crearlo y como la API, sin el límite de la campaña (propietario,
 * 2026-11-12); en una campaña, las de su política de creación (`maxTiradasPuntosGolpe`); sin campaña, o si no se puede
 * leer, una.
 */
export async function tiradasPermitidasDe(entrada: PersonajeCreateRequestDto, campanaSvc: CampanaService): Promise<number> {
    return tiradasDeLaPolitica(entrada, await politicaDeCreacionDe(entrada, campanaSvc));
}

/** Si es un PNJ y su campaña: lo que dice qué política le toca. */
type DeQuienEs = { personaje?: Pick<PersonajeCreateRequestDto['personaje'], 'tipo' | 'campana'>; };

/** Las tiradas de PG (`tiradasPermitidasDe`) con la política de su campaña ya leída (`politicaDeCreacionDe`). */
export function tiradasDeLaPolitica(entrada: DeQuienEs, politica: Partial<CampaignCreationPolicy> | null): number {
    if (entrada.personaje?.tipo === 'pnj')
        return MAX_TIRADAS_PUNTOS_GOLPE;
    return politica ? tiradasPuntosGolpe(politica.maxTiradasPuntosGolpe) : 1;
}

/**
 * La política de creación de su campaña (`GET /campanas/{id}`), o `null` sin campaña, en un PNJ (es del máster: queda
 * fuera de ella) o si no se puede leer. La usan las tiradas de PG y la conversión en muerto viviente (las clases de
 * monstruo, `permitirClasesDeMonstruo`).
 */
export async function politicaDeCreacionDe(entrada: DeQuienEs, campanaSvc: CampanaService)
    : Promise<Partial<CampaignCreationPolicy> | null> {
    const campana = toInt(entrada.personaje?.campana?.id);
    if (entrada.personaje?.tipo === 'pnj' || campana <= 0)
        return null;
    try {
        return (await campanaSvc.getCampaignDetail(campana))?.politicaCreacion ?? {};
    } catch {
        return null;
    }
}

/** Los pasos del motor que pueden tocarle a un cambio de la ficha en una sesión. */
export type PasoDelMotor = 'incremento' | 'pg' | 'habilidades' | 'dotes' | 'conjuros';

/** El nombre de cada paso del motor y del resumen en la fila de pasos (`app-pasos-sesion`); cada pestaña añade los suyos. */
export const NOMBRES_DE_PASOS_DEL_MOTOR: Readonly<Record<PasoDelMotor | 'resumen', string>> = {
    incremento: 'Incremento', pg: 'Puntos de golpe', habilidades: 'Habilidades', dotes: 'Dotes', conjuros: 'Conjuros', resumen: 'Resumen',
};

/** Los pasos que solo quien llama sabe si le tocan: el que no nombra no puede salir (ni en su tipo). */
type QueDelMotor = { pg?: boolean; habilidades?: boolean; conjuros?: boolean; };

/**
 * Los pasos del motor que le tocan, en su orden: el incremento y las dotes, si el motor los deja pendientes; los PG, los
 * rangos y los conjuros, si quien llama dice que los hay. Lo usan la subida, el nivel de dragón, los DG raciales, la
 * plantilla adquirida y la vuelta a la vida.
 */
export function pasosDelMotor<Q extends QueDelMotor>(svc: NuevoPersonajeService, que: Q): ('incremento' | 'dotes' | (keyof Q & PasoDelMotor))[] {
    return [
        ...(svc.getAumentosCaracteristicaPendientes().length > 0 ? ['incremento' as const] : []),
        ...(que.pg ? ['pg' as const] : []),
        ...(que.habilidades ? ['habilidades' as const] : []),
        ...(svc.getDotesPendientes().some((d) => d.estado === 'pendiente') ? ['dotes' as const] : []),
        ...(que.conjuros ? ['conjuros' as const] : []),
    ] as ('incremento' | 'dotes' | (keyof Q & PasoDelMotor))[];
}

/**
 * Tras las dotes de un cambio: si le quedan conocidos de más que elegir de una dote (Conocimiento de conjuros; reglas
 * épicas, tanda 4b), el paso «Conjuros» detrás de «Dotes», si no estaba (el hechicero épico sin más conjuros en el nivel).
 */
export function conElPasoDeConjurosDeDotes<P extends string>(svc: NuevoPersonajeService, pasos: P[]): P[] {
    if (pasos.includes('conjuros' as P) || svc.conjurosDeDotesPendientes().length < 1)
        return pasos;
    const i = pasos.indexOf('dotes' as P);
    return [...pasos.slice(0, i + 1), 'conjuros' as P, ...pasos.slice(i + 1)];
}

/**
 * El incremento de característica pendiente del motor, con el selector de la creación (`titulo`): no se cierra hasta que
 * se aplica (el +1 es obligatorio).
 */
export async function resolverIncrementoPendiente(svc: NuevoPersonajeService, selectores: HuecoDeSelectores, titulo: string): Promise<void> {
    while (true) {
        const p = svc.PersonajeCreacion;
        const asignaciones = await selectores.abrir<any[]>(SelectorAumentosCaracteristicaModalComponent, {
            titulo,
            pendientes: svc.getAumentosCaracteristicaPendientes(),
            caracteristicasActuales: { Fuerza: p.Fuerza, Destreza: p.Destreza, Constitucion: p.Constitucion, Inteligencia: p.Inteligencia, Sabiduria: p.Sabiduria, Carisma: p.Carisma },
            caracteristicasPerdidas: caracteristicasPerdidasDe(p),
            topesCaracteristicas: svc.getTopesCaracteristicas(),
        }, ['confirmar'], []);
        if (asignaciones && svc.aplicarAumentosCaracteristica(asignaciones))
            return;
        await avisarPaso('Falta el incremento', 'Elige a qué característica va el +1 para seguir.');
    }
}

/**
 * Las dotes pendientes del motor, una a una, con el selector de dotes de la creación: la que no tiene ninguna candidata
 * elegible se omite sola, y «Omitir» la deja sin elegir. `false` si se cierra el selector sin elegir (el paso sigue
 * abierto); `true` cuando no queda ninguna.
 */
export async function resolverDotesPendientes(svc: NuevoPersonajeService, selectores: HuecoDeSelectores): Promise<boolean> {
    while (true) {
        const pendiente = svc.getSiguienteDotePendiente();
        if (!pendiente)
            return true;
        const candidatos = svc.obtenerCandidatosDotePendiente(pendiente.id);
        if (!candidatos.some((c) => c.evaluacion?.estado === 'eligible' && c.repeticionValida && !c.restringidaPorTipo)) {
            svc.omitirDotePendiente(pendiente.id);
            // Como en la creación, se dice: el hueco queda libre (la épica se elige después en «Corregir la ficha»).
            const de = `${pendiente.origen || pendiente.fuente}`;
            await avisarPaso('Sin dotes elegibles', pendiente.fuente === 'epica'
                ? `No cumple ninguna dote de la lista épica para ${de}: el hueco queda libre y se elige en «Corregir la ficha» cuando cumpla alguna.`
                : `No hay dotes elegibles para ${de}: se omite y el hueco queda libre.`);
            continue;
        }
        const restantes = svc.getDotesPendientes().filter((d) => d.estado === 'pendiente').length;
        const seleccion = await selectores.abrir<DoteSeleccionConfirmada | 'omitir'>(SelectorDotesModalComponent, {
            titulo: 'Seleccionar dote', manuales: svc.manualesDeLaDotePendiente(pendiente), pendiente, candidatos, pendientesRestantes: restantes,
        }, ['confirmar'], [], { omitir: 'omitir' });
        if (!seleccion)
            return false;
        if (seleccion === 'omitir')
            svc.omitirDotePendiente(pendiente.id);
        else if (!svc.aplicarDotePendiente(pendiente.id, seleccion))
            await avisarPaso('No se pudo aplicar la dote', 'La selección ya no vale con el personaje de ahora. Elige otra.');
    }
}

/**
 * Los PG tras sumar DG raciales sin nivel de clase (el nivel de dragón y los DG raciales de una sesión), con el motor ya
 * pasado a su raza nueva: los de antes, con la Constitución de ahora en todos sus DG (es retroactiva) y el dado racial de
 * ahora, y los de sus DG nuevos, cada uno con su tirada y su Constitución, al menos 1 (`puntosGolpeTrasPlantilla`).
 * `dgsAntes`, sus DG de antes (su nivel de personaje); `modConAntes` y `carasRacialAntes`, los del motor antes de
 * tomarlos.
 */
export function pgDeLosDgsNuevos(svc: NuevoPersonajeService, datos: {
    entrada: PersonajeCreateRequestDto; dgsAntes: number; modConAntes: number; carasRacialAntes: number; tiradas: number[];
}): PgPlantilla {
    const clase = (id: number) => svc.carasDadoGolpeDeClase(svc.claseDelCatalogo(id));
    const modCon = modConstitucionQueCuenta(svc.PersonajeCreacion);
    return puntosGolpeTrasPlantilla({
        entrada: datos.entrada,
        dgsAntes: datos.dgsAntes,
        modConAntes: datos.modConAntes,
        modConDespues: modCon,
        carasClaseAntes: clase,
        carasClaseDespues: clase,
        carasRacialAntes: datos.carasRacialAntes,
        carasRacialDespues: svc.carasDadoGolpeRacial(),
        tiradasNuevas: datos.tiradas,
        modConNuevos: modCon,
    });
}

/**
 * Lo que elige el compañero animal con sus DG y su tabla (contrato: «Las dotes y las mejoras que elige el compañero» y «Los
 * trucos del compañero»): las mejoras en el selector de los incrementos, con sus características (no se cierra hasta
 * ponerlas); las dotes en el de dotes, juzgadas como criatura; y sus trucos adicionales en el de trucos. Lo que se cierra
 * sin elegir queda pendiente. Con `mascota` «montura» (tanda 8l), lo de la montura: sus mejoras y sus dotes, sin trucos.
 * La creación lo usa también (tanda 8t), con sus dotes pendientes en su propio paso (`resolverDotes`: el que mira además
 * las restricciones de su campaña); la sesión, con `resolverDotesPendientes`.
 */
export async function resolverLoQueEligeElCompanero(svc: NuevoPersonajeService, selectores: HuecoDeSelectores,
    mascota: MascotaConDg = 'companero', resolverDotes: () => Promise<boolean> = () => resolverDotesPendientes(svc, selectores)): Promise<void> {
    const deLaMascota = svc.getMascotaDelPersonaje(mascota);
    const porDefecto = svc.getTextosDeLaMascota(mascota).queConArticulo;
    const nombre = nombreDelCompanero(deLaMascota, porDefecto);
    while (svc.getMejorasPendientesDelCompanero(mascota).length > 0) {
        const asignaciones = await selectores.abrir<any[]>(SelectorAumentosCaracteristicaModalComponent, {
            titulo: tituloDeLasMejorasDelCompanero(deLaMascota, porDefecto),
            pendientes: svc.getMejorasPendientesDelCompanero(mascota),
            caracteristicasActuales: svc.caracteristicasDelCompanero(mascota),
            caracteristicasPerdidas: svc.caracteristicasPerdidasDelCompanero(mascota),
            topesCaracteristicas: svc.topesCaracteristicasDelCompanero(mascota),
        }, ['confirmar'], []);
        if (asignaciones && svc.aplicarMejorasDelCompanero(asignaciones, mascota))
            break;
        await avisarPaso('Falta la mejora', `Elige a qué característica de ${nombre} va el +1 para seguir.`);
    }
    if (svc.registrarDotesPendientesDelCompanero(mascota) > 0 && !await resolverDotes())
        svc.omitirDotesPendientesDelCompanero(mascota);
    if (mascota === 'companero' && svc.getTrucosPendientesDelCompanero() > 0)
        await resolverTrucosDelCompanero(svc, selectores);
}

/**
 * Lo que elige con sus DG adicionales la mascota que se acaba de obtener (`tipo`) fuera de la creación, en la sesión
 * (`mascota-sesion`) y al corregir la ficha: el compañero y la montura empiezan el reparto de los rangos de sus DG (devuelve
 * esa mascota: la pantalla enseña el reparto y, al cerrarlo, sigue con `resolverLoQueEligeElCompanero`) o, si no hay rangos
 * que repartir, eligen ya sus mejoras y sus dotes (`null`). El familiar no elige nada (`null`).
 */
export async function empezarLoQueEligeConSusDg(svc: NuevoPersonajeService, selectores: HuecoDeSelectores,
    tipo: TipoDeMascota): Promise<MascotaConDg | null> {
    if (!esFuenteDeMascotaConDg(tipo))
        return null;
    if (svc.iniciarDistribucionHabilidadesCompanero('clases', tipo))
        return tipo;
    await resolverLoQueEligeElCompanero(svc, selectores, tipo);
    return null;
}

/** Sus trucos adicionales, en el selector de trucos: «Omitir» los deja pendientes. */
async function resolverTrucosDelCompanero(svc: NuevoPersonajeService, selectores: HuecoDeSelectores): Promise<void> {
    while (svc.hayTrucosQueElegirDelCompanero()) {
        const companero = svc.PersonajeCreacion.Companeros?.[0] ?? null;
        const elegidos = await selectores.abrir<number[] | 'omitir'>(SelectorTrucosModalComponent, {
            titulo: tituloDeLosTrucosDelCompanero(companero), companero, catalogo: svc.CatalogoTrucos, manuales: svc.ManualesDeLaCampana,
            incluirHomebrew: svc.IncluirTrucosHomebrew,
        }, ['confirmar'], [], { omitir: 'omitir' });
        if (!elegidos || elegidos === 'omitir')
            return;
        if (!svc.aplicarTrucosDelCompanero(elegidos))
            await avisarPaso(AVISO_TRUCOS_QUE_YA_NO_VALEN.titulo, AVISO_TRUCOS_QUE_YA_NO_VALEN.texto);
    }
}

/**
 * La dote que queda en el hueco `pendiente` tras aplicar `seleccion` (`aplicarDotePendiente`): su id, su extra (el del
 * motor, o el elegido) y sus nombres, para enseñarla. La usan la corrección (otra dote en lugar de la quitada) y el
 * reciclaje de la subida (la dote que entra en el hueco de la reciclada).
 */
export function doteElegidaEnElHueco(svc: NuevoPersonajeService, pendiente: DotePendienteState, seleccion: DoteSeleccionConfirmada)
    : { idDote: number; idExtra: number; nombre: string; extra: string; } {
    const elegida = [...(svc.PersonajeCreacion.DotesContextuales ?? [])].reverse()
        .find((d) => toInt(d?.Dote?.Id) === toInt(seleccion.idDote) && `${(d?.Contexto as any)?.Origen ?? ''}` === `${pendiente.origenFijo}`);
    const idExtra = toInt(elegida?.Contexto?.Id_extra ?? seleccion.idExtra);
    return { idDote: toInt(seleccion.idDote), idExtra, nombre: `${elegida?.Dote?.Nombre ?? ''}`, extra: idExtra > 0 ? `${elegida?.Contexto?.Extra ?? ''}` : '' };
}

/**
 * La dote de un hueco suelto (`pendiente`, ya registrado en el motor), con el selector de dotes de la creación y sus
 * `candidatos` (sin ellos, los del motor): la aplica y devuelve la que queda (`doteElegidaEnElHueco`). Si se cierra, se
 * omite o ya no vale, omite el pendiente y `null`. La usan la corrección (otra dote en lugar de la quitada y la épica de un
 * hueco libre) y el intercambio de niveles (las dotes que dan los niveles que entran).
 */
export async function elegirDoteEnElHueco(svc: NuevoPersonajeService, selectores: HuecoDeSelectores, pendiente: DotePendienteState,
    titulo: string, candidatos: DoteSelectorCandidato[] = svc.obtenerCandidatosDotePendiente(pendiente.id))
    : Promise<ReturnType<typeof doteElegidaEnElHueco> | null> {
    const seleccion = await selectores.abrir<DoteSeleccionConfirmada>(SelectorDotesModalComponent, {
        titulo, manuales: svc.manualesDeLaDotePendiente(pendiente), pendiente, candidatos, pendientesRestantes: 1,
    }, ['confirmar'], ['omitir']);
    if (!seleccion || !svc.aplicarDotePendiente(pendiente.id, seleccion)) {
        svc.omitirDotePendiente(pendiente.id);
        return null;
    }
    return doteElegidaEnElHueco(svc, pendiente, seleccion);
}

/** Una clase de la lista «Elige la clase de este nivel»: su siguiente nivel y, si no la puede tomar, por qué. */
export interface ClaseDelNivel {
    clase: Clase;
    siguienteNivel: number;
    elegible: boolean;
    motivo: string;
    /** Si ya tiene niveles de ella. */
    tiene: boolean;
    /** «Manual no admitido», si su campaña no lo admite y la puede tomar igualmente (su máster). */
    marca: string;
    /** Si solo la impide su alineamiento y se puede tomar como homebrew («Elegir igualmente», la decisión `alineamiento_clase`). */
    soloAlineamiento?: boolean;
}

/**
 * Las clases que puede tomar en el nivel que gana, con el motor de la creación (`evaluarClaseParaSeleccion`: su
 * alineamiento, sus prerrequisitos, el paladín y el monje cerrados, las clases de monstruo): las que puede tomar y, de las
 * suyas, también las que no, con su motivo. Las homebrew, solo si la ficha ya lo es (`oficial` `false`) o ya tiene niveles
 * de ella; las de un manual que su campaña no admite, solo a su máster (`marca`) o si ya las tiene. Primero las suyas y
 * después por nombre. Con `saltarAlineamiento`, también las que solo impide su alineamiento
 * (`soloAlineamiento`), como al crear: se eligen como homebrew. La usan la subida de nivel y la vuelta a la vida sin ningún DG
 * (el 1.er nivel de una clase básica, como al crear).
 */
export function clasesParaElNivel(svc: NuevoPersonajeService, oficial: boolean | null | undefined,
    opciones: { saltarAlineamiento?: boolean; } = {}): ClaseDelNivel[] {
    const propias = new Set((svc.PersonajeCreacion.desgloseClases ?? []).map((c) => normalizarTexto(c?.Nombre ?? '')));
    return svc.enUnaPasada(() => (((svc as any).catalogoClases ?? []) as Clase[])
        .filter((clase) => propias.has(normalizarTexto(clase.Nombre))
            || ((oficial === false || clase?.Oficial !== false) && svc.ManualesDeLaCampana?.ofrece(clase) !== false))
        .map((clase) => {
            const evaluacion = svc.evaluarClaseParaSeleccion(clase);
            const soloAlineamiento = opciones.saltarAlineamiento === true && svc.esBloqueoSoloPorAlineamiento(evaluacion);
            return {
                clase,
                tiene: propias.has(normalizarTexto(clase.Nombre)),
                marca: svc.ManualesDeLaCampana?.marca(clase) ?? '',
                siguienteNivel: toInt((svc.PersonajeCreacion.desgloseClases ?? [])
                    .find((c) => normalizarTexto(c?.Nombre ?? '') === normalizarTexto(clase.Nombre))?.Nivel) + 1,
                elegible: evaluacion.estado === 'eligible',
                motivo: evaluacion.razones?.[0] ?? '',
                ...(soloAlineamiento ? { soloAlineamiento: true } : {}),
            };
        }))
        .filter((item) => item.elegible || item.tiene || item.soloAlineamiento)
        .sort((a, b) => Number(b.tiene) - Number(a.tiene) || a.clase.Nombre.localeCompare(b.clase.Nombre, 'es'));
}

/**
 * Los catálogos que pide tomar un nivel de clase, solo si hacen falta (la especialización mágica, el enemigo predilecto y,
 * con `especial`, los extras de una aptitud con «Elegir», de `GET /clases/habilidades/{id}`). Sin `especial`, un nivel que
 * pide elegir un extra no se puede tomar (las pantallas cuyas clases no lo piden en ese nivel no lo pasan).
 */
export interface CatalogosDelNivel {
    escuelas: () => Promise<any[]>;
    disciplinas: () => Promise<any[]>;
    enemigos: () => Promise<any[]>;
    especial?: (idEspecial: number) => Promise<EspecialClaseDetalle | null>;
}

/** Los catálogos del nivel de las pantallas de sesión: el primer valor de cada uno, o ninguno si falla. */
export function catalogosDelNivel(motor: MotorDesdeFichaService, escuelas: EscuelaConjurosService, disciplinas: DisciplinaConjurosService,
    enemigos: EnemigoPredilectoService, especiales?: EspecialService): CatalogosDelNivel {
    return {
        escuelas: async () => (await motor.primero(escuelas.getEscuelas())) ?? [],
        disciplinas: async () => (await motor.primero(disciplinas.getDisciplinas())) ?? [],
        enemigos: async () => (await motor.primero(enemigos.getEnemigosPredilectos())) ?? [],
        ...(especiales ? { especial: async (id: number) => (await motor.primero(especiales.getEspecial(id))) ?? null } : {}),
    };
}

/**
 * El extra de cada aptitud o dote del nivel con «Elegir», como al crear (`elegirExtrasDeLosPendientes`), con el selector
 * de los grupos opcionales. `null` si se cierra, no hay nada que elegir o falta el catálogo (`catalogos.especial`).
 */
async function elegirExtrasDelNivel(svc: NuevoPersonajeService, selectores: HuecoDeSelectores, clase: Clase, siguienteNivel: number,
    pendientes: ReturnType<NuevoPersonajeService['obtenerEspecialesExtraPendientesSiguienteNivelClase']>,
    catalogos: CatalogosDelNivel): Promise<SeleccionExtrasEspecialesClase | null> {
    if (!catalogos.especial && pendientes.some((p) => !p.opciones)) {
        await avisarPaso('Aún no disponible', `El nivel ${siguienteNivel} de ${clase.Nombre} pide elegir el extra de una aptitud: esta pantalla todavía no lo ofrece.`);
        return null;
    }
    return elegirExtrasDeLosPendientes(pendientes, {
        ...svc.reglasDeLosExtrasDeAptitud(),
        cargarEspecial: (idEspecial) => catalogos.especial!(idEspecial),
        sinExtras: (pendiente) => avisarPaso('No se puede subir en esta clase', `No hay ningún extra que elegir para ${pendiente.nombre}.`),
        elegir: async (pendiente, titulo, extras) => {
            const clave = await selectores.abrir<string>(SelectorClaseOpcionalModalComponent, {
                titulo,
                descripcion: `Elige el extra de ${pendiente.nombre} para continuar con el nivel ${siguienteNivel} de ${clase.Nombre}.`,
                opciones: extras.map((e) => ({ clave: `${e.id}`, tipo: pendiente.opciones ? 'dote' : 'especial', nombre: e.nombre, extra: '' })),
            }, ['confirmar'], ['cerrar']);
            return extras.find((e) => `${e.id}` === `${clave ?? ''}`);
        },
    });
}

/**
 * Lo que queda de tomar un nivel de clase: `cancelado` (no se ha aplicado nada: se puede elegir otra), `deshacer` (se ha
 * aplicado y se ha cerrado un selector obligatorio después: el motor se tiene que rehacer) o `aplicado`, con el nivel de
 * clase y sus aptitudes.
 */
export type ResultadoNivelDeClase =
    | { estado: 'cancelado'; }
    | { estado: 'deshacer'; }
    | { estado: 'aplicado'; nivelClase: number; especiales: any[]; };

/**
 * Toma el siguiente nivel de `clase` en el motor con los selectores de la creación, como en la subida de nivel: los grupos
 * opcionales de la clase, los dominios, los aumentos de una clase lanzadora, la especialización mágica, el enemigo
 * predilecto y las elecciones de la progresión de sus rasgos; después apunta lo que queda pendiente del nivel (los
 * incrementos y las dotes). El extra «Elegir» de una aptitud, con `catalogos.especial` (`elegirExtrasDelNivel`). `permitirBloqueoSoloAlineamiento`: la
 * conversión en muerto viviente, cuyo alineamiento no se fuerza (*Libris Mortis*, págs. 35-40).
 */
export async function tomarNivelDeClase(svc: NuevoPersonajeService, selectores: HuecoDeSelectores, clase: Clase,
    catalogos: CatalogosDelNivel, opciones: { permitirBloqueoSoloAlineamiento?: boolean; } = {}): Promise<ResultadoNivelDeClase> {
    const siguienteNivel = toInt((svc.PersonajeCreacion.desgloseClases ?? [])
        .find((c) => normalizarTexto(c?.Nombre ?? '') === normalizarTexto(clase.Nombre))?.Nivel) + 1;
    // El nivel estándar o uno de sustitución (R8): lo que pide el nivel se lee ya con el elegido.
    svc.elegirSustitucionSiguienteNivel(clase, null);
    const sustituciones = svc.opcionesDeSustitucionSiguienteNivel(clase);
    if (sustituciones.length > 0) {
        const clave = await selectores.abrir<string>(SelectorClaseOpcionalModalComponent, {
            titulo: `Nivel ${siguienteNivel} de ${clase.Nombre}`,
            descripcion: 'El nivel estándar o uno de sustitución, que lo reemplaza para siempre.',
            opciones: opcionesDelSelectorDeNivel(clase, siguienteNivel, sustituciones, svc.ManualesDeLaCampana),
        }, ['confirmar'], ['cerrar']);
        if (!clave || !svc.elegirSustitucionSiguienteNivel(clase, idDeLaClaveDelSelector(clave)))
            return { estado: 'cancelado' };
    }
    let seleccionesOpcionales: SeleccionOpcionalesClase | null = null;
    for (const grupo of svc.obtenerOpcionalesSiguienteNivelClase(clase)) {
        const clave = await selectores.abrir<string>(SelectorClaseOpcionalModalComponent, {
            titulo: `Grupo opcional ${grupo.grupo}`,
            descripcion: 'Elige una opción para continuar con el nivel de clase.',
            opciones: (grupo.opciones ?? []).map((o: any) => ({
                clave: `${o?.clave ?? ''}`, tipo: o?.tipo === 'especial' ? 'especial' : 'dote', nombre: `${o?.nombre ?? ''}`,
                extra: `${o?.extra ?? ''}`, ...(o?.bloqueada ? { bloqueada: true, motivo: `${o?.motivo ?? ''}` } : {}),
            })),
        }, ['confirmar'], ['cerrar']);
        if (!clave)
            return { estado: 'cancelado' };
        seleccionesOpcionales = { ...(seleccionesOpcionales ?? {}), [grupo.grupo]: clave };
    }
    let seleccionesExtras: SeleccionExtrasEspecialesClase | null = null;
    const extrasPendientes = svc.obtenerEspecialesExtraPendientesSiguienteNivelClase(clase, seleccionesOpcionales);
    if (extrasPendientes.length > 0) {
        seleccionesExtras = await elegirExtrasDelNivel(svc, selectores, clase, siguienteNivel, extrasPendientes, catalogos);
        if (!seleccionesExtras)
            return { estado: 'cancelado' };
    }
    let seleccionesDominios: SeleccionDominiosClase | null = null;
    const dominios = svc.obtenerDominiosPendientesSiguienteNivelClase(clase);
    if (dominios && dominios.cantidad > 0) {
        seleccionesDominios = await selectores.abrir<SeleccionDominiosClase>(SelectorDominiosModalComponent, {
            opciones: dominios.opciones.map((o) => ({ id: toInt(o.id), nombre: o.nombre, oficial: o.oficial !== false })),
            titulo: `Dominios de ${clase.Nombre}`, cantidadObjetivo: dominios.cantidad, cantidadSeleccionada: 0, bloquearCierreHastaCompletar: false,
        }, ['confirmar'], ['cerrar']);
        if (!seleccionesDominios)
            return { estado: 'cancelado' };
    }
    const porAlineamiento = opciones.permitirBloqueoSoloAlineamiento === true;
    let aumentos: SeleccionAumentosClaseLanzadora | null = null;
    let aumentoMoldeador: number | null = null;
    let conjurosAdicionales: DestinoConjuroAdicional[] | null = null;
    const aplicar = () => svc.aplicarSiguienteNivelClase(clase, seleccionesOpcionales, seleccionesDominios, porAlineamiento, aumentos,
        seleccionesExtras, aumentoMoldeador, conjurosAdicionales);
    let resultado = aplicar();
    if (!resultado.aplicado && (resultado.aumentosClaseLanzadoraPendientes ?? []).length > 0) {
        aumentos = await elegirAumentosClaseLanzadora(clase.Nombre, resultado.aumentosClaseLanzadoraPendientes ?? []);
        if (!aumentos)
            return { estado: 'cancelado' };
        resultado = aplicar();
    }
    if (!resultado.aplicado && resultado.aumentoClaseMoldeadoraPendiente) {
        aumentoMoldeador = await elegirAumentoClaseMoldeadora(clase.Nombre, resultado.aumentoClaseMoldeadoraPendiente);
        if (aumentoMoldeador === null)
            return { estado: 'cancelado' };
        resultado = aplicar();
    }
    if (!resultado.aplicado && resultado.conjurosAdicionalesPendientes) {
        conjurosAdicionales = await elegirConjurosAdicionales(clase.Nombre, resultado.conjurosAdicionalesPendientes);
        if (!conjurosAdicionales)
            return { estado: 'cancelado' };
        resultado = aplicar();
    }
    if (!resultado.aplicado) {
        await avisarPaso('No se puede subir en esta clase', resultado.evaluacion?.razones?.join(' · ') || resultado.razon || 'No se puede aplicar el nivel.');
        return { estado: 'cancelado' };
    }
    const nivelClase = toInt(resultado.nivelAplicado);
    const especiales = resultado.especialesAplicados ?? [];
    if (!await resolverEspecialidad(svc, selectores, clase, nivelClase, catalogos) || !await resolverEnemigos(svc, selectores, especiales, catalogos))
        return { estado: 'deshacer' };
    const contexto = origenDeNivelDeClase(clase.Nombre, nivelClase);
    svc.registrarAumentosPendientesPorEspeciales(especiales, contexto);
    svc.registrarAumentosPendientesPorProgresion(contexto);
    if (!await resolverEleccionesRaciales(svc, selectores))
        return { estado: 'deshacer' };
    svc.registrarDotesPendientesPorRazaExtras(`${svc.RazaSeleccionada?.Nombre ?? 'Raza'}`);
    svc.registrarDotesPendientesPorEspeciales(especiales, contexto);
    svc.registrarDoteAdicionalEpica(contexto);
    svc.registrarDotesPendientesPorProgresion(contexto);
    return { estado: 'aplicado', nivelClase, especiales };
}

async function resolverEspecialidad(svc: NuevoPersonajeService, selectores: HuecoDeSelectores, clase: Clase, nivelClase: number,
    catalogos: CatalogosDelNivel): Promise<boolean> {
    const pendiente = svc.getEspecialidadMagicaPendiente(clase, nivelClase);
    if (!pendiente)
        return true;
    const [escuelas, disciplinas] = await Promise.all([catalogos.escuelas(), catalogos.disciplinas()]);
    const escuelaFija = svc.escuelaFijaEnCatalogo(pendiente, escuelas ?? []);
    const seleccion = await selectores.abrir<any>(SelectorEspecialidadMagicaModalComponent, {
        titulo: 'Especialización mágica', nombreClase: clase.Nombre, mostrarArcano: pendiente.requiereArcano,
        mostrarPsionico: pendiente.requierePsionico, escuelas: escuelas ?? [], escuelaFija, disciplinas: disciplinas ?? [],
    }, ['confirmar'], []);
    if (!seleccion)
        return false;
    const aplicado = svc.aplicarEspecialidadMagicaClase(clase, nivelClase, seleccion, escuelas ?? [], disciplinas ?? []);
    if (!aplicado.aplicado) {
        await avisarPaso('Especialización inválida', aplicado.razon ?? 'No se ha podido aplicar la especialización.');
        return false;
    }
    svc.refrescarSesionConjurosPorEspecialidad();
    return true;
}

/**
 * Los enemigos predilectos de las aptitudes del nivel (`resolverEnemigosPredilectos` del servicio, *Manual del jugador*,
 * pág. 39): un enemigo nuevo por cada una que deja elegir y, salvo en la primera que gana, +2 a uno de los que tiene (los
 * guardados, también: el motor los trae de la ficha); las de enemigo fijo, sin elegir.
 */
async function resolverEnemigos(svc: NuevoPersonajeService, selectores: HuecoDeSelectores, especiales: any[],
    catalogos: CatalogosDelNivel): Promise<boolean> {
    if (svc.contarSeleccionesEnemigoPredilectoPorEspeciales(especiales) < 1)
        return true;
    const catalogo = (await catalogos.enemigos()) ?? [];
    return svc.resolverEnemigosPredilectos(especiales, catalogo, (peticion) => selectores.abrir<number>(SelectorEnemigoPredilectoModalComponent, {
        titulo: peticion.titulo, modo: peticion.modo, enemigos: peticion.enemigos, pasos: peticion.pasos,
        enemigosYaElegidos: svc.PersonajeCreacion.enemigosPredilectos ?? [],
    }, ['confirmar'], []));
}

/**
 * Lo que la progresión de sus rasgos le deja elegir a este nivel (`Elige_opcional`: el segundo sigilo de poder del
 * iluminiano a 2.º nivel), con el selector de raciales opcionales de la creación y solo los de ese grupo que aún no
 * tiene. `false` si se cierra sin elegir.
 */
function resolverEleccionesRaciales(svc: NuevoPersonajeService, selectores: HuecoDeSelectores): Promise<boolean> {
    return svc.resolverEleccionesRacialesPendientes(async ({ pendiente, grupos, titulo }) => {
        const seleccion = await selectores.abrir<Record<number, string>>(SelectorRacialesOpcionalesModalComponent, {
            grupos, titulo, razaContextoNombre: `${svc.razaDelCuerpo?.Nombre ?? ''}`.trim(),
        }, ['confirmar'], ['cerrar']);
        return seleccion ? `${seleccion[pendiente.grupo] ?? ''}` : null;
    });
}
