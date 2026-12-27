import { unirLista } from 'src/app/components/detalles/ficha/ficha';
import { Clase } from 'src/app/interfaces/clase';
import { Conjuro } from 'src/app/interfaces/conjuro';
import { EspecialClaseDetalle } from 'src/app/interfaces/especial';
import { Personaje } from 'src/app/interfaces/personaje';
import { PersonajeCreateRequestDto } from 'src/app/interfaces/personajes-api';
import { ReciclajeSubidaDto } from 'src/app/interfaces/sesiones';
import type { DotePendienteState, DoteSelectorCandidato, DoteSeleccionConfirmada, NuevoPersonajeService } from 'src/app/services/nuevo-personaje.service';
import { conocidoDeLaClase, doteDelConjuro, esConjuroDeLaClase } from 'src/app/services/nuevo-personaje.service';
import { loNecesitaPorSusExtras } from './aptitudes-clase';
import { claveDoteDeLaFicha, DoteDeLaFicha, sacarDoteDeLaFicha, sacarPrimero, sinLosConjurosDeDotesQueSeVan } from './correccion-ficha';
import { textoConSigno } from './equipo-texto';
import { esLaHabilidad, idExtraHabilidadParaGuardar, nombreDeHabilidadConExtra } from './habilidad-extra-visible';
import { laNombraLaClase, referenciaDeHabilidad } from './habilidades-de-clase';
import { unirMarcas } from './manuales-campana';
import { claveDeHabilidadConExtra, extraComparable, filaDeLaHabilidad, mismoExtra, normalizarTexto, toInt, toNumber } from './normalizacion';
import { limiteRangosHabilidad } from './puntos-habilidad';
import type { ConocidosQueFaltan } from './reglas-magia';
import {
    aplicarRasgoAlMotor, candidatasEnLugarDe, derivadasDelCambio, fichaConElRasgo, HuecoDeRasgo, huecoDelCuerpo, huecosDeRasgo, nombreConExtra,
    nombreDeLoQueTiene, nombreDeOpcion, OpcionDeRasgo, opcionesDelCuerpo, PlanRasgo,
} from './reciclaje-rasgos';
import { aplicarLoQueDanLasDotes } from './subida-nivel';
import { CambioSubida } from './subida-nivel-vista';
import {
    aplicarEspecializacion, EspecializacionElegida, especializacionDelPlan, fichaConElDominio, fichaConLaEscuela, HuecoDeDominio, huecosDeDominio, loQueDaElDominio,
    nombreDeLaEspecializacion, PlanDominio, PlanEscuela, reciclajeDelDominioOLaEscuela,
} from './reciclaje-dominio-escuela';
import {
    aplicarMascotaAlMotor, derivadosDeLaMascota, fichaConLaMascota, nombreDeLaMascota, nombresDelCambio, PlanMascota, reciclajeDeLaMascota,
} from './reciclaje-mascota';
import {
    AnalisisDelNivel, analizarElNivel, aplicarNivelSustitucionAlMotor, fichaConElNivelDeSustitucion, GrupoDeAprendibles, HuecoDeNivelSustitucion, OpcionDeNivelReciclable,
    PlanNivelSustitucion, reciclajeDelNivel, textoDePg, TraspasoDeRangos, traspasarRangosEnElMotor, traspasoDelCuerpo,
} from './reciclaje-nivel-sustitucion';

/*
 * El reciclaje de la subida de nivel (*Manual del jugador II*, cap. 8, págs. 194-196; contrato en
 * `docs/publica/endpoints/personajes.md`, «Subida de nivel», «El reciclaje»; guía `docs/publica/SESIONES_FRONT.md`): al
 * subir, antes de añadir nada del nivel nuevo, el personaje cambia una sola cosa que eligió antes (una dote, un idioma,
 * rangos de una habilidad, conjuros conocidos o la opción de un rasgo de clase: de su tabla, `reciclaje-rasgos.ts`; un
 * dominio o la escuela del mago, `reciclaje-dominio-escuela.ts`; la mascota, `reciclaje-mascota.ts`) por otra legal. Todo se juzga con el personaje de antes de subir; lo que
 * depende de lo reciclado (una dote, una clase) bloquea el cambio, no se quita en cascada. Después, el motor sigue con el
 * nivel ya con el cambio hecho. Lo usa solo la subida (`components/sesiones/subir-nivel`, con carga diferida).
 */

/**
 * Como mucho, los rangos que se traspasan de una habilidad a otra (MJ II, tabla 8-1): en el reciclaje `rangos` y en el
 * traspaso de un nivel de sustitución (pág. 197).
 */
export const MAXIMO_RANGOS_RECICLADOS = 4;

/** Cuántos rangos se pueden traspasar desde una habilidad con `tiene` rangos comprados: de 1 a 4, sin pasar de ellos. */
export function cantidadesDeRangos(tiene: number): number[] {
    return Array.from({ length: Math.max(0, Math.min(MAXIMO_RANGOS_RECICLADOS, toInt(tiene))) }, (_, i) => i + 1);
}

/** Como mucho, los conocidos que se cambian (MJ II, pág. 196). */
export const MAXIMO_CONJUROS_RECICLADOS = 2;

/** Lo que se elige en el paso «Reciclar», con los nombres para el resumen. */
export type PlanReciclaje =
    | {
        tipo: 'dote';
        quita: DoteReciclable;
        /** Lo elegido en el selector de dotes de la creación, para volver a aplicarlo en el motor. */
        seleccion: DoteSeleccionConfirmada;
        pone: { idDote: number; idExtra: number; nombre: string; extra: string; };
    }
    | { tipo: 'idioma'; quita: { idIdioma: number; nombre: string; }; pone: { idIdioma: number; nombre: string; }; }
    | ({ tipo: 'rangos'; } & TraspasoDeRangos)
    | {
        tipo: 'conjuros';
        cambios: Array<{ idClase: number; clase: string; olvida: { id: number; nombre: string; }; aprende: { id: number; nombre: string; }; }>;
    }
    | PlanRasgo
    | PlanDominio
    | PlanEscuela
    | PlanMascota
    | PlanNivelSustitucion;

/** Los planes de un rasgo de clase (en el cuerpo, todos `tipo: "rasgo"`): de su tabla, un dominio, la escuela del mago o la mascota. */
export type PlanDeRasgoDeClase = PlanRasgo | PlanDominio | PlanEscuela | PlanMascota;

/** Si el plan es de un rasgo de clase. */
export function esPlanDeRasgo(plan: PlanReciclaje | null | undefined): plan is PlanDeRasgoDeClase {
    return plan?.tipo === 'rasgo' || plan?.tipo === 'dominio' || plan?.tipo === 'escuela' || plan?.tipo === 'mascota';
}

/** Una dote del personaje en el paso «Reciclar»: si se puede reciclar y, si no, por qué. */
export interface DoteReciclable {
    idDote: number;
    idExtra: number;
    origen: string;
    nombre: string;
    extra: string;
    /** Su nivel en el registro (`Orden_niveles`), o `null` si no se sabe: entonces se juzga como de 1.er nivel. */
    indiceNivel: number | null;
    /** `null` si se puede reciclar. */
    motivo: string | null;
}

/** Un idioma que conoce: si se puede olvidar y, si no, por qué. */
export interface IdiomaReciclable {
    idIdioma: number;
    nombre: string;
    motivo: string | null;
}

/** Una habilidad con rangos comprados, de la que se pueden traspasar rangos. */
export interface HabilidadConRangos {
    idHabilidad: number;
    idExtra: number;
    nombre: string;
    rangos: number;
}

/** Una habilidad de destino de los rangos: si vale y, si no, por qué; `clases`, las que la hacen de clase si no es de las suyas. */
export interface DestinoDeRangos extends HabilidadConRangos {
    motivo: string | null;
    /** `null` si es de clase para alguna de las que ya tiene; si no, las clases que puede subir con las que lo es. */
    clases: Array<{ id: number; nombre: string; }> | null;
}

