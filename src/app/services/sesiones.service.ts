import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Auth } from '@angular/fire/auth';
import {
    AbrirSesionDto,
    AdquirirPlantillaDto,
    CambioPendiente,
    AdquirirRazaMutadaDto,
    CAUSAS_NIVEL_PERDIDO,
    CausaNivelPerdido,
    ConversionMuertoViviente,
    CosteCobrado,
    CosteDePlantillaCobrado,
    RestablecerNivelDto,
    RespuestaRestablecimiento,
    PerderNivelDto,
    IntercambiarNivelesDto,
    RespuestaIntercambio,
    CambiarSesionDto,
    CompraSesionDto,
    CorreccionFichaDto,
    EventoSesionDto,
    ExperienciaPersonaje,
    HistorialSesiones,
    MAXIMO_CONCEPTO_EVENTO,
    DgRacialDto,
    NivelDeDragonDto,
    RespuestaDgRacial,
    RespuestaNivelDeDragon,
    RespuestaCorreccion,
    RespuestaPerdida,
    PerderPlantillaDto,
    PlantillaPerdida,
    RespuestaPlantilla,
    RespuestaRazaMutada,
    RespuestaSesion,
    RespuestaSubidaNivel,
    ResumenSesion,
    SesionConFicha,
    SesionEvento,
    SesionPersonaje,
    SubidaNivelDto,
    TipoEventoSesion,
    VueltaALaVidaDto,
    RespuestaVuelta,
    CausaMascotaPerdida,
    CosteDeLaMascota,
    MascotaPerdida,
    TIPOS_DE_MASCOTA,
    TipoDeMascota,
    SustitucionQueNoCumplia,
    CambiarDeEspecieDto,
    CambioDeCuerpo,
    CambioDeEspecie,
    ViaDeEspecie,
    ConjuroVueltaALaVida,
    VolverALaVidaDto,
} from 'src/app/interfaces/sesiones';
import { ComoEsta, ComoEstaDelGrupo, ConjurosQuePrepara, ConsultaDeDescanso, DescansoDto, EstadoDelCatalogo } from 'src/app/interfaces/como-esta';
import { PersonajeCompraPiezaDto } from 'src/app/interfaces/personajes-api';
import { environment } from 'src/environments/environment';
import { AppToastService } from './app-toast.service';
import { avisarReglasIgnoradas, leerReglasIgnoradas } from './utils/reglas-ignoradas';
import { idNombreFicha, textosNoVacios, toArray, toBoolean, toInt, toIntOrNull, toNullableText, toNumberOrNull, toText } from './utils/normalizacion';
import { leerComoEsta, leerComoEstan, leerConsultaDeDescanso, leerEstados, leerNoGastados, leerRecupera } from './utils/como-esta';
import { leerConjurosQuePrepara } from './utils/conjuros-que-prepara';
import { pedirALaApi } from './utils/peticion-api';
import { leerNivelDeDragon } from './utils/razas-por-edades';
import { leerAvanceDgDisponible } from './utils/avance-dg';

/*
 * El cliente de las rutas de sesiones (`docs/publica/endpoints/personajes.md`, «Sesiones e historial»; guía
 * `docs/publica/SESIONES_FRONT.md`). Todas con el Bearer de la plataforma. Cada escritura manda la `version` de la última
 * respuesta de esa sesión; si otra persona apuntó entre medias, la API responde `409 sesion_desactualizada` y quien llama
 * vuelve a cargar (`esSesionDesactualizada`). Los errores llegan como `ProfileApiError` (texto de la API, `code`, estado
 * y `field`).
 */

export const CODIGO_SESION_DESACTUALIZADA = 'sesion_desactualizada';

const MASCOTAS: ReadonlySet<string> = new Set<string>(TIPOS_DE_MASCOTA);
const CAUSAS_MASCOTA: ReadonlySet<string> = new Set<CausaMascotaPerdida>(['muerte', 'liberacion', 'abandono']);

/** Una lista de textos de la API (`esperaHastaNivel`: `["paladín"]`), sin los vacíos; sin ella, vacía. */
function textos(valor: unknown): string[] {
    return (Array.isArray(valor) ? valor : []).map((t: unknown) => `${t ?? ''}`.trim()).filter((t) => t.length > 0);
}

/** `mascotas` de `GET …/sesiones/{numero}` (contrato, «La mascota fuera del reciclaje»): el coste de cada una; sin ella, vacía. */
export function leerCostesDeLasMascotas(valor: unknown): CosteDeLaMascota[] {
    return (Array.isArray(valor) ? valor : [])
        .filter((m: any) => MASCOTAS.has(`${m?.mascota ?? ''}`))
        .map((m: any) => ({
            mascota: m.mascota as TipoDeMascota,
            tiene: m?.tiene === true,
            cd: toIntOrNull(m?.cd),
            pxAntes: toInt(m?.pxAntes),
            pxSiFalla: toInt(m?.pxSiFalla),
            pxSiSupera: toInt(m?.pxSiSupera),
            bajaSiFalla: m?.bajaSiFalla === true,
            bajaSiSupera: m?.bajaSiSupera === true,
            poObtener: Number(m?.poObtener) || 0,
            horasObtener: toIntOrNull(m?.horasObtener),
            poAlCorregir: Number(m?.poAlCorregir) || 0,
            esperaReemplazo: `${m?.esperaReemplazo ?? ''}`.trim() || null,
            esperaHastaNivel: textos(m?.esperaHastaNivel),
            penalizacionPerdida: toIntOrNull(m?.penalizacionPerdida),
            tarifaPorClase: (Array.isArray(m?.tarifaPorClase) ? m.tarifaPorClase : []).map((t: any) => ({
                idClase: toInt(t?.idClase), clase: `${t?.clase ?? ''}`.trim(), nivel: toInt(t?.nivel), px: toInt(t?.px),
            })),
        }));
}

/** `sustitucionesQueNoCumplia` de `GET …/sesiones/{numero}` (contrato, «El reciclaje», `nivel_sustitucion`); sin ella, vacía. */
export function leerSustitucionesQueNoCumplia(crudo: unknown): SustitucionQueNoCumplia[] {
    return (Array.isArray(crudo) ? crudo : [])
        .map((x: any) => ({
            idClase: toInt(x?.idClase), nivelClase: toInt(x?.nivelClase), idNivelSustitucion: toInt(x?.idNivelSustitucion),
            faltan: (Array.isArray(x?.faltan) ? x.faltan : []).map((f: unknown) => `${f ?? ''}`.trim()).filter((f: string) => f.length > 0),
        }))
        .filter((x) => x.idClase > 0 && x.nivelClase > 0 && x.idNivelSustitucion > 0);
}

/** `mascotasPerdidas` de `GET …/sesiones/{numero}` (contrato, «La mascota fuera del reciclaje»); sin ella, vacía. */
export function leerMascotasPerdidas(valor: unknown): MascotaPerdida[] {
    return (Array.isArray(valor) ? valor : [])
        .filter((m: any) => MASCOTAS.has(`${m?.mascota ?? ''}`))
        .map((m: any) => ({
            idEvento: toInt(m?.idEvento),
            mascota: m.mascota as TipoDeMascota,
            nombre: `${m?.nombre ?? ''}`.trim(),
            idMonstruo: toInt(m?.idMonstruo),
            idPlantilla: toInt(m?.idPlantilla),
            causa: CAUSAS_MASCOTA.has(`${m?.causa ?? ''}`) ? m.causa as CausaMascotaPerdida : null,
            revivible: m?.revivible === true,
            esperaReemplazo: `${m?.esperaReemplazo ?? ''}`.trim() || null,
            esperaHastaNivel: textos(m?.esperaHastaNivel),
            penalizacion: toIntOrNull(m?.penalizacion),
        }));
}

/** Si el error es el `409 sesion_desactualizada` (otra persona apuntó algo entre medias). */
export function esSesionDesactualizada(error: unknown): boolean {
    return `${(error as { code?: unknown } | null)?.code ?? ''}` === CODIGO_SESION_DESACTUALIZADA;
}

/** `ExperienciaPersonaje` de la API, o `null` si no llega (una API anterior a las sesiones). */
export function leerExperiencia(valor: any): ExperienciaPersonaje | null {
    if (!valor || typeof valor !== 'object')
        return null;
    const abierta = valor.sesionAbierta;
    return {
        px: Math.max(0, toInt(valor.px)),
        nivel: Math.max(0, toInt(valor.nivel)),
        pxNivelActual: Math.max(0, toInt(valor.pxNivelActual)),
        pxSiguienteNivel: Math.max(0, toInt(valor.pxSiguienteNivel)),
        puedeSubir: toBoolean(valor.puedeSubir),
        nivelesPorSubir: Math.max(0, toInt(valor.nivelesPorSubir)),
        sesionAbierta: abierta && typeof abierta === 'object'
            ? { numero: Math.max(0, toInt(abierta.numero)), titulo: toText(abierta.titulo).trim() }
            : null,
        ...(typeof valor.puedeApuntar === 'boolean' ? { puedeApuntar: valor.puedeApuntar } : {}),
    };
}

function leerResumen(valor: any): ResumenSesion {
    return {
        pxInicio: toIntOrNull(valor?.pxInicio),
        pxFin: toIntOrNull(valor?.pxFin),
        poInicio: toNumberOrNull(valor?.poInicio),
        poFin: toNumberOrNull(valor?.poFin),
        nepInicio: toIntOrNull(valor?.nepInicio),
        nepFin: toIntOrNull(valor?.nepFin),
    };
}

/** Uno de un tipo que esta web no conoce se enseña igual, con su `texto` (contrato, «Sesiones e historial»). */
function leerEvento(valor: any): SesionEvento | null {
    const tipo = toText(valor?.tipo).trim();
    if (!tipo)
        return null;
    return {
        id: toInt(valor?.id),
        orden: toInt(valor?.orden),
        tipo: tipo as TipoEventoSesion,
        texto: toText(valor?.texto).trim(),
        actorRol: valor?.actorRol === 'master' || valor?.actorRol === 'sistema' ? valor.actorRol : 'jugador',
        creadoUtc: toText(valor?.creadoUtc).trim() || null,
        pxBrutos: toIntOrNull(valor?.pxBrutos),
        pxPenalizacion: toIntOrNull(valor?.pxPenalizacion),
        px: toIntOrNull(valor?.px),
        po: toNumberOrNull(valor?.po),
        idPersonajeEquipo: toIntOrNull(valor?.idPersonajeEquipo),
        idConjuro: toIntOrNull(valor?.idConjuro),
        idClase: toIntOrNull(valor?.idClase),
        nivelClase: toIntOrNull(valor?.nivelClase),
        deshacible: toBoolean(valor?.deshacible),
    };
}

/** `SesionPersonaje` de la API (sin la instantánea). */
export function leerSesion(valor: any): SesionPersonaje {
    return {
        id: toInt(valor?.id),
        numero: Math.max(0, toInt(valor?.numero)),
        titulo: toText(valor?.titulo).trim(),
        fechaJuego: toText(valor?.fechaJuego).trim() || null,
        estado: valor?.estado === 'abierta' ? 'abierta' : 'cerrada',
        sinHistorial: toBoolean(valor?.sinHistorial),
        abiertaUtc: toText(valor?.abiertaUtc).trim() || null,
        cerradaUtc: toText(valor?.cerradaUtc).trim() || null,
        resumen: leerResumen(valor?.resumen),
        relato: toText(valor?.relato).trim(),
        eventos: toArray(valor?.eventos).map(leerEvento).filter((evento): evento is SesionEvento => evento !== null),
        notas: typeof valor?.notas === 'string' ? valor.notas : null,
        version: toText(valor?.version).trim(),
    };
}