/** Un conocido de una clase con conocidos limitados: su nivel en la lista de la clase y si se puede olvidar. */
export interface ConocidoReciclable {
    idConjuro: number;
    nombre: string;
    nivel: number;
    motivo: string | null;
}

/** Una clase con conocidos limitados (su tabla de conocidos: el bardo, el hechicero; no el mago, el clérigo ni el druida). */
export interface ClaseConConocidos {
    id: number;
    nombre: string;
    conocidos: ConocidoReciclable[];
}

/** El cuerpo `reciclaje` de `POST /personajes/{id}/niveles` del plan; `orden`, el nivel del registro (1, 2…) o `null`. */
export function reciclajeDelPlan(plan: PlanReciclaje): ReciclajeSubidaDto {
    if (plan.tipo === 'dote')
        return {
            tipo: 'dote',
            quita: { idDote: plan.quita.idDote, idExtra: plan.quita.idExtra, orden: plan.quita.indiceNivel === null ? null : plan.quita.indiceNivel + 1 },
            pone: { idDote: plan.pone.idDote, idExtra: plan.pone.idExtra },
        };
    if (plan.tipo === 'idioma')
        return { tipo: 'idioma', quita: { idIdioma: plan.quita.idIdioma }, pone: { idIdioma: plan.pone.idIdioma } };
    if (plan.tipo === 'rangos')
        return { tipo: 'rangos', ...traspasoDelCuerpo(plan) };
    if (plan.tipo === 'rasgo')
        return { tipo: 'rasgo', hueco: huecoDelCuerpo(plan.hueco), ...opcionesDelCuerpo(plan) };
    if (plan.tipo === 'dominio' || plan.tipo === 'escuela')
        return reciclajeDelDominioOLaEscuela(plan);
    if (plan.tipo === 'mascota')
        return reciclajeDeLaMascota(plan);
    if (plan.tipo === 'nivel_sustitucion')
        return reciclajeDelNivel(plan);
    return { tipo: 'conjuros', cambios: plan.cambios.map((c) => ({ idClase: c.idClase, olvida: c.olvida.id, aprende: c.aprende.id })) };
}

/** La primera fila de «Lo que cambia» (lienzo, pantalla 4): lo reciclado, con su libro y su página. */
export function filaDelReciclaje(plan: PlanReciclaje): CambioSubida {
    const conExtra = (nombre: string, extra: string) => extra ? `${nombre} (${extra})` : nombre;
    if (plan.tipo === 'dote')
        return {
            que: 'Reciclaje: dote',
            antes: conExtra(plan.quita.nombre, plan.quita.extra),
            ahora: conExtra(plan.pone.nombre, plan.pone.extra),
            porque: `${plan.quita.indiceNivel === null ? 'Dote sin su nivel en el registro (como de 1.er nivel)' : `Dote de nivel ${plan.quita.indiceNivel + 1}`}; Manual del jugador II, pág. 195`,
        };
    if (plan.tipo === 'idioma')
        return { que: 'Reciclaje: idioma', antes: plan.quita.nombre, ahora: plan.pone.nombre, porque: 'Un idioma por otro; Manual del jugador II, pág. 196' };
    if (plan.tipo === 'rangos')
        return {
            que: 'Reciclaje: habilidades', antes: `${plan.quita.nombre} −${plan.rangos}`, ahora: `${plan.pone.nombre} +${plan.rangos}`,
            porque: `Traspasa ${plan.rangos} ${plan.rangos === 1 ? 'rango' : 'rangos'}; Manual del jugador II, pág. 196`,
        };
    if (plan.tipo === 'rasgo') {
        const { hueco } = plan;
        const donde = hueco.grupo === null
            ? `${hueco.tiene.especial?.nombre ?? 'Aptitud'} de ${hueco.clase.toLowerCase()}, nivel ${hueco.nivelClase}`
            : `${hueco.clase}, nivel ${hueco.nivelClase}`;
        return {
            que: 'Reciclaje: rasgo de clase', antes: nombreDeLoQueTiene(hueco), ahora: nombreDeOpcion(plan.pone, plan.doteElegida?.dote),
            porque: `${donde}, otra opción del mismo hueco; Manual del jugador II, pág. 195`,
        };
    }
    if (plan.tipo === 'dominio') {
        const { hueco } = plan;
        return {
            que: 'Reciclaje: dominio', antes: hueco.tiene.nombre, ahora: plan.pone.nombre,
            porque: `${hueco.clase}, nivel 1: otro dominio ${hueco.deidad ? `de ${hueco.deidad}` : 'que puede elegir sin deidad'}; Manual del jugador II, pág. 195`,
        };
    }
    if (plan.tipo === 'mascota') {
        const { hueco } = plan;
        const [antes, ahora] = nombresDelCambio(hueco.tiene, plan.pone);
        return {
            que: `Reciclaje: ${nombreDeLaMascota(hueco.mascota)}`, antes, ahora,
            porque: `${hueco.clase}: otra criatura de la misma elección, de su lista (nivel ${hueco.nivelEleccion} o menos); Manual del jugador II, pág. 195`,
        };
    }
    if (plan.tipo === 'nivel_sustitucion')
        return {
            que: 'Reciclaje: nivel de sustitución', antes: plan.hueco.nombreTiene, ahora: plan.pone.nombre,
            porque: `${plan.hueco.clase}, nivel ${plan.hueco.nivelClase}: otro nivel de ese nivel de la clase (${textoDePg(plan.analisis.pg.delta)}); Manual del jugador II, pág. 197`,
        };
    if (plan.tipo === 'escuela')
        return {
            que: 'Reciclaje: especialización', antes: nombreDeLaEspecializacion(plan.hueco.tiene), ahora: nombreDeLaEspecializacion(plan.pone),
            porque: `${plan.hueco.clase}, nivel 1: la especialización y las prohibidas, como un solo rasgo; Manual del jugador II, pág. 195`,
        };
    const clases = Array.from(new Set(plan.cambios.map((c) => c.clase.toLowerCase())));
    return {
        que: 'Reciclaje: conjuros',
        antes: plan.cambios.map((c) => c.olvida.nombre).join(', '),
        ahora: plan.cambios.map((c) => c.aprende.nombre).join(', '),
        porque: `Conocidos de ${unirLista(clases, 'y')}, del mismo nivel; Manual del jugador II, pág. 196`,
    };
}

/**
 * Las filas de «Lo que cambia» de lo reciclado: la suya (`filaDelReciclaje`) y, de un rasgo de clase, lo que cambia solo
 * con él (las dotes que su tabla da por la opción).
 */
export function filasDelReciclaje(plan: PlanReciclaje): CambioSubida[] {
    const filas = [filaDelReciclaje(plan)];
    // Un dominio o la escuela: lo que da cada uno (su poder, sus dotes…, los bonos del especialista) y el libro.
    if (plan.tipo === 'dominio' || plan.tipo === 'escuela') {
        plan.derivados.forEach((d) => filas.push({
            que: `Reciclaje: ${d.que.toLowerCase()}`, antes: d.antes, ahora: d.ahora,
            porque: plan.tipo === 'dominio' ? 'Lo da el dominio: cambia solo; Manual del jugador II, pág. 194' : 'Lo da la especialización: cambia solo; Manual del jugador, pág. 48',
        }));
        if (plan.tipo === 'escuela' && plan.libroSinPreparar.length > 0)
            filas.push({
                que: 'Reciclaje: el libro', antes: plan.libroSinPreparar.join(', '), ahora: 'Se quedan en el libro: no se pueden preparar',
                porque: 'Son de una escuela que pasa a estar prohibida; Manual del jugador II, pág. 195',
            });
        return filas;
    }
    if (plan.tipo === 'nivel_sustitucion') {
        const lista = (que: 'nombreQuita' | 'nombrePone') => plan.analisis.cambios.map((c) => c[que]).filter((n) => n).join(', ');
        const salen = lista('nombreQuita');
        const entran = [lista('nombrePone'), plan.doteElegida ? nombreConExtra(plan.doteElegida.dote) : ''].filter((n) => n).join(', ');
        if (salen || entran)
            filas.push({ que: 'Reciclaje: lo que da el nivel', antes: salen || '—', ahora: entran || '—', porque: 'Lo dice la tabla de su clase con el nivel nuevo; Manual del jugador II, pág. 197' });
        const { pg } = plan.analisis;
        if (pg.pasos !== 0)
            filas.push({ que: 'Reciclaje: PG', antes: `d${pg.carasAntes}`, ahora: `d${pg.carasDespues} (${textoDePg(pg.delta)})`, porque: 'Sin volver a tirar: 1 PG por paso de dado (2 en el 1.er nivel de su clase); Manual del jugador II, pág. 197' });
        const rangos = plan.rangos.filter((r) => r.rangos !== 0);
        if (rangos.length > 0)
            filas.push({
                que: 'Reciclaje: puntos de habilidad', antes: `${textoConSigno(plan.analisis.puntos, '−')} puntos`,
                ahora: rangos.map((r) => `${r.nombre} ${textoConSigno(r.rangos, '−')}`).join(', '), porque: 'Los puntos del nivel nuevo; Manual del jugador II, pág. 197',
            });
        if (plan.traspaso)
            filas.push({
                que: 'Reciclaje: traspaso', antes: `${plan.traspaso.quita.nombre} −${plan.traspaso.rangos}`, ahora: `${plan.traspaso.pone.nombre} +${plan.traspaso.rangos}`,
                porque: 'A una habilidad de clase que añade el nivel nuevo; Manual del jugador II, pág. 197',
            });
        if (plan.olvidados.length > 0)
            filas.push({ que: 'Reciclaje: conocidos', antes: plan.olvidados.map((o) => o.nombre).join(', '), ahora: 'Olvidados', porque: 'El nivel nuevo da menos conocidos; Manual del jugador II, pág. 197' });
        return filas;
    }
    if (plan.tipo === 'mascota') {
        derivadosDeLaMascota(plan).forEach((d) => filas.push({
            que: `Reciclaje: ${d.que.toLowerCase()}`, antes: d.antes, ahora: d.ahora, porque: 'Como al elegirla, con su nivel de ahora; Manual del jugador II, pág. 195',
        }));
        return filas;
    }
    const derivados = plan.tipo === 'rasgo' ? plan.cambios.filter((c) => c.derivado) : [];
    if (derivados.length > 0)
        filas.push({
            que: 'Reciclaje: lo que cambia solo',
            antes: derivados.map((c) => c.nombreQuita).filter((n) => n).join(', ') || '—',
            ahora: derivados.map((c) => c.nombrePone).filter((n) => n).join(', ') || '—',
            porque: 'Lo da su tabla por la opción; Manual del jugador II, pág. 194',
        });
    return filas;
}

/** Las aptitudes que entran con lo reciclado (un rasgo de clase): no son del nivel nuevo. */
export function aptitudesDelReciclaje(plan: PlanReciclaje | null): Array<{ nombre: string; extra: string; }> {
    if (plan?.tipo === 'dominio' || plan?.tipo === 'mascota')
        return plan.aptitudesNuevas.map((a) => ({ ...a }));
    if (plan?.tipo === 'nivel_sustitucion')
        return plan.analisis.cambios.filter((c) => c.tipo === 'especial' && c.pone).map((c) => ({ nombre: c.pone!.nombre, extra: c.pone!.extra }));
    if (plan?.tipo !== 'rasgo')
        return [];
    return plan.cambios.filter((c) => c.tipo === 'especial' && c.pone).map((c) => ({ nombre: c.pone!.nombre, extra: c.pone!.extra }));
}

/**
 * La `entrada` con el reciclaje hecho: la ficha sobre la que sigue la subida (la que se manda lleva, además, el nivel).
 * Lo nuevo va en el hueco de lo antiguo (la dote, con su origen; el idioma y el conocido, con el suyo); los rangos pasan
 * de una habilidad a otra (`claseaDestino`, si la de destino no tenía fila y es de clase). Los niveles no cambian: el
 * registro del cambio lo apunta la API en el nivel en que se eligió lo antiguo. Con `motor` (su cuerpo antes y después
 * del cambio), también lo que daba lo antiguo y lo que da lo nuevo: los modificadores y los rangos varios de una dote (la
 * API los guarda tal cual) y lo que suma a una característica.
 */
export function fichaConElReciclaje(entrada: PersonajeCreateRequestDto, reciclaje: ReciclajeSubidaDto,
    opciones: {
        origenDote?: string; claseaDestino?: boolean; motor?: { antes: PersonajeCreateRequestDto; despues: PersonajeCreateRequestDto; } | null;
        /**
         * El plan de un rasgo de clase: lo que cambia, con sus orígenes y lo derivado (`fichaConElRasgo`); un dominio, con lo
         * que cambia el motor (`fichaConElDominio`); la escuela (`fichaConLaEscuela`), o la mascota, la del motor (`fichaConLaMascota`).
         */
        rasgo?: PlanDeRasgoDeClase;
        /** El plan de un nivel de sustitución (`fichaConElNivelDeSustitucion`, con lo que cambia el motor). */
        nivel?: PlanNivelSustitucion;
    } = {})
    : PersonajeCreateRequestDto {
    if (reciclaje.tipo === 'nivel_sustitucion' && opciones.nivel)
        return fichaConElNivelDeSustitucion(entrada, opciones.nivel, opciones.motor);
    const rasgo = reciclaje.tipo === 'rasgo' ? opciones.rasgo : undefined;
    const ficha: PersonajeCreateRequestDto = rasgo?.tipo === 'rasgo' ? fichaConElRasgo(entrada, rasgo)
        : rasgo?.tipo === 'dominio' ? fichaConElDominio(entrada, rasgo, opciones.motor)
            : rasgo?.tipo === 'escuela' ? fichaConLaEscuela(entrada, rasgo)
                : rasgo?.tipo === 'mascota' ? fichaConLaMascota(entrada, rasgo, opciones.motor)
                    : JSON.parse(JSON.stringify(entrada));
    const col: any = ficha.colecciones = { ...(ficha.colecciones ?? {}) };
    if (reciclaje.tipo === 'nivel_sustitucion') {
        // Sin su plan no se sabe qué cambia: la ficha va tal cual (no se llega aquí desde la subida).
    } else if (reciclaje.tipo === 'rasgo') {
        // Ya hecho: `fichaConElRasgo`, `fichaConElDominio`, `fichaConLaEscuela` o `fichaConLaMascota`, con lo de la opción y lo derivado.
    } else if (reciclaje.tipo === 'dote') {
        const { quita, pone } = reciclaje;
        const dotes: any[] = col.dotes = [...(col.dotes ?? [])];
        const quitada = sacarDoteDeLaFicha(dotes, quita.idDote, quita.idExtra, opciones.origenDote);
        const origen = `${quitada?.origen ?? opciones.origenDote ?? ''}`.trim();
        dotes.push({ idDote: toInt(pone.idDote), idExtra: extraComparable(pone.idExtra), ...(origen ? { origen } : {}) });
        // Los conocidos de más que daba (Conocimiento de conjuros) se van con ella (revisión del máster de la tanda 4, duda 7).
        col.conjurosConocidos = sinLosConjurosDeDotesQueSeVan(col.conjurosConocidos, dotes, opciones.motor);
        // La que mantenía sin sus prerrequisitos (`requisitos_dote`) y ya no tiene: fuera, o la API la rechaza.
        if (ficha.decisionesHomebrew && !dotes.some((x) => toInt(x?.idDote) === toInt(quita.idDote)))
            ficha.decisionesHomebrew = ficha.decisionesHomebrew
                .filter((d) => !(d.tipo === 'requisitos_dote' && toInt(d.idElemento) === toInt(quita.idDote)));
    } else if (reciclaje.tipo === 'idioma') {
        const idiomas: any[] = col.idiomas = [...(col.idiomas ?? [])];
        const quitado = sacarPrimero(idiomas, (x) => toInt(x?.idIdioma) === toInt(reciclaje.quita.idIdioma));
        const origen = `${quitado?.origen ?? ''}`.trim();
        idiomas.push({ idIdioma: toInt(reciclaje.pone.idIdioma), ...(origen ? { origen } : {}) });
    } else if (reciclaje.tipo === 'rangos') {
        const rangos = Math.max(0, toInt(reciclaje.rangos));
        const clave = claveDeHabilidadConExtra;
        const base: any[] = (col.habilidades?.base ?? []).map((h: any) => ({ ...h }));
        const origen = base.find((h) => clave(h) === clave(reciclaje.quita));
        if (origen)
            origen.rangos = Math.max(0, toInt(origen.rangos) - rangos);
        const destino = filaDeLaHabilidad(base, reciclaje.pone.idHabilidad, reciclaje.pone.idExtra);
        if (destino)
            destino.rangos = toInt(destino.rangos) + rangos;
        else
            base.push({ idHabilidad: toInt(reciclaje.pone.idHabilidad), idExtra: toInt(reciclaje.pone.idExtra), clasea: !!opciones.claseaDestino,
                rangos, rangosVarios: 0, modVarios: '' });
        col.habilidades = { ...(col.habilidades ?? {}), base };
    } else {
        const conocidos: any[] = col.conjurosConocidos = [...(col.conjurosConocidos ?? [])];
        reciclaje.cambios.forEach((c) => {
            const olvidado = sacarPrimero(conocidos, (x) => !x?.copiado && toInt(x?.idConjuro) === toInt(c.olvida) && toInt(x?.idClase) === toInt(c.idClase));
            const origen = `${olvidado?.origen ?? ''}`.trim();
            // El que entra por uno de más de una dote (Conocimiento de conjuros) ocupa su sitio en ella.
            const idDote = Math.max(0, toInt(olvidado?.idDote));
            conocidos.push({ idConjuro: toInt(c.aprende), idClase: toInt(c.idClase), ...(origen ? { origen } : {}), ...(idDote > 0 ? { idDote } : {}) });
        });
    }
    const motor = opciones.motor;
    if (motor)
        aplicarLoQueDanLasDotes(ficha, motor.antes, motor.despues);
    return ficha;
}