/** `GET /personajes/{id}/sesiones`, de la 0 a la última. */
export function leerHistorial(valor: any): HistorialSesiones {
    return {
        idPersonaje: toInt(valor?.idPersonaje),
        puedeApuntar: toBoolean(valor?.puedeApuntar),
        veNotas: toBoolean(valor?.veNotas),
        rolActor: valor?.rolActor === 'master' || valor?.rolActor === 'jugador' ? valor.rolActor : null,
        decideLaFicha: valor?.decideLaFicha === true,
        experiencia: leerExperiencia(valor?.experiencia),
        nivelesRestablecibles: Math.max(0, toInt(valor?.nivelesRestablecibles)),
        sesiones: toArray(valor?.sesiones).map(leerSesion).sort((a, b) => a.numero - b.numero),
    };
}

/** Los cambios de `GET /personajes/{id}/cambios-pendientes`, también los de un tipo que esta web no conoce. */
export function leerCambiosPendientes(valor: any): CambioPendiente[] {
    return toArray<any>(valor?.cambios)
        .filter((c) => !!c?.que && ['incuba', 'listo'].includes(c?.estado))
        .map((c) => ({
            idCambio: toInt(c.idCambio), que: c.que, estado: c.estado,
            en: c.plantilla || c.raza || c.caracteristica || c.conjuro ? idNombreFicha(c.plantilla ?? c.raza ?? c.caracteristica ?? c.conjuro) : null,
            criatura: toNullableText(c.criatura), valor: toIntOrNull(c.valor),
            cuerpo: c.cuerpo ? { raza: c.cuerpo.raza ? idNombreFicha(c.cuerpo.raza) : null, tirada: toIntOrNull(c.cuerpo.tirada) } : null,
            ...(c.via?.clave ? { via: { clave: toText(c.via.clave), nombre: toText(c.via.nombre) } } : {}), conMagia: c.conMagia === true,
            sePuedeAceptar: c.estado === 'listo' || toArray<any>(c.seEvita).some((s) => toArray(s?.con).includes('volver_a_la_vida')),
            texto: toText(c.texto).trim(), causa: toNullableText(c.causa), seEvita: toArray<any>(c.seEvita).map((s) => toText(s?.texto)).filter(Boolean),
        }));
}

/** `GET /conjuros/vuelta-a-la-vida`. */
export function leerConjurosVueltaALaVida(valor: any): ConjuroVueltaALaVida[] {
    return toArray<any>(valor?.conjuros).map((c) => ({
        ...idNombreFicha(c), pierdeNivel: c?.pierdeNivel === true,
        vuelveCon: c?.vuelveCon ? {
            pg: toIntOrNull(c.vuelveCon.pg), porDadoDeGolpe: c.vuelveCon.porDadoDeGolpe === true, entero: c.vuelveCon.entero === true, estable: c.vuelveCon.estable === true,
        } : null,
        cuerpo: c?.cuerpo ? {
            idTipoDeLaTabla: toIntOrNull(c.cuerpo.idTipoDeLaTabla),
            tabla: toArray<any>(c.cuerpo.tabla).map((t) => ({ desde: toInt(t?.desde), hasta: toInt(t?.hasta), raza: t?.raza ? idNombreFicha(t.raza) : null })),
        } : null,
    }));
}

/** `cambiosDeEspecie` de `GET /conjuros/vuelta-a-la-vida`; una API anterior no los da. */
export function leerViasDeEspecie(valor: any): ViaDeEspecie[] {
    return toArray<any>(valor?.cambiosDeEspecie).filter((v) => !!v?.clave).map((v) => ({
        clave: toText(v.clave), nombre: toText(v.nombre), raza: v.raza ? idNombreFicha(v.raza) : null,
        traeDoteYPuntosDeLaRaza: v.traeDoteYPuntosDeLaRaza === true, conservaPredilectas: v.conservaPredilectas === true, caracteristicasMedias: v.caracteristicasMedias === true,
        cuesta: {
            po: Number(v.cuesta?.po) || 0, poPorNep: Number(v.cuesta?.poPorNep) || 0, nivelDeLanzadorMinimo: toInt(v.cuesta?.nivelDeLanzadorMinimo),
            paga: toText(v.cuesta?.paga), pxMinimos: toInt(v.cuesta?.pxMinimos),
        },
        manual: toText(v.manual).trim(), pagina: toText(v.pagina).trim(),
    }));
}

/** `cambio` de `POST /personajes/{id}/cuerpo`. */
export function leerCambioDeEspecie(valor: any): CambioDeEspecie {
    return {
        raza: idNombreFicha(valor?.raza), era: idNombreFicha(valor?.era), nepAntes: toIntOrNull(valor?.nepAntes), nepDespues: toIntOrNull(valor?.nepDespues),
        coste: leerCosteDePlantilla(valor?.coste), pxAntes: toInt(valor?.pxAntes), pxDespues: toInt(valor?.pxDespues),
        porElegir: { dotes: toInt(valor?.porElegir?.dotes), puntosDeHabilidad: toInt(valor?.porElegir?.puntosDeHabilidad) },
        dotesSinPrerrequisitos: textosNoVacios(valor?.dotesSinPrerrequisitos), avisos: textosNoVacios(valor?.avisos),
    };
}

/** El `concepto` de volver a la vida: lo que lo causó, hasta donde cabe, si no es el propio conjuro, que la API ya dice. */
export function conceptoDeLaVuelta(conjuro: string, causa: string | null): Pick<VolverALaVidaDto, 'concepto'> {
    return causa && causa !== conjuro ? { concepto: causa.slice(0, MAXIMO_CONCEPTO_EVENTO) } : {};
}

/** `vuelta.cuerpo`, o `null` si vuelve en el suyo. */
export function leerCambioDeCuerpo(valor: any): CambioDeCuerpo | null {
    if (!valor || typeof valor !== 'object')
        return null;
    return {
        raza: idNombreFicha(valor.raza), era: idNombreFicha(valor.era), tirada: toIntOrNull(valor.tirada),
        nepAntes: toIntOrNull(valor.nepAntes), nepDespues: toIntOrNull(valor.nepDespues),
        plantillasPerdidas: textosNoVacios(valor.plantillasPerdidas), dotesSinPrerrequisitos: textosNoVacios(valor.dotesSinPrerrequisitos), avisos: textosNoVacios(valor.avisos),
    };
}