// --- Con el motor de la creación ------------------------------------------------------------------------------------

/** Lo que el reciclaje quitaría del personaje, para ver qué deja de cumplir sus prerrequisitos. */
export interface LoQueQuita {
    dote?: { idDote: number; idExtra: number; origen: string; };
    /** Varias dotes (las de un rasgo de clase y lo que da su tabla por él). */
    dotes?: Array<{ idDote: number; idExtra: number; origen: string; }>;
    /** Aptitudes de sus clases; con `soloElExtra`, solo su extra (la de «Elegir», que se queda con otro). */
    aptitudes?: Array<{ id: number; idExtra: number; soloElExtra?: boolean; }>;
    idioma?: string;
    rangos?: { idHabilidad: number; idExtra: number; rangos: number; };
    conjuros?: Array<{ idConjuro: number; clase: string; }>;
    /** Dominios, por su nombre (el de un dominio que se recicla: una clase de prestigio que lo pide). */
    dominios?: string[];
    /**
     * Otra especialización (la escuela del mago que se recicla), con lo elegido en el selector y sus escuelas: lo que pide
     * especializarse en una escuela o lanzar conjuros de una que pasa a estar prohibida.
     */
    escuela?: EspecializacionElegida;
    /**
     * Otra mascota (la que se recicla): la que tiene se va con lo que su amo lleva por ella y entra la del plan. Cambia más
     * de lo que se restaura aquí: quien lo pide guarda y restaura el motor (`motivoDeLaMascota`).
     */
    mascota?: PlanMascota;
}

/** Las clases que tiene, del catálogo del motor. */
function clasesQueTiene(motor: NuevoPersonajeService): Clase[] {
    return (motor.PersonajeCreacion.desgloseClases ?? [])
        .filter((c) => toInt(c?.Nivel) > 0)
        .map((c) => motor.claseDelCatalogo(toInt(c?.Id)))
        .filter((c): c is Clase => !!c);
}

/**
 * Lo que no cumplía cada clase que tiene (sus prerrequisitos: `evaluarClaseParaSeleccion` con `soloPrerrequisitos`, para
 * que una de prestigio terminada o cerrada no se quede en «nivel máximo»), para ver después qué deja de cumplir
 * (`clasesQueDejanDeCumplir`). Lo usan el reciclaje (`loQueDejariaDeCumplir`) y la raza mutada adquirida.
 */
export function razonesDeSusClases(motor: NuevoPersonajeService): Map<number, Set<string>> {
    return new Map(clasesQueTiene(motor).map((c) => [toInt(c.Id), new Set(motor.evaluarClaseParaSeleccion(c, { soloPrerrequisitos: true }).razones ?? [])]));
}

/**
 * Las clases que dejan de cumplir lo que piden (una de prestigio que pide una dote, unos rangos o una raza): solo lo que no
 * fallaba antes (`antes`, de `razonesDeSusClases`). Con la raza mutada adquirida, quedan ex mientras no cumplan (*El arcano
 * completo*, pág. 17), como al adquirir una plantilla.
 */
export function clasesQueDejanDeCumplir(motor: NuevoPersonajeService, antes: Map<number, Set<string>>)
    : Array<{ idClase: number; nombre: string; razones: string[]; }> {
    return clasesQueTiene(motor).flatMap((c) => {
        const previas = antes.get(toInt(c.Id)) ?? new Set<string>();
        const razones = (motor.evaluarClaseParaSeleccion(c, { soloPrerrequisitos: true }).razones ?? []).filter((r) => !previas.has(r));
        return razones.length > 0 ? [{ idClase: toInt(c.Id), nombre: `${c.Nombre}`, razones }] : [];
    });
}

/**
 * Lo que dejaría de cumplir sus prerrequisitos si el personaje perdiera `quita`: sus dotes (cada una en el nivel en que la
 * eligió, como la corrección: `dotesSinSusPrerrequisitos`) y sus clases (una de prestigio, con lo que pide su
 * `evaluarClaseParaSeleccion`). Solo lo que cumplía antes; el motor se queda como estaba. Frases: «Movilidad (No cumple: Esquiva)».
 */
export function loQueDejariaDeCumplir(motor: NuevoPersonajeService, quita: LoQueQuita): string[] {
    const pj = motor.PersonajeCreacion;
    const dotesAntes = new Set(motor.dotesSinSusPrerrequisitos().map(claveDoteDeLaFicha));
    const razonesAntes = razonesDeSusClases(motor);
    const guardado = {
        claseas: (pj.Claseas ?? []).map((e) => ({ ...e })),
        contextuales: [...(pj.DotesContextuales ?? [])],
        dotes: [...(pj.Dotes ?? [])],
        habilidades: (pj.Habilidades ?? []).map((h) => ({ ...h })),
        idiomas: [...(pj.Idiomas ?? [])],
        conjuros: [...(pj.Conjuros ?? [])],
        dominios: [...(pj.Dominios ?? [])],
        especialista: pj.Escuela_especialista,
        prohibidas: pj.Escuelas_prohibidas,
    };
    const quitadas = [...(quita.dote ? [quita.dote] : []), ...(quita.dotes ?? [])];
    try {
        quitadas.forEach((d) => {
            const quitada = sacarPrimero(pj.DotesContextuales ?? [], (x) => toInt(x?.Dote?.Id) === d.idDote
                && toInt(x?.Contexto?.Id_extra) === d.idExtra && `${(x?.Contexto as any)?.Origen ?? ''}` === d.origen);
            sacarPrimero(pj.Dotes ?? [], (x) => normalizarTexto(x?.Nombre ?? '') === normalizarTexto(quitada?.Dote?.Nombre ?? '')
                && `${x?.Origen ?? ''}` === d.origen);
        });
        (quita.aptitudes ?? []).forEach((a) => {
            const es = (x: any) => toInt(x?.Id) === a.id && mismoExtra(x?.Id_extra, a.idExtra);
            if (!a.soloElExtra)
                sacarPrimero(pj.Claseas ?? [], es);
            else
                pj.Claseas = (pj.Claseas ?? []).map((x) => es(x) ? { ...x, Id_extra: 0, Extra: '' } : x);
        });
        if (quita.idioma)
            sacarPrimero(pj.Idiomas ?? [], (x) => normalizarTexto(x?.Nombre ?? '') === normalizarTexto(quita.idioma ?? ''));
        if (quita.rangos) {
            const r = quita.rangos;
            const h = (pj.Habilidades ?? []).find((x) => !x?.Custom && toInt(x?.Id) === r.idHabilidad);
            if (h)
                h.Rangos = Math.max(0, toNumber(h.Rangos) - r.rangos);
        }
        (quita.conjuros ?? []).forEach((c) => sacarPrimero(pj.Conjuros ?? [], (x) => toInt(x?.Id) === c.idConjuro && esConjuroDeLaClase(x, normalizarTexto(c.clase))));
        (quita.dominios ?? []).forEach((nombre) => sacarPrimero(pj.Dominios ?? [], (x) => normalizarTexto(x?.Nombre ?? '') === normalizarTexto(nombre)));
        if (quita.escuela)
            aplicarEspecializacion(motor, quita.escuela);
        if (quita.mascota)
            aplicarMascotaAlMotor(motor, quita.mascota);

        const sinDote = (d: DoteDeLaFicha) => !quitadas.some((q) => claveDoteDeLaFicha(d) === claveDoteDeLaFicha(q));
        const motivos = motor.dotesSinSusPrerrequisitos()
            .filter((d) => !dotesAntes.has(claveDoteDeLaFicha(d)) && sinDote(d))
            .map((d) => `${d.nombre} (${(d.razones ?? []).join('; ') || 'sus prerrequisitos'})`);
        clasesQueDejanDeCumplir(motor, razonesAntes).forEach((c) => motivos.push(`${c.nombre} (${c.razones.join('; ')})`));
        return motivos;
    } finally {
        pj.Claseas = guardado.claseas;
        pj.DotesContextuales = guardado.contextuales;
        pj.Dotes = guardado.dotes;
        pj.Habilidades = guardado.habilidades;
        pj.Idiomas = guardado.idiomas;
        pj.Conjuros = guardado.conjuros;
        pj.Dominios = guardado.dominios;
        pj.Escuela_especialista = guardado.especialista;
        pj.Escuelas_prohibidas = guardado.prohibidas;
    }
}

/** Por qué no se recicla lo que necesita lo que tiene (`loQueDejariaDeCumplir`): «Lo necesita lo que tiene: …»; `null` si nada. */
function motivoDeLoQueLoNecesita(rotas: readonly string[], articulo: 'Lo' | 'La' = 'Lo'): string | null {
    return rotas.length > 0 ? `${articulo} necesita lo que tiene: ${rotas.join('; ')}.` : null;
}

/**
 * Las dotes del personaje (no las de su raza ni sus plantillas) y si se pueden reciclar: solo las elegidas en un hueco
 * (de nivel, adicional de una clase o de la raza: `esDoteElegida`) y que nada de lo que tiene necesite. Una que ya no
 * cumple sus prerrequisitos sí se recicla (MJ II, pág. 200).
 */
export function dotesParaReciclar(motor: NuevoPersonajeService, rasgos: HuecoDeRasgo[] = []): DoteReciclable[] {
    // La de un grupo de la tabla de su clase (las del monje): se recicla con su rasgo.
    const deUnRasgo = (idDote: number, idExtra: number, origen: string) => rasgos.find((h) => !!h.tiene.dote && !!h.doteQueTiene
        && h.doteQueTiene.id === idDote && mismoExtra(h.doteQueTiene.idExtra, idExtra) && h.doteQueTiene.origen === origen);
    return motor.dotesDelPersonaje().map((d) => {
        const idDote = toInt(d?.Dote?.Id);
        const idExtra = toInt(d?.Contexto?.Id_extra);
        const origen = `${(d?.Contexto as any)?.Origen ?? ''}`;
        const fila = {
            idDote, idExtra, origen, nombre: `${d?.Dote?.Nombre ?? ''}`, extra: idExtra > 0 ? `${d?.Contexto?.Extra ?? ''}` : '',
            indiceNivel: motor.indiceNivelDeLaDote(idDote, idExtra),
        };
        const rasgo = deUnRasgo(idDote, idExtra, origen);
        // La aptitud cuyo extra se eligió con una energía de esta dote (la especialidad elemental, con la de *Sustitución de
        // energía*; C2 de la revisión del máster de la 8y): sin otra igual, la dote no se recicla.
        const atada = rasgos.find((h) => toInt(h.energiaDeLaDote) === idDote && toInt(h.tiene.especial?.energia?.Id) === idExtra);
        if (atada && idExtra > 0 && motor.energiasElegidasConLaDote(idDote).filter((e) => e === idExtra).length < 2)
            return {
                ...fila, motivo: `La necesita ${atada.tiene.especial!.nombre} (${atada.tiene.especial!.extra}; ${atada.clase.toLowerCase()}, nivel `
                    + `${atada.nivelClase}): su energía tiene que ser una de las de ${fila.nombre}.`,
            };
        if (rasgo)
            return { ...fila, motivo: `Es de un rasgo de clase (${rasgo.clase.toLowerCase()}, nivel ${rasgo.nivelClase}): se recicla con «Reciclar un rasgo de clase».` };
        if (!motor.esDoteElegida(origen))
            return { ...fila, motivo: origen.trim() ? `No se eligió: la da ${origen.trim()}.` : 'No se eligió en ningún nivel.' };
        const rotas = loQueDejariaDeCumplir(motor, { dote: { idDote, idExtra, origen } });
        return { ...fila, motivo: motivoDeLoQueLoNecesita(rotas, 'La') };
    }).filter((d) => d.idDote > 0);
}

/**
 * El hueco de la dote que se recicla, en el motor: la quita y registra otra pendiente en su mismo hueco (su origen, el tipo
 * que admite: la dote adicional de una clase, otra de su lista) y en el nivel en que se eligió (sin él, a 1.er nivel),
 * con las candidatas del selector de la creación sin la que se va. Cambia el motor: quien llama lo deja como estaba.
 * `conHomebrew`: si se ofrecen las homebrew (la ficha ya lo es y la campaña lo admite).
 */
export function huecoDeLaDoteReciclada(motor: NuevoPersonajeService, dote: DoteReciclable, conHomebrew: boolean)
    : { pendiente: DotePendienteState; candidatos: DoteSelectorCandidato[]; } | null {
    if (!motor.quitarDoteDeLaFicha(dote.idDote, dote.idExtra, dote.origen))
        return null;
    const pendiente = motor.registrarDoteEnLugarDe(dote, dote.indiceNivel ?? 0);
    const candidatos = candidatasEnLugarDe(motor.obtenerCandidatosDotePendiente(pendiente.id), { id: dote.idDote, idExtra: dote.idExtra }, conHomebrew);
    return { pendiente, candidatos };
}

/**
 * Los rasgos de clase que puede reciclar (`huecosDeRasgo`) y, si no, por qué: lo que depende de lo que tiene en el hueco y
 * se eligió después lo bloquea, como en las dotes (una dote o una clase de prestigio: el explorador con Defensa con dos
 * armas no cambia de estilo, MJ II pág. 195). Se mira sin lo que tiene y sin lo que su tabla da por ello (lo derivado, sus
 * dotes y sus aptitudes, que cambian solas); el motor se queda como estaba. `aptitudes`: el detalle de las aptitudes con
 * «Elegir», para sus opciones. Tampoco se recicla el extra que necesita otra aptitud con `Extras_de` (C1 de la revisión del
 * máster de la 8z: el terreno de la familiaridad que mejoró la familiaridad mejorada; `loNecesitaPorSusExtras`).
 */