/** Lo que costó adquirir una raza mutada, o `null` si la API no lo da. */
export function leerCosteCobrado(valor: any): CosteCobrado | null {
    if (!valor || typeof valor !== 'object')
        return null;
    return {
        px: toInt(valor.px),
        po: Number(valor.po) || 0,
        poCoste: Number(valor.poCoste) || 0,
        poPagadasPorOtro: valor.poPagadasPorOtro === true,
    };
}

/** Las causas de un nivel perdido que da la API (`nivelesPerdidos[].causa`); otra, sin causa. */
const CAUSAS_CONOCIDAS: ReadonlySet<string> = new Set<string>(CAUSAS_NIVEL_PERDIDO);

/**
 * Lo que dice la conversión en muerto viviente (`razaMutada.conversion`), o `null` si la raza no lleva clase de monstruo:
 * el nivel que perdió (`null` sin niveles de clase), la clase de monstruo y los PX de antes y de después.
 */
export function leerConversion(valor: any): ConversionMuertoViviente | null {
    if (!valor || typeof valor !== 'object')
        return null;
    const perdida = valor.perdida && typeof valor.perdida === 'object' ? valor.perdida : null;
    return {
        perdida: perdida ? { clase: idNombreFicha(perdida.clase), nivelClase: toInt(perdida.nivelClase) } : null,
        claseDeMonstruo: idNombreFicha(valor.claseDeMonstruo),
        pxAntes: toInt(valor.pxAntes),
        pxDespues: toInt(valor.pxDespues),
    };
}

/** Lo que costó adquirir una plantilla (el de la raza mutada y los niveles), o `null` si la API no lo da. */
export function leerCosteDePlantilla(valor: any): CosteDePlantillaCobrado | null {
    const coste = leerCosteCobrado(valor);
    return coste ? { ...coste, niveles: toInt(valor.niveles) } : null;
}

/** La respuesta de una escritura: `{ sesion, experiencia }` y, según la ruta, `idEvento` o `deshecho`. */
export function leerRespuestaSesion(valor: any): RespuestaSesion {
    const deshecho = valor?.deshecho;
    return {
        sesion: leerSesion(valor?.sesion),
        experiencia: leerExperiencia(valor?.experiencia),
        idEvento: toIntOrNull(valor?.idEvento),
        reglasIgnoradas: leerReglasIgnoradas(valor?.reglasIgnoradas),
        deshecho: deshecho && typeof deshecho === 'object'
            ? { id: toInt(deshecho.id), tipo: toText(deshecho.tipo) as TipoEventoSesion, texto: toText(deshecho.texto).trim() }
            : null,
        comoEsta: leerComoEsta(valor?.comoEsta),
        noGastados: leerNoGastados(valor?.noGastados),
        recupera: leerRecupera(valor?.recupera),
    };
}

@Injectable({
    providedIn: 'root'
})
export class SesionesService {
    constructor(
        private auth: Auth,
        private http: HttpClient,
        // El aviso de las reglas de la campaña que se salta un PNJ (`avisarReglasIgnoradas`).
        private toasts?: AppToastService,
    ) { }

    async historial(idPersonaje: number): Promise<HistorialSesiones> {
        const respuesta = await this.pedir<any>('GET', this.ruta(idPersonaje), undefined, 'No se ha podido cargar el historial.');
        return leerHistorial(respuesta);
    }

    /** Una sesión con la ficha de esa versión (cruda, de la forma de `GET /personajes/{id}`). */
    async sesion(idPersonaje: number, numero: number): Promise<SesionConFicha> {
        const respuesta = await this.pedir<any>('GET', this.ruta(idPersonaje, numero), undefined, 'No se ha podido cargar la sesión.');
        return {
            sesion: leerSesion(respuesta),
            ficha: respuesta?.ficha ?? null,
            entrada: respuesta?.entrada && typeof respuesta.entrada === 'object' ? respuesta.entrada : null,
            nivelesPerdidos: (Array.isArray(respuesta?.nivelesPerdidos) ? respuesta.nivelesPerdidos : []).map((n: any) => ({
                idClase: toInt(n?.idClase),
                nivelClase: toInt(n?.nivelClase),
                ordenConocido: n?.ordenConocido !== false,
                clasesAnteriores: (Array.isArray(n?.clasesAnteriores) ? n.clasesAnteriores : []).map((c: unknown) => toInt(c)),
                causa: CAUSAS_CONOCIDAS.has(`${n?.causa ?? ''}`) ? n.causa as CausaNivelPerdido : null,
                restablecible: n?.restablecible === true,
            })),
            mascotasPerdidas: leerMascotasPerdidas(respuesta?.mascotasPerdidas),
            mascotas: leerCostesDeLasMascotas(respuesta?.mascotas),
            sustitucionesQueNoCumplia: leerSustitucionesQueNoCumplia(respuesta?.sustitucionesQueNoCumplia),
        };
    }

    /** Sube un nivel (`POST /personajes/{id}/niveles`); los errores de la API llegan con su frase, `code` y `field`. */
    async subirNivel(idPersonaje: number, cuerpo: SubidaNivelDto): Promise<RespuestaSubidaNivel> {
        const id = toInt(idPersonaje);
        if (id <= 0)
            throw new Error('Id de personaje no válido');
        const respuesta = await this.pedir<any>('POST', `${environment.apiUrl}personajes/${id}/niveles`, cuerpo, 'No se ha podido subir de nivel.');
        return {
            ...this.conAviso(leerRespuestaSesion(respuesta)),
            subida: {
                idEvento: toInt(respuesta?.subida?.idEvento),
                numeroSesion: toInt(respuesta?.subida?.numeroSesion),
                nivel: toInt(respuesta?.subida?.nivel),
                nivelesPorSubir: Math.max(0, toInt(respuesta?.subida?.nivelesPorSubir)),
            },
        };
    }