export function rasgosParaReciclar(motor: NuevoPersonajeService, aptitudes: ReadonlyMap<number, EspecialClaseDetalle | null> = new Map())
    : HuecoDeRasgo[] {
    const huecos = huecosDeRasgo(motor, aptitudes);
    const reglas = motor.reglasDeLosExtrasDeAptitud();
    return huecos.map((hueco) => {
        if (hueco.motivo)
            return hueco;
        const { tiene, doteQueTiene } = hueco;
        const especial = tiene.especial;
        // La de una sola elección que toma su extra de esta cambia con ella (la expulsión, con la conversión; tanda 11).
        const laNecesita = especial ? huecos.find((otro) => otro !== hueco && !!otro.idEspecial && !!otro.tiene.especial
            && aptitudes.get(otro.idEspecial)?.Una_eleccion !== true
            && loNecesitaPorSusExtras(aptitudes.get(otro.idEspecial), reglas, [otro.tiene.especial.idExtra], especial.id, especial.idExtra)) : undefined;
        if (laNecesita)
            return {
                ...hueco, motivo: `Lo necesita ${laNecesita.tiene.especial!.nombre} (${laNecesita.tiene.especial!.extra}; `
                    + `${laNecesita.clase.toLowerCase()}, nivel ${laNecesita.nivelClase}): su extra tiene que ser uno de los ya elegidos con ${especial!.nombre}.`,
            };
        const derivadas = derivadasDelCambio(motor, hueco, null).filter((c) => !!c.quita);
        const rotas = loQueDejariaDeCumplir(motor, {
            dotes: [
                ...(doteQueTiene ? [{ idDote: doteQueTiene.id, idExtra: doteQueTiene.idExtra, origen: doteQueTiene.origen }] : []),
                ...derivadas.filter((c) => c.tipo === 'dote').map((c) => ({ idDote: c.quita!.id, idExtra: c.quita!.idExtra, origen: `${c.quita!.origen ?? ''}` })),
            ],
            aptitudes: [
                ...(tiene.especial && !hueco.aptitudCompartida ? [{ id: tiene.especial.id, idExtra: tiene.especial.idExtra, soloElExtra: hueco.grupo === null }] : []),
                ...derivadas.filter((c) => c.tipo === 'especial' && !c.conservar).map((c) => ({ id: c.quita!.id, idExtra: c.quita!.idExtra })),
            ],
        });
        const motivo = motivoDeLoQueLoNecesita(rotas);
        return motivo ? { ...hueco, motivo } : hueco;
    });
}

/**
 * Los dominios que puede reciclar (`huecosDeDominio`) y, si no, por qué: lo que depende del que tiene y se eligió después lo
 * bloquea (una dote o una clase de prestigio que lo pide, o que pide una dote o una aptitud de su poder). Se mira sin él y
 * sin lo que da (sus dotes y sus aptitudes, que cambian solas); el motor se queda como estaba.
 */
export function dominiosParaReciclar(motor: NuevoPersonajeService, entrada: PersonajeCreateRequestDto, nivelPersonaje: number,
    conHomebrew: boolean): HuecoDeDominio[] {
    return huecosDeDominio(motor, entrada, nivelPersonaje, conHomebrew).map((hueco) => {
        if (hueco.motivo)
            return hueco;
        const da = loQueDaElDominio(motor, hueco.tiene);
        // Sus aptitudes, si no las da también otro dominio que le quede.
        const deOtros = new Set(motor.dominiosQueLeQuedan(hueco.tiene.id, null).flatMap((d) => d.Especiales ?? []).map((e) => normalizarTexto(e?.Nombre ?? '')));
        const rotas = loQueDejariaDeCumplir(motor, {
            dominios: [hueco.tiene.nombre],
            dotes: da.dotes.map(({ idDote, idExtra, origen }) => ({ idDote, idExtra, origen })),
            aptitudes: da.aptitudes.filter((a) => !deOtros.has(normalizarTexto(a.nombre))).map(({ id, idExtra }) => ({ id, idExtra })),
        });
        const motivo = motivoDeLoQueLoNecesita(rotas);
        return motivo ? { ...hueco, motivo } : hueco;
    });
}

/**
 * Lo que cambia al reciclar el nivel del hueco con `pone` (`analizarElNivel`) y, si se puede, lo que dejaría de cumplir lo
 * que tiene sin lo que sale (una dote o una clase de prestigio que pide una aptitud o una dote de ese nivel): se bloquea,
 * no se quita en cascada (MJ II, pág. 197). El motor se queda como estaba.
 */
export function analizarElNivelParaReciclar(motor: NuevoPersonajeService, entrada: PersonajeCreateRequestDto, hueco: HuecoDeNivelSustitucion,
    pone: OpcionDeNivelReciclable, nivelPersonaje: number): AnalisisDelNivel {
    const analisis = analizarElNivel(motor, entrada, hueco, pone, nivelPersonaje);
    if (analisis.motivo)
        return analisis;
    const salen = analisis.cambios.filter((c) => !!c.quita);
    const rotas = loQueDejariaDeCumplir(motor, {
        dotes: salen.filter((c) => c.tipo === 'dote').map((c) => ({ idDote: c.quita!.id, idExtra: c.quita!.idExtra, origen: `${c.quita!.origen ?? ''}` })),
        aptitudes: salen.filter((c) => c.tipo === 'especial').map((c) => ({ id: c.quita!.id, idExtra: c.quita!.idExtra })),
    });
    const motivo = motivoDeLoQueLoNecesita(rotas);
    return motivo ? { ...analisis, motivo } : analisis;
}

/**
 * Lo que dejaría de cumplir con otra especialización (`plan`, la escuela que se recicla): una dote o una clase de prestigio
 * que pide especializarse en la que tiene o lanzar conjuros de una escuela que pasa a estar prohibida. Se bloquea, no se
 * quita en cascada; el motor se queda como estaba. `null` si no rompe nada.
 */
export function motivoDeLaEscuela(motor: NuevoPersonajeService, plan: PlanEscuela): string | null {
    return motivoDeLoQueLoNecesita(loQueDejariaDeCumplir(motor, { escuela: especializacionDelPlan(plan) }));
}

/**
 * Lo que dejaría de cumplir con otra mascota (`plan`, la que se recicla): lo elegido después que dependa de la que se va
 * (una dote o una clase de prestigio que pide algo que le da ella al amo). Se bloquea, no se quita en cascada; el motor se
 * queda como estaba. `null` si no rompe nada.
 */
export function motivoDeLaMascota(motor: NuevoPersonajeService, plan: PlanMascota): string | null {
    const estado = motor.exportarEstadoSubida();
    try {
        return motivoDeLoQueLoNecesita(loQueDejariaDeCumplir(motor, { mascota: plan }));
    } finally {
        motor.restaurarEstadoSubida(estado);
    }
}

/**
 * Los idiomas que conoce, venga de donde venga, y si se pueden olvidar (no uno secreto, `Secreto` del catálogo, ni uno que
 * pida algo que tiene), y los que puede aprender en su lugar: los que no conoce y no son secretos (MJ II, pág. 196).
 */
export function idiomasParaReciclar(motor: NuevoPersonajeService, entrada: PersonajeCreateRequestDto, conHomebrew: boolean)
    : { quitables: IdiomaReciclable[]; aprendibles: Array<{ idIdioma: number; nombre: string; }>; } {
    const catalogo = motor.EstadoFlujo.ventajas.catalogoIdiomas ?? [];
    const conoce = new Set((entrada.colecciones?.idiomas ?? []).map((i) => toInt(i.idIdioma)));
    const quitables = (entrada.colecciones?.idiomas ?? []).map((i) => {
        const idioma = catalogo.find((c) => toInt(c?.Id) === toInt(i.idIdioma));
        const nombre = `${idioma?.Nombre ?? `#${toInt(i.idIdioma)}`}`;
        if (idioma?.Secreto)
            return { idIdioma: toInt(i.idIdioma), nombre, motivo: 'Es un idioma secreto: no se recicla.' };
        const rotas = loQueDejariaDeCumplir(motor, { idioma: nombre });
        return { idIdioma: toInt(i.idIdioma), nombre, motivo: motivoDeLoQueLoNecesita(rotas) };
    });
    const aprendibles = catalogo
        .filter((c) => toInt(c?.Id) > 0 && !c.Secreto && !conoce.has(toInt(c.Id)) && (conHomebrew || c.Oficial !== false))
        .map((c) => ({ idIdioma: toInt(c.Id), nombre: `${c.Nombre ?? ''}` }))
        .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
    return { quitables, aprendibles };
}

/**
 * Si la habilidad sería de clase para una clase que puede subir (`habilidadesDeClaseDeLaClase` del motor; sin especialidad
 * fija, cualquiera de su familia).
 */
function esHabilidadDeClaseDe(motor: NuevoPersonajeService, clase: Clase, idHabilidad: number, idExtra: number): boolean {
    return motor.habilidadesDeClaseDeLaClase(clase).some((ref) =>
        laNombraLaClase(referenciaDeHabilidad(ref), toInt(idHabilidad), toInt(idExtra), (id) => motor.especialidadesDelCatalogo(id)));
}

/** Las habilidades con rangos comprados en la ficha (`entrada`), de las que se pueden traspasar rangos. */
export function habilidadesConRangos(motor: NuevoPersonajeService, entrada: PersonajeCreateRequestDto): HabilidadConRangos[] {
    const habilidades = (motor.PersonajeCreacion.Habilidades ?? []).filter((h) => !h?.Custom && toInt(h?.Id) > 0);
    return (entrada.colecciones?.habilidades?.base ?? [])
        .filter((h) => toInt(h?.rangos) >= 1)
        .map((h) => {
            // Por su id y su especialidad: con dos Saber, cada uno es una habilidad (contrato, «El reciclaje»).
            const delMotor = habilidades.find((x) => esLaHabilidad(x, h.idHabilidad, h.idExtra));
            return { idHabilidad: toInt(h.idHabilidad), idExtra: toInt(h.idExtra), nombre: delMotor ? nombreDeHabilidadConExtra(delMotor) : `#${toInt(h.idHabilidad)}`, rangos: toInt(h.rangos) };
        })
        .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
}

/**
 * Las habilidades a las que puede traspasar `rangos` desde `origen`: de clase para alguna de sus clases, contando la que
 * sube (`clasesQuePuedeSubir`: si solo lo es para una de ellas, `clases` dice cuáles), o por su raza o un dominio, como en
 * la ficha (contrato, «El reciclaje»), y sin pasar del tope (nivel de antes + 3). Una con la especialidad por elegir, cada
 * una de sus especialidades que no tenga ya (dictamen de la fase 1, B15). Las que no valen, con su motivo. Las
 * personalizadas no: el contrato no las tiene.
 */
export function destinosDeRangos(motor: NuevoPersonajeService, entrada: PersonajeCreateRequestDto, origen: HabilidadConRangos,
    rangos: number, nivelPersonaje: number, clasesQuePuedeSubir: Clase[]): DestinoDeRangos[] {
    // El de una de clase con el nivel de antes de subir (MJ II, pág. 196).
    const tope = limiteRangosHabilidad(nivelPersonaje, true);
    const guardadas = entrada.colecciones?.habilidades?.base ?? [];
    const delMotor = (motor.PersonajeCreacion.Habilidades ?? []).filter((h) => !h?.Custom && toInt(h?.Id) > 0);
    const esElOrigen = (idHabilidad: number, idExtra: number) => idHabilidad === origen.idHabilidad && mismoExtra(idExtra, origen.idExtra);
    return delMotor
        .filter((h) => !esElOrigen(toInt(h.Id), idExtraHabilidadParaGuardar(h)))
        .flatMap((h) => {
            // -1 sin extra y 0 («Elegir») si lo admite y falta: el contrato lleva 0 en los dos.
            const extraGuardado = idExtraHabilidadParaGuardar(h);
            if (!h.Soporta_extra || extraGuardado > 0)
                return [destinoDeRangos(h, Math.max(0, extraGuardado), nombreDeHabilidadConExtra(h))];
            // Por elegir: cada especialidad que no tiene ya en otra fila (esa sale con la suya).
            const idHabilidad = toInt(h.Id);
            const especialidades = (h.Extras ?? []).filter((e) => toInt(e?.Id_extra) > 0 && !esElOrigen(idHabilidad, toInt(e.Id_extra))
                && !delMotor.some((x) => toInt(x.Id) === idHabilidad && mismoExtra(idExtraHabilidadParaGuardar(x), e.Id_extra)));
            return especialidades.length > 0
                ? especialidades.map((e) => destinoDeRangos(h, toInt(e.Id_extra), `${h.Nombre ?? ''} (${e.Extra})`))
                : [{ idHabilidad, idExtra: 0, nombre: nombreDeHabilidadConExtra(h), rangos: toInt(h.Rangos), clases: null,
                    motivo: 'Aún no tiene elegida su especialidad.' }];
        })
        .sort((a, b) => Number(!!a.motivo) - Number(!!b.motivo) || a.nombre.localeCompare(b.nombre, 'es'));

    function destinoDeRangos(h: Personaje['Habilidades'][number], idExtra: number, nombre: string): DestinoDeRangos {
        const idHabilidad = toInt(h.Id);
        const guardada = guardadas.find((g) => toInt(g?.idHabilidad) === idHabilidad && mismoExtra(g?.idExtra, idExtra));
        const tiene = toInt(guardada?.rangos ?? (idExtra === Math.max(0, idExtraHabilidadParaGuardar(h)) ? h.Rangos : 0));
        const base = { idHabilidad, idExtra, nombre, rangos: tiene };
        // De clase como en la ficha: por sus clases (con sus dominios) o su raza (el motor, `esHabilidadDeClaseEnAlguna`).
        const deLasSuyas = motor.esHabilidadDeClaseEnAlguna(h);
        const deLaQueSube = deLasSuyas ? [] : clasesQuePuedeSubir.filter((c) => esHabilidadDeClaseDe(motor, c, idHabilidad, idExtra))
            .map((c) => ({ id: toInt(c.Id), nombre: `${c.Nombre}` }));
        if (!deLasSuyas && deLaQueSube.length < 1)
            return { ...base, clases: null, motivo: 'No es de clase para ninguna de sus clases, ni por su raza o un dominio, ni para las que puede subir.' };
        if (tiene + rangos > tope)
            return { ...base, clases: deLasSuyas ? null : deLaQueSube, motivo: `Con ${rangos} más pasaría de ${tope} rangos (su nivel, ${toInt(nivelPersonaje)}, + 3).` };
        return { ...base, clases: deLasSuyas ? null : deLaQueSube, motivo: null };
    }
}

/**
 * Sus clases con conocidos limitados (`Conjuros.Conocidos_total` o `Conocidos_nivel_a_nivel`: una tabla de conocidos) y
 * sus conocidos (no los copiados al libro), cada uno con su nivel en la lista de la clase y si se puede olvidar.
 */