    /** La corrección de la ficha (fase 6): queda en la sesión abierta (la de juego o la 0); el máster, con el aviso de lo que se salta. */
    async corregirFicha(idPersonaje: number, cuerpo: CorreccionFichaDto): Promise<RespuestaCorreccion> {
        const id = toInt(idPersonaje);
        if (id <= 0)
            throw new Error('Id de personaje no válido');
        const respuesta = await this.pedir<any>('PUT', `${environment.apiUrl}personajes/${id}/ficha`, cuerpo, 'No se ha podido corregir la ficha.');
        return {
            ...this.conAviso(leerRespuestaSesion(respuesta)),
            correccion: { idEvento: toInt(respuesta?.correccion?.idEvento), numeroSesion: toInt(respuesta?.correccion?.numeroSesion) },
        };
    }

    /**
     * El nivel de dragón (dragones, tanda 6; contrato: `personajes.md`, «El avance de edad»): su próximo nivel pasa al paso
     * siguiente de su edad en lugar de subir una clase. Queda en la sesión de juego abierta; el PNJ, con el aviso de lo que
     * se salta.
     */
    async subirNivelDeDragon(idPersonaje: number, cuerpo: NivelDeDragonDto): Promise<RespuestaNivelDeDragon> {
        const id = toInt(idPersonaje);
        if (id <= 0)
            throw new Error('Id de personaje no válido');
        const respuesta = await this.pedir<any>('POST', `${environment.apiUrl}personajes/${id}/niveles/dragon`, cuerpo, 'No se ha podido subir el nivel de dragón.');
        return {
            ...this.conAviso(leerRespuestaSesion(respuesta)),
            nivelDragon: {
                idEvento: toInt(respuesta?.nivelDragon?.idEvento),
                numeroSesion: toInt(respuesta?.nivelDragon?.numeroSesion),
                nivel: toInt(respuesta?.nivelDragon?.nivel),
                nivelesPorSubir: toInt(respuesta?.nivelDragon?.nivelesPorSubir),
                nivelDeDragon: leerNivelDeDragon(respuesta?.nivelDragon?.nivelDeDragon),
            },
        };
    }

    /**
     * Añadir DG raciales a un PNJ cuya raza avanza (API 1.36.0; *Manual de monstruos*, págs. 290-294): queda en la sesión de
     * juego abierta, sin PX, con la ficha que calcula la web.
     */
    async anadirDgRaciales(idPersonaje: number, cuerpo: DgRacialDto): Promise<RespuestaDgRacial> {
        const id = toInt(idPersonaje);
        if (id <= 0)
            throw new Error('Id de personaje no válido');
        const respuesta = await this.pedir<any>('POST', `${environment.apiUrl}personajes/${id}/niveles/dg-racial`, cuerpo, 'No se han podido añadir los DG raciales.');
        return {
            ...this.conAviso(leerRespuestaSesion(respuesta)),
            dgRacial: {
                idEvento: toInt(respuesta?.dgRacial?.idEvento),
                numeroSesion: toInt(respuesta?.dgRacial?.numeroSesion),
                dgsAntes: toInt(respuesta?.dgRacial?.dgsAntes),
                dgs: toInt(respuesta?.dgRacial?.dgs),
                nivel: toInt(respuesta?.dgRacial?.nivel),
                avanceDgDisponible: leerAvanceDgDisponible(respuesta?.dgRacial?.avanceDgDisponible),
            },
        };
    }

    /** Adquirir una plantilla (fase 7): queda en la sesión de juego abierta; el máster, con el aviso de lo que se salta. */
    async adquirirPlantilla(idPersonaje: number, cuerpo: AdquirirPlantillaDto): Promise<RespuestaPlantilla> {
        const id = toInt(idPersonaje);
        if (id <= 0)
            throw new Error('Id de personaje no válido');
        const respuesta = await this.pedir<any>('POST', `${environment.apiUrl}personajes/${id}/plantillas`, cuerpo, 'No se ha podido adquirir la plantilla.');
        return {
            ...this.conAviso(leerRespuestaSesion(respuesta)),
            plantilla: {
                idEvento: toInt(respuesta?.plantilla?.idEvento),
                numeroSesion: toInt(respuesta?.plantilla?.numeroSesion),
                id: toInt(respuesta?.plantilla?.plantilla?.id),
                nombre: `${respuesta?.plantilla?.plantilla?.nombre ?? ''}`,
                nepAntes: toIntOrNull(respuesta?.plantilla?.nepAntes),
                nepDespues: toIntOrNull(respuesta?.plantilla?.nepDespues),
                coste: leerCosteDePlantilla(respuesta?.plantilla?.coste),
            },
        };
    }

    /** Lo que le ha pasado jugando y falta aceptar en su ficha: solo para quien decide (`HistorialSesiones.decideLaFicha`). */
    async cambiosPendientes(idPersonaje: number): Promise<CambioPendiente[]> {
        return leerCambiosPendientes(await this.pedir<any>('GET', this.rutaDeCambios(idPersonaje), undefined,
            'No se han podido cargar los cambios pendientes.'));
    }

    async descartarCambioPendiente(idPersonaje: number, idCambio: number): Promise<CambioPendiente[]> {
        return leerCambiosPendientes(await this.pedir<any>('POST', this.rutaDeCambios(idPersonaje, idCambio, 'descartar'), {},
            'No se ha podido descartar.'));
    }

    /** Subirle la característica que pide ese cambio: queda en la sesión de juego abierta. */
    async subirCaracteristica(idPersonaje: number, idCambio: number, version: string): Promise<void> {
        this.conAviso(leerRespuestaSesion(await this.pedir<any>('POST', this.rutaDeCambios(idPersonaje, idCambio, 'aceptar'), { version },
            'No se ha podido subir la característica.')));
    }

    /** Darle el objeto sin magia que ha pedido con un deseo: queda en la sesión de juego abierta (API 1.119.0). */
    async recibirObjeto(idPersonaje: number, idCambio: number, cuerpo: { version: string; pieza: Omit<PersonajeCompraPiezaDto, 'equipado'>; }): Promise<void> {
        this.conAviso(leerRespuestaSesion(await this.pedir<any>('POST', this.rutaDeCambios(idPersonaje, idCambio, 'aceptar'), cuerpo,
            'No se ha podido dar el objeto.')));
    }

    /** Los conjuros que devuelven la vida y, en los que lo hacen en otro cuerpo, su tabla (API 1.123.0). */
    async conjurosQueDevuelvenLaVida(): Promise<ConjuroVueltaALaVida[]> {
        return leerConjurosVueltaALaVida(await this.pedir<any>('GET', `${environment.apiUrl}conjuros/vuelta-a-la-vida`, undefined,
            'No se han podido cargar los conjuros que devuelven la vida.'));
    }

    /**
     * Volver a la vida, o lo que le cuesta haber vuelto jugando: el nivel y, con *Reencarnar* o *Último aliento*, el cuerpo. La
     * ficha la hace la API (`POST /personajes/{id}/resurreccion`). Da lo que cambió con el cuerpo (`null` si es el mismo) y la frase del evento.
     */
    async volverALaVida(idPersonaje: number, cuerpo: VolverALaVidaDto): Promise<{ cuerpo: CambioDeCuerpo | null; texto: string; }> {
        const respuesta = await this.pedir<any>('POST', `${environment.apiUrl}personajes/${toInt(idPersonaje)}/resurreccion`, cuerpo,
            'No se ha podido devolver a la vida.');
        const { sesion } = this.conAviso(leerRespuestaSesion(respuesta));
        const idEvento = toInt(respuesta?.vuelta?.idEvento);
        return { cuerpo: leerCambioDeCuerpo(respuesta?.vuelta?.cuerpo), texto: sesion.eventos.find((evento) => evento.id === idEvento)?.texto ?? '' };
    }

    /** Las formas de cambiar de especie (API 1.127.0). */
    async viasDeEspecie(): Promise<ViaDeEspecie[]> {
        return leerViasDeEspecie(await this.pedir<any>('GET', `${environment.apiUrl}conjuros/vuelta-a-la-vida`, undefined,
            'No se han podido cargar las formas de cambiar de especie.'));
    }

    /** Cambiar de especie: la ficha la hace la API. Si le falta algo, `409 cuerpo_sin_calcular` con lo que hay que decirle. */
    async cambiarDeEspecie(idPersonaje: number, cuerpo: CambiarDeEspecieDto): Promise<CambioDeEspecie> {
        const respuesta = await this.pedir<any>('POST', `${environment.apiUrl}personajes/${toInt(idPersonaje)}/cuerpo`, cuerpo, 'No se ha podido cambiar de especie.');
        this.conAviso(leerRespuestaSesion(respuesta));
        return leerCambioDeEspecie(respuesta?.cambio);
    }

    /** Recuperar el cuerpo de su raza: ni el nivel ni las plantillas vuelven. */
    async recuperarSuCuerpo(idPersonaje: number, cuerpo: { version: string; concepto?: string; }): Promise<void> {
        this.conAviso(leerRespuestaSesion(await this.pedir<any>('POST', `${environment.apiUrl}personajes/${toInt(idPersonaje)}/cuerpo-de-origen`, cuerpo,
            'No se ha podido recuperar su cuerpo.')));
    }

    /** Quitarle una plantilla: queda en la sesión de juego abierta, con la ficha que hace la API o, si no sabe cómo era sin ella (`409`), con la que se le manda. */
    async perderPlantilla(idPersonaje: number, cuerpo: PerderPlantillaDto): Promise<PlantillaPerdida> {
        const respuesta = await this.pedir<any>('POST', `${environment.apiUrl}personajes/${toInt(idPersonaje)}/plantillas/perdida`, cuerpo, 'No se ha podido quitar la plantilla.');
        this.conAviso(leerRespuestaSesion(respuesta));
        const p = respuesta?.plantillaPerdida;
        return {
            plantilla: idNombreFicha(p?.plantilla), nepAntes: toIntOrNull(p?.nepAntes), nepDespues: toIntOrNull(p?.nepDespues),
            conserva: textosNoVacios(toArray<any>(p?.conserva).map((rasgo) => rasgo?.nombre)), porRevisar: textosNoVacios(p?.porRevisar),
        };
    }

    /**
     * Adquirir una raza mutada (fase 7): queda en la sesión de juego abierta, con lo que costó; el máster, con el aviso de lo
     * que se salta. Con una raza que lleva una clase de monstruo, la conversión en muerto viviente (`conversion`).
     */
    async adquirirRazaMutada(idPersonaje: number, cuerpo: AdquirirRazaMutadaDto): Promise<RespuestaRazaMutada> {
        const id = toInt(idPersonaje);
        if (id <= 0)
            throw new Error('Id de personaje no válido');
        const respuesta = await this.pedir<any>('POST', `${environment.apiUrl}personajes/${id}/raza-mutada`, cuerpo, 'No se ha podido adquirir la raza mutada.');
        const r = respuesta?.razaMutada;
        return {
            ...this.conAviso(leerRespuestaSesion(respuesta)),
            razaMutada: {
                idEvento: toInt(r?.idEvento), numeroSesion: toInt(r?.numeroSesion), raza: idNombreFicha(r?.raza), razaBase: idNombreFicha(r?.razaBase),
                nepAntes: toIntOrNull(r?.nepAntes), nepDespues: toIntOrNull(r?.nepDespues), coste: leerCosteCobrado(r?.coste),
                conversion: leerConversion(r?.conversion), dotesSinPrerrequisitos: textosNoVacios(r?.dotesSinPrerrequisitos),
            },
        };
    }