export function conocidosParaReciclar(motor: NuevoPersonajeService, entrada: PersonajeCreateRequestDto): ClaseConConocidos[] {
    const catalogo = motor.CatalogoConjuros;
    return clasesQueTiene(motor)
        .filter((c) => !!(c.Conjuros?.Conocidos_total || c.Conjuros?.Conocidos_nivel_a_nivel))
        .map((c) => {
            const clase = { id: toInt(c.Id), nombre: `${c.Nombre}` };
            const conocidos = (entrada.colecciones?.conjurosConocidos ?? [])
                .filter((x) => !x.copiado && toInt(x.idClase) === clase.id)
                .map((x) => {
                    const conjuro = catalogo.find((k) => toInt(k?.Id) === toInt(x.idConjuro));
                    const nivel = motor.nivelDelConjuroEnSuLista(conjuro, clase);
                    const nombre = `${conjuro?.Nombre ?? `#${toInt(x.idConjuro)}`}`;
                    if (nivel < 0)
                        return { idConjuro: toInt(x.idConjuro), nombre, nivel, motivo: `No está en la lista de ${clase.nombre.toLowerCase()}.` };
                    const rotas = loQueDejariaDeCumplir(motor, { conjuros: [{ idConjuro: toInt(x.idConjuro), clase: clase.nombre }] });
                    return { idConjuro: toInt(x.idConjuro), nombre, nivel, motivo: motivoDeLoQueLoNecesita(rotas) };
                })
                .sort((a, b) => a.nivel - b.nivel || a.nombre.localeCompare(b.nombre, 'es'));
            return { ...clase, conocidos };
        })
        .filter((c) => c.conocidos.length > 0);
}

/** Los que puede aprender en lugar de un conocido de la clase: de su lista, del mismo nivel, de un manual que admite su campaña y que no conozca ya. */
export function conjurosParaAprender(motor: NuevoPersonajeService, entrada: PersonajeCreateRequestDto, clase: { id: number; nombre: string; },
    nivel: number, conHomebrew: boolean, yaElegidos: number[] = []): Conjuro[] {
    const catalogo = motor.CatalogoConjuros;
    const conoce = new Set([...(entrada.colecciones?.conjurosConocidos ?? [])
        .filter((x) => !x.copiado && toInt(x.idClase) === clase.id).map((x) => toInt(x.idConjuro)), ...yaElegidos.map((id) => toInt(id))]);
    return catalogo
        .filter((c) => (conHomebrew || c?.Oficial !== false) && motor.ManualesDeLaCampana?.ofrece(c) !== false && !conoce.has(toInt(c?.Id)) && motor.nivelDelConjuroEnSuLista(c, clase) === nivel)
        .sort((a, b) => `${a.Nombre}`.localeCompare(`${b.Nombre}`, 'es'));
}

/**
 * Lo que puede aprender con el aumento de lanzador que gana el reciclaje de un rasgo (`opcion.aumento`; los siervos, E5 de
 * la revisión del máster de la tanda 10): de cada grupo de conocidos de más que le da a su clase objetivo
 * (`conocidosDeUnNivelDeLanzadorMas`), los conjuros de su lista de esos niveles que no conoce. Sin aumento que gane, nada.
 */
export function aprendiblesDelAumento(motor: NuevoPersonajeService, entrada: PersonajeCreateRequestDto, hueco: HuecoDeRasgo,
    opcion: OpcionDeRasgo, conHomebrew: boolean): NonNullable<PlanRasgo['aprendibles']> {
    const aumento = opcion.aumento;
    if (!aumento?.gana || aumento.idClaseObjetivo <= 0)
        return [];
    return conSusCandidatos(motor, entrada, { id: aumento.idClaseObjetivo, nombre: aumento.claseObjetivo },
        motor.conocidosDeUnNivelDeLanzadorMas(hueco.idClase, hueco.nivelClase, aumento.indice, aumento.idClaseObjetivo), conHomebrew);
}

/**
 * Lo que puede aprender en el reciclaje de un nivel de sustitución que da más conocidos (`analisis.conocidosQueFaltan`):
 * de cada grupo, los conjuros de su clase de sus niveles de conjuro que no conoce (`conjurosParaAprender`).
 */
export function aprendiblesDelNivel(motor: NuevoPersonajeService, entrada: PersonajeCreateRequestDto, hueco: HuecoDeNivelSustitucion,
    analisis: AnalisisDelNivel, conHomebrew: boolean): PlanNivelSustitucion['aprendibles'] {
    return conSusCandidatos(motor, entrada, { id: hueco.idClase, nombre: hueco.clase }, analisis.conocidosQueFaltan, conHomebrew);
}

/** Cada grupo de conocidos que le faltan, con los conjuros de la clase de sus niveles que no conoce (`conjurosParaAprender`). */
function conSusCandidatos(motor: NuevoPersonajeService, entrada: PersonajeCreateRequestDto, clase: { id: number; nombre: string; },
    grupos: ConocidosQueFaltan[], conHomebrew: boolean): GrupoDeAprendibles[] {
    return grupos.map((g) => ({
        ...g,
        candidatos: g.niveles.flatMap((nivel) => conjurosParaAprender(motor, entrada, clase, nivel, conHomebrew)
            .map((c) => ({
                idConjuro: toInt(c.Id), nombre: unirMarcas(c.Nombre, motor.ManualesDeLaCampana?.marca(c)), nivel,
            }))),
    }));
}

/**
 * Hace el reciclaje en el motor, antes del nivel: así el nivel sigue ya con el cambio (los topes de rangos, los conocidos
 * del intercambio, los prerrequisitos de lo que elija). La dote, en su hueco con el selector de la creación
 * (`huecoDeLaDoteReciclada` y lo elegido en él); el idioma, los rangos y los conocidos, cambiados en el personaje.
 * `false` si no se puede (lo elegido ya no vale con el personaje de ahora).
 */
export function aplicarReciclajeAlMotor(motor: NuevoPersonajeService, plan: PlanReciclaje): boolean {
    const pj = motor.PersonajeCreacion;
    if (plan.tipo === 'rasgo')
        return aplicarRasgoAlMotor(motor, plan);
    if (plan.tipo === 'dominio')
        return motor.cambiarDominio(plan.hueco.idClase, plan.hueco.tiene.id, plan.pone.id);
    if (plan.tipo === 'escuela')
        return aplicarEspecializacion(motor, especializacionDelPlan(plan));
    if (plan.tipo === 'mascota')
        return aplicarMascotaAlMotor(motor, plan);
    if (plan.tipo === 'nivel_sustitucion')
        return aplicarNivelSustitucionAlMotor(motor, plan);
    if (plan.tipo === 'dote') {
        const hueco = huecoDeLaDoteReciclada(motor, plan.quita, true);
        return !!hueco && motor.aplicarDotePendiente(hueco.pendiente.id, plan.seleccion);
    }
    if (plan.tipo === 'idioma') {
        const idioma = (motor.EstadoFlujo.ventajas.catalogoIdiomas ?? []).find((c) => toInt(c?.Id) === plan.pone.idIdioma);
        const quitado = sacarPrimero(pj.Idiomas ?? [], (x) => normalizarTexto(x?.Nombre ?? '') === normalizarTexto(plan.quita.nombre));
        if (!idioma || !quitado)
            return false;
        pj.Idiomas.push({ Nombre: `${idioma.Nombre}`, Descripcion: `${idioma.Descripcion ?? ''}`, Secreto: !!idioma.Secreto,
            Oficial: idioma.Oficial !== false, ...(quitado.Origen ? { Origen: quitado.Origen } : {}) });
        return true;
    }
    if (plan.tipo === 'rangos')
        return traspasarRangosEnElMotor(motor, plan);
    const catalogo = motor.CatalogoConjuros;
    for (const c of plan.cambios) {
        const nuevo = catalogo.find((k) => toInt(k?.Id) === c.aprende.id);
        const olvidado = nuevo ? sacarPrimero(pj.Conjuros ?? [], (x) => toInt(x?.Id) === c.olvida.id && esConjuroDeLaClase(x, normalizarTexto(c.clase))) : undefined;
        if (!nuevo || !olvidado)
            return false;
        // El que entra por uno de más de una dote (Conocimiento de conjuros) ocupa su sitio en ella.
        const idDote = doteDelConjuro(olvidado);
        pj.Conjuros.push({ ...conocidoDeLaClase(nuevo, c.clase), ...(idDote > 0 ? { Id_dote: idDote } : {}) } as Conjuro);
    }
    return true;
}