    /** Perder un nivel (fase 7, segunda tanda): queda en la sesión de juego abierta, con los PX que le quedan. */
    async perderNivel(idPersonaje: number, cuerpo: PerderNivelDto): Promise<RespuestaPerdida> {
        const id = toInt(idPersonaje);
        if (id <= 0)
            throw new Error('Id de personaje no válido');
        const respuesta = await this.pedir<any>('POST', `${environment.apiUrl}personajes/${id}/niveles/perdida`, cuerpo, 'No se ha podido apuntar la pérdida del nivel.');
        const p = respuesta?.perdida ?? {};
        return {
            ...this.conAviso(leerRespuestaSesion(respuesta)),
            perdida: {
                idEvento: toInt(p.idEvento),
                numeroSesion: toInt(p.numeroSesion),
                clase: p.clase ? idNombreFicha(p.clase) : null,
                nivelClase: toIntOrNull(p.nivelClase),
                nepAntes: toIntOrNull(p.nepAntes),
                nepDespues: toIntOrNull(p.nepDespues),
                pxAntes: toInt(p.pxAntes),
                pxDespues: toInt(p.pxDespues),
                constitucion: p.constitucion ? { antes: toInt(p.constitucion.antes), despues: toInt(p.constitucion.despues) } : null,
            },
        };
    }

    /** Intercambiar niveles de una ex clase por niveles de otra (tanda 8f): queda en la sesión de juego abierta. */
    async intercambiarNiveles(idPersonaje: number, cuerpo: IntercambiarNivelesDto): Promise<RespuestaIntercambio> {
        const id = toInt(idPersonaje);
        if (id <= 0)
            throw new Error('Id de personaje no válido');
        const respuesta = await this.pedir<any>('POST', `${environment.apiUrl}personajes/${id}/niveles/intercambio`, cuerpo, 'No se han podido intercambiar los niveles.');
        const r = respuesta?.intercambio ?? {};
        return {
            ...this.conAviso(leerRespuestaSesion(respuesta)),
            intercambio: {
                idEvento: toInt(r.idEvento),
                numeroSesion: toInt(r.numeroSesion),
                clase: r.clase ? idNombreFicha(r.clase) : null,
                claseEx: r.claseEx ? idNombreFicha(r.claseEx) : null,
                niveles: toInt(r.niveles),
                nivelDespues: toInt(r.nivelDespues),
                nivelExDespues: toInt(r.nivelExDespues),
            },
        };
    }

    /**
     * Devolver la vida a un muerto viviente de clase de monstruo (*Libris Mortis*, pág. 35): queda en la sesión de juego
     * abierta, con los PX que le quedan, la raza de antes y lo que ha perdido.
     */
    async devolverLaVida(idPersonaje: number, cuerpo: VueltaALaVidaDto): Promise<RespuestaVuelta> {
        const id = toInt(idPersonaje);
        if (id <= 0)
            throw new Error('Id de personaje no válido');
        const respuesta = await this.pedir<any>('POST', `${environment.apiUrl}personajes/${id}/vuelta-a-la-vida`, cuerpo,
            'No se ha podido devolver la vida al personaje.');
        const v = respuesta?.vuelta ?? {};
        const perdida = v.perdida && typeof v.perdida === 'object' ? v.perdida : null;
        const nivelNuevo = v.nivelNuevo && typeof v.nivelNuevo === 'object' ? v.nivelNuevo : null;
        const renumerado = v.renumerado && typeof v.renumerado === 'object' ? v.renumerado : null;
        const primerDg = renumerado?.primerDg && typeof renumerado.primerDg === 'object' ? renumerado.primerDg : null;
        return {
            ...this.conAviso(leerRespuestaSesion(respuesta)),
            vuelta: {
                idEvento: toInt(v.idEvento),
                numeroSesion: toInt(v.numeroSesion),
                pierdeNivel: v.pierdeNivel === true,
                razaAntes: idNombreFicha(v.razaAntes),
                raza: idNombreFicha(v.raza),
                claseDeMonstruo: idNombreFicha(v.claseDeMonstruo),
                nivelesQuitados: Math.max(0, toInt(v.nivelesQuitados)),
                perdida: perdida ? { clase: idNombreFicha(perdida.clase), nivelClase: toInt(perdida.nivelClase) } : null,
                constitucion: v.constitucion ? { antes: toInt(v.constitucion.antes), despues: toInt(v.constitucion.despues) } : null,
                nivelNuevo: nivelNuevo ? { clase: idNombreFicha(nivelNuevo.clase) } : null,
                renumerado: renumerado ? {
                    puestos: Math.max(0, toInt(renumerado.puestos)),
                    primerDg: primerDg ? { clase: idNombreFicha(primerDg.clase), nivelClase: toInt(primerDg.nivelClase) } : null,
                } : null,
                nepAntes: toIntOrNull(v.nepAntes),
                nepDespues: toIntOrNull(v.nepDespues),
                pxAntes: toInt(v.pxAntes),
                pxDespues: toInt(v.pxDespues),
            },
        };
    }

    /** Restablecer el último nivel perdido por consunción de energía: vuelve tal como era (lo calcula la API). */
    async restablecerNivel(idPersonaje: number, cuerpo: RestablecerNivelDto): Promise<RespuestaRestablecimiento> {
        const id = toInt(idPersonaje);
        if (id <= 0)
            throw new Error('Id de personaje no válido');
        const respuesta = await this.pedir<any>('POST', `${environment.apiUrl}personajes/${id}/niveles/restablecimiento`, cuerpo,
            'No se ha podido restablecer el nivel.');
        const r = respuesta?.restablecimiento ?? {};
        return {
            ...this.conAviso(leerRespuestaSesion(respuesta)),
            restablecimiento: {
                idEvento: toInt(r.idEvento),
                numeroSesion: toInt(r.numeroSesion),
                clase: r.clase ? idNombreFicha(r.clase) : null,
                nivelClase: r.nivelClase === null || r.nivelClase === undefined ? null : toInt(r.nivelClase),
                pxAntes: toInt(r.pxAntes),
                pxDespues: toInt(r.pxDespues),
                quedan: Math.max(0, toInt(r.quedan)),
            },
        };
    }

    async abrir(idPersonaje: number, cuerpo: AbrirSesionDto = {}): Promise<RespuestaSesion> {
        return leerRespuestaSesion(await this.pedir('POST', this.ruta(idPersonaje), cuerpo, 'No se ha podido abrir la sesión.'));
    }

    async cambiar(idPersonaje: number, sesion: Pick<SesionPersonaje, 'numero' | 'version'>, cambios: CambiarSesionDto): Promise<RespuestaSesion> {
        return leerRespuestaSesion(await this.pedir('PATCH', this.ruta(idPersonaje, sesion.numero),
            { ...cambios, version: sesion.version }, 'No se ha podido guardar la sesión.'));
    }

    async apuntar(idPersonaje: number, sesion: Pick<SesionPersonaje, 'numero' | 'version'>, evento: EventoSesionDto): Promise<RespuestaSesion> {
        return this.conAviso(leerRespuestaSesion(await this.pedir('POST', `${this.ruta(idPersonaje, sesion.numero)}/eventos`,
            { ...evento, version: sesion.version }, 'No se ha podido apuntar.')));
    }

    async comprar(idPersonaje: number, sesion: Pick<SesionPersonaje, 'numero' | 'version'>, compra: CompraSesionDto): Promise<RespuestaSesion> {
        return this.conAviso(leerRespuestaSesion(await this.pedir('POST', `${this.ruta(idPersonaje, sesion.numero)}/compras`,
            { ...compra, version: sesion.version }, 'No se ha podido guardar la compra.')));
    }

    async deshacer(idPersonaje: number, sesion: Pick<SesionPersonaje, 'numero' | 'version'>): Promise<RespuestaSesion> {
        return leerRespuestaSesion(await this.pedir('POST', `${this.ruta(idPersonaje, sesion.numero)}/deshacer`,
            { version: sesion.version }, 'No se ha podido deshacer.'));
    }

    async cerrar(idPersonaje: number, sesion: Pick<SesionPersonaje, 'numero' | 'version'>): Promise<RespuestaSesion> {
        return leerRespuestaSesion(await this.pedir('POST', `${this.ruta(idPersonaje, sesion.numero)}/cerrar`,
            { version: sesion.version }, 'No se ha podido cerrar la sesión.'));
    }

    async reabrir(idPersonaje: number, sesion: Pick<SesionPersonaje, 'numero' | 'version'>): Promise<RespuestaSesion> {
        return leerRespuestaSesion(await this.pedir('POST', `${this.ruta(idPersonaje, sesion.numero)}/reabrir`,
            { version: sesion.version }, 'No se ha podido reabrir la sesión.'));
    }

    // Cómo está entre escenas

    /** Cómo está ahora, de su ficha; `null`, a quien no apunta en ella. */
    async comoEsta(idPersonaje: number): Promise<ComoEsta | null> {
        const ficha = await this.pedir<any>('GET', `${environment.apiUrl}personajes/${toInt(idPersonaje)}`, undefined, 'No se ha podido leer cómo está.');
        return leerComoEsta(ficha?.comoEsta);
    }

    /** Cómo está cada uno de la campaña: el máster, todos; un jugador, los suyos. */
    async comoEstan(idCampana: number): Promise<ComoEstaDelGrupo[]> {
        return leerComoEstan(await this.pedir<any>('GET', `${environment.apiUrl}campanas/${toInt(idCampana)}/fichas/como-estan`, undefined, 'No se ha podido leer cómo está el grupo.'));
    }

    /** Los conjuros que puede preparar de cada clase suya, por nivel (API 1.135.0). */
    async conjurosQuePrepara(idPersonaje: number): Promise<ConjurosQuePrepara[]> {
        return leerConjurosQuePrepara(await this.pedir<any>('GET', `${environment.apiUrl}personajes/${toInt(idPersonaje)}/conjuros-que-prepara`, undefined, 'No se han podido cargar los conjuros.'));
    }

    /** El catálogo de estados. */
    async estados(): Promise<EstadoDelCatalogo[]> {
        return leerEstados(await this.pedir<any>('GET', `${environment.apiUrl}estados`, undefined, 'No se han podido cargar los estados.'));
    }

    /** Qué recuperaría con ese descanso, sin apuntarlo (API 1.134.0). */
    async consultarDescanso(idPersonaje: number, descanso: DescansoDto): Promise<ConsultaDeDescanso> {
        const consulta = leerConsultaDeDescanso(await this.pedir<any>('POST', `${environment.apiUrl}personajes/${toInt(idPersonaje)}/descanso/consulta`, descanso,
            'No se ha podido calcular qué recupera.'));
        if (!consulta)
            throw new Error('No se ha podido calcular qué recupera.');
        return consulta;
    }

    /** Las escrituras que comprueban la política de la campaña: si un PNJ se ha saltado alguna regla, el aviso. */
    private conAviso(respuesta: RespuestaSesion): RespuestaSesion {
        avisarReglasIgnoradas(this.toasts, respuesta.reglasIgnoradas ?? []);
        return respuesta;
    }

    private ruta(idPersonaje: number, numero?: number): string {
        const id = toInt(idPersonaje);
        if (id <= 0)
            throw new Error('Id de personaje no válido');
        const base = `${environment.apiUrl}personajes/${id}/sesiones`;
        return numero === undefined ? base : `${base}/${Math.max(0, toInt(numero))}`;
    }

    private rutaDeCambios(idPersonaje: number, idCambio?: number, que?: 'aceptar' | 'descartar'): string {
        const base = `${environment.apiUrl}personajes/${toInt(idPersonaje)}/cambios-pendientes`;
        return idCambio === undefined ? base : `${base}/${toInt(idCambio)}/${que}`;
    }

    private pedir<T>(metodo: 'GET' | 'POST' | 'PATCH' | 'PUT', url: string, cuerpo: unknown, porDefecto: string): Promise<T> {
        return pedirALaApi<T>(this.http, this.auth, metodo, url, porDefecto, { cuerpo });
    }
}
