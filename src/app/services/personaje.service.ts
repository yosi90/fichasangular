import { CambioDePieza } from 'src/app/interfaces/movimiento-ficha';
import { normalizarMovimiento } from 'src/app/services/utils/movimiento-ficha';
import { normalizarEquipoPuesto, normalizarInherentes } from 'src/app/services/utils/equipo-puesto';
import { leerComoEsta } from './utils/como-esta';
import { leerCuerpo, razaDelCuerpo } from './utils/cuerpo';
import { normalizarResistenciasEnergiaTotales } from './utils/resistencias-energia';
import { normalizarVulnerabilidadesEnergiaTotales } from './utils/vulnerabilidades-energia';
import { Injectable } from '@angular/core';
import { leerMonturaDeLaFicha, leerPenalizacionesPorMascota } from './utils/montura-ficha';
import { Auth } from '@angular/fire/auth';
import { Observable, firstValueFrom, of } from 'rxjs';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import {
    AvanceDgPersonaje,
    CategoriaEdadPersonaje,
    LanzamientoRacialPersonaje,
    ListasAElegirPersonaje,
    Personaje,
    PersonajeCompetenciaArmaduraDirecta,
    PersonajeCompetenciaDirecta,
    PersonajeExClase,
    PersonajeTotales,
    PgAdicionalesPersonaje,
    GradoSumadoPersonaje,
    BonificadorDotePersonaje,
    BonificadoresDotesPersonaje
} from '../interfaces/personaje';
import { environment } from 'src/environments/environment';
import { leerArmasNaturalesPersonaje } from './utils/armas-naturales';
import { leerBonificadoresCondicionales } from './utils/habilidades-raciales';
import { toDoteContextualArray, toDoteLegacyArray } from './utils/dote-mapper';
import { esDoteDerivada } from './utils/dotes-derivadas';
import { marcaDeArmaNatural, marcaDeEspacioDeConjuro } from './utils/dote-extras-de-criatura';
import {
    CatalogoNombreIdDto,
    PersonajeClaseDto,
    PersonajeContextoCreacionCampanaDto,
    PersonajeCreateMascotasDto,
    PersonajeContextoIdsDto,
    PersonajeCreateApiResponseDto,
    PersonajeCreateColeccionesDto,
    PersonajeCreateModificadoresDto,
    PersonajeDefensaDto,
    PersonajeEspecialDto,
    HabilidadElegidaDto,
    HabilidadesElegidasDto,
    PersonajeHabilidadDto,
    PersonajeNombreIdDto,
    PersonajeParteDto,
    PersonajeProgresionLanzadorDto,
    PersonajeCreateRequestDto,
    PersonajeCreateResponseDto,
    PersonajeCompraRequestDto,
    PersonajeCompraResponseDto,
    PersonajeTotalDto
} from '../interfaces/personajes-api';
import {
    normalizeCompaneroMonstruoDetalleArray,
    normalizeFamiliarMonstruoDetalleArray
} from './utils/monstruo-mapper';
import { normalizarProgresionLanzadorPersonaje } from './utils/nivel-lanzador-personaje';
import { normalizeRaciales } from './utils/racial-mapper';
import { sortilegasPropias } from './utils/racial-sortilegas';
import { idManiobrabilidadDelPersonaje } from './utils/racial-progresion';
import { normalizarListasLanzamiento } from './utils/lanzamiento-mapper';
import { normalizarConjurosAdicionales } from './utils/conjuros-adicionales';
import { normalizarPersonajeIncarnum, normalizarProgresionMoldeador } from './utils/incarnum-mapper';
import { normalizeSubtipoRefArray } from './utils/subtipo-mapper';
import { cabeceraApiConFirebase } from './platform-session.service';
import { extraComparable, idNombre, idNombreFicha, normalizarTexto, textosNoVacios, toArray, toBoolean, toInt, toIntOrNull, toNullableText, toNumber, toNumberOrNull, toPositiveInt, toText } from 'src/app/services/utils/normalizacion';
import { leerMetodoCaracteristicas } from 'src/app/services/utils/metodos-caracteristicas';
import { esPnj, leerTipoYNivelPersonaje } from './utils/tipo-personaje';
import { leerNivelDeDragon } from './utils/razas-por-edades';
import { leerEpico } from './utils/niveles-epicos';
import { leerAvanceDgDisponible } from './utils/avance-dg';
import { esSinDeidad } from 'src/app/services/utils/deidad-seleccion';
import { experienciaParaNivel } from './utils/experiencia-nivel';
import { getAlineamientoBasicoIdPorNombre } from './utils/alineamiento-contrato';
import { modificadoresDePartes, normalizarTotal, totalVacio } from './utils/personaje-totales';
import { normalizeConjuroApi } from 'src/app/services/utils/conjuro-mapper';
import { leerConjurosEpicosDeLaFicha } from 'src/app/services/utils/conjuro-epico';
import { normalizarResistenciaConjurosTotal } from 'src/app/services/utils/resistencia-conjuros';
import { normalizarReservaPsionica } from './utils/reserva-psionica';
import { leerSinIdentificarDeFicha } from './utils/botin-mapper';
import { normalizarDefensa, normalizarDinero, normalizarModificadoresEquipo, normalizarPiezasEquipo } from './utils/personaje-equipo-mapper';
import { resumenClases } from './utils/resumen-clases';
import { especialesConSusClases } from './utils/correccion-ficha';
import { leerComodin } from './utils/comodin';
import { normalizarEleccionesDeRasgos, normalizarLineaDeLaFicha } from './utils/linea-de-sangre-mapper';
import { clasePredilectaDeRaza, conLaPenalizacionDeLaLinea, noPenalizaMulticlase, penalizacionExperiencia } from './utils/penalizacion-experiencia';
import { idExtraHabilidadParaGuardar } from './utils/habilidad-extra-visible';
import { errorDePerfil, mensajeDeError } from './utils/error-api';
import { normalizarTamanoFicha } from './utils/tamano-efectivo';
import { normalizarHomebrewGuardado } from './utils/personaje-oficialidad';
import { caracteristicasPerdidasDe, normalizarCaracteristicasPerdidas } from './utils/caracteristicas';
import { RequisitosDelPersonajeConsulta } from 'src/app/interfaces/razas-api';
import { leerExperiencia } from './sesiones.service';
import { leerPoliticaCompra } from 'src/app/services/utils/politica-campana';
import { CambioClasesAsociadas, leerCambioClasesAsociadas, leerClasesAsociadas } from 'src/app/services/utils/clases-asociadas';
import { AppToastService } from './app-toast.service';
import { ReglaIgnorada, avisarReglasIgnoradas, leerReglasIgnoradas } from 'src/app/services/utils/reglas-ignoradas';
import { enemigosDeLaFicha } from 'src/app/services/utils/enemigos-predilectos';

interface PersonajeVisibilityUpdateResponse {
    message: string;
    idPersonaje: number;
    visible_otros_usuarios: boolean;
}

interface PersonajeArchiveUpdateResponse {
    message: string;
    idPersonaje: number;
    archivado: boolean;
}

@Injectable({
    providedIn: 'root'
})
export class PersonajeService {
    constructor(
        private auth: Auth,
        private http: HttpClient,
        // El aviso de las reglas de la campaña que se ha saltado el alta o la compra (`avisarReglasIgnoradas`).
        private toasts?: AppToastService,
    ) {
        borrarMarcaDeArchivadoAntigua();
    }

    async getDetallesPersonaje(id: number): Promise<Observable<Personaje>> {
        const personajeId = toInt(id);
        if (personajeId <= 0)
            throw new Error('Id de personaje no válido');

        try {
            if (!this.auth.currentUser) {
                const response = await firstValueFrom(
                    this.http.get<any>(`${environment.apiUrl}personajes/publicos/${personajeId}`)
                );
                const personajePublico = this.mapApiDetalleToPersonaje(response);
                return of(personajePublico);
            }

            const headers = new HttpHeaders(await cabeceraApiConFirebase(this.auth));
            const response = await firstValueFrom(
                this.http.get<any>(`${environment.apiUrl}personajes/${personajeId}`, { headers })
            );
            return of(this.mapApiDetalleToPersonaje(response));
        } catch (error: any) {
            throw new Error(mensajeDeError(error, 'No se pudo cargar el detalle del personaje.'));
        }
    }

    public async actualizarVisibilidadPersonaje(
        idPersonaje: number,
        visible: boolean,
    ): Promise<PersonajeVisibilityUpdateResponse> {
        const id = toInt(idPersonaje);
        if (id <= 0)
            throw new Error('Id de personaje no válido');

        const payload = {
            visible_otros_usuarios: !!visible,
        };

        let response: PersonajeVisibilityUpdateResponse;
        try {
            response = await firstValueFrom(
                this.http.patch<PersonajeVisibilityUpdateResponse>(
                    `${environment.apiUrl}personajes/${id}/visible`,
                    payload,
                    { headers: new HttpHeaders(await cabeceraApiConFirebase(this.auth)) }
                )
            );
        } catch (error) {
            throw errorDePerfil(error, 'No se ha podido cambiar la visibilidad del personaje.');
        }

        return {
            ...response,
            idPersonaje: toInt(response?.idPersonaje),
            visible_otros_usuarios: !!visible,
        };
    }

    /**
     * Los cambios libres (`PATCH /personajes/{id}`, roadmap de sesiones, fase 6): el nombre, la personalidad, la historia,
     * la región y el género. Sin versión ni sesión; los hacen el dueño y el máster de su campaña. Devuelve los cinco
     * como quedan.
     */
    public async cambiarDatosLibres(idPersonaje: number, cambios: PersonajeCamposLibresDto): Promise<PersonajeCamposLibresDto> {
        const id = toInt(idPersonaje);
        if (id <= 0)
            throw new Error('Id de personaje no válido');
        try {
            const respuesta = await firstValueFrom(this.http.patch<{ personaje?: PersonajeCamposLibresDto; }>(
                `${environment.apiUrl}personajes/${id}`, cambios,
                { headers: new HttpHeaders(await cabeceraApiConFirebase(this.auth)) },
            ));
            const p: any = respuesta?.personaje ?? {};
            return {
                nombre: `${p.nombre ?? ''}`,
                descripcionPersonalidad: p.descripcionPersonalidad ?? null,
                descripcionHistoria: p.descripcionHistoria ?? null,
                idRegion: toInt(p.idRegion),
                idGenero: toInt(p.idGenero),
            };
        } catch (error) {
            throw errorDePerfil(error, 'No se han podido guardar los datos del personaje.');
        }
    }

    /**
     * Se pone, se quita o deja fuera de su carga una pieza de su equipo (`PATCH /personajes/{id}/equipo/{idPieza}`): el dueño y
     * el máster de su campaña. La API quita lo que ya no cabe (la otra armadura); la ficha se vuelve a leer.
     */
    public async cambiarPiezaDeEquipo(idPersonaje: number, idPieza: number, cambio: CambioDePieza): Promise<void> {
        try {
            await firstValueFrom(this.http.patch(`${environment.apiUrl}personajes/${toInt(idPersonaje)}/equipo/${toInt(idPieza)}`, cambio,
                { headers: new HttpHeaders(await cabeceraApiConFirebase(this.auth)) }));
        } catch (error) {
            throw errorDePerfil(error, 'No se ha podido cambiar su equipo.');
        }
    }

    /**
     * Las habilidades que elige con una aptitud o una dote (`PUT /personajes/{id}/habilidades-elegidas`), todas las de esa
     * regla: el dueño y el máster de su campaña. La ficha se vuelve a leer.
     */
    public async elegirHabilidades(idPersonaje: number, idRegla: number, habilidades: HabilidadElegidaDto[]): Promise<void> {
        try {
            await firstValueFrom(this.http.put(`${environment.apiUrl}personajes/${toInt(idPersonaje)}/habilidades-elegidas`,
                { idRegla, habilidades: habilidades.map(({ id, idExtra, custom }) => ({ id, idExtra, custom })) },
                { headers: new HttpHeaders(await cabeceraApiConFirebase(this.auth)) }));
        } catch (error) {
            throw errorDePerfil(error, 'No se han podido guardar las habilidades elegidas.');
        }
    }

    /**
     * Las compras del final de la creación (`PUT /personajes/{id}/equipo`): la API calcula el precio de cada pieza,
     * comprueba el dinero inicial y guarda el equipo y lo que le queda. Solo el dueño. Sustituye la compra anterior.
     */
    public async comprarEquipoPersonaje(idPersonaje: number, compra: PersonajeCompraRequestDto): Promise<PersonajeCompraResponseDto> {
        const id = toInt(idPersonaje);
        if (id <= 0)
            throw new Error('Id de personaje no válido');
        let response: PersonajeCompraResponseDto;
        try {
            response = await firstValueFrom(
                this.http.put<PersonajeCompraResponseDto>(
                    `${environment.apiUrl}personajes/${id}/equipo`,
                    compra,
                    { headers: new HttpHeaders(await cabeceraApiConFirebase(this.auth)) }
                )
            );
        } catch (error) {
            throw errorDePerfil(error, 'No se ha podido guardar el equipo.');
        }
        return {
            idPersonaje: toInt(response?.idPersonaje),
            coste: toNumber(response?.coste),
            dineroInicial: toNumber(response?.dineroInicial),
            dinero: toNumber(response?.dinero),
            costes: toArray(response?.costes).map((coste) => toNumber(coste)),
            costesConjuros: toArray(response?.costesConjuros).map((coste) => toNumber(coste)),
            oficial: toBoolean(response?.oficial),
            reglasIgnoradas: this.avisarReglasIgnoradas(response?.reglasIgnoradas),
        };
    }

    /** Lee `reglasIgnoradas` de una escritura y, si se ha saltado alguna regla de la campaña, lo avisa. */
    private avisarReglasIgnoradas(valor: unknown): ReglaIgnorada[] {
        const reglas = leerReglasIgnoradas(valor);
        avisarReglasIgnoradas(this.toasts, reglas);
        return reglas;
    }

    public async actualizarArchivadoPersonaje(
        idPersonaje: number,
        archivado: boolean,
    ): Promise<PersonajeArchiveUpdateResponse> {
        const id = toInt(idPersonaje);
        if (id <= 0)
            throw new Error('Id de personaje no válido');

        const payload = {
            archivado: !!archivado,
        };

        let response: PersonajeArchiveUpdateResponse;
        try {
            response = await firstValueFrom(
                this.http.patch<PersonajeArchiveUpdateResponse>(
                    `${environment.apiUrl}personajes/${id}/archivado`,
                    payload,
                    { headers: new HttpHeaders(await cabeceraApiConFirebase(this.auth)) }
                )
            );
        } catch (error) {
            throw errorDePerfil(error, 'No se ha podido cambiar el archivado del personaje.');
        }

        return {
            ...response,
            idPersonaje: toInt(response?.idPersonaje),
            archivado: !!archivado,
        };
    }

    /**
     * Las clases que cuentan como asociadas para el VD de un PNJ (`PUT /personajes/{id}/clases-asociadas`; fase 5, tanda 4):
     * la lista de sus clases asociadas, o `null` para volver a las de su raza. Devuelve su VD y sus clases ya recalculados.
     */
    public async cambiarClasesAsociadas(idPersonaje: number, asociadas: number[] | null): Promise<CambioClasesAsociadas> {
        const id = toInt(idPersonaje);
        if (id <= 0)
            throw new Error('Id de personaje no válido');
        try {
            const respuesta = await firstValueFrom(
                this.http.put<any>(
                    `${environment.apiUrl}personajes/${id}/clases-asociadas`,
                    { asociadas },
                    { headers: new HttpHeaders(await cabeceraApiConFirebase(this.auth)) }
                )
            );
            return leerCambioClasesAsociadas(respuesta);
        } catch (error) {
            throw errorDePerfil(error, 'No se han podido cambiar las clases asociadas.');
        }
    }

    public construirPayloadCreacionDesdePersonaje(
        personaje: Personaje,
        contextoIds: PersonajeContextoIdsDto,
        contextoCreacionCampana?: PersonajeContextoCreacionCampanaDto | null,
        progresionLanzador?: PersonajeProgresionLanzadorDto | null,
        mascotas?: PersonajeCreateMascotasDto | null
    ): PersonajeCreateRequestDto {
        const nombre = `${personaje?.Nombre ?? ''}`.trim();
        const idRaza = toInt(personaje?.Raza?.Id);
        // El suyo, no el que gana con sus clases o sus dotes (la API lo deriva al leer la ficha).
        const idTipoCriatura = toInt((personaje?.Identidad_propia ?? personaje)?.Tipo_criatura?.Id);
        // Sin las que dan los rasgos de sus aptitudes de clase, que la API también suma.
        const velocidades = personaje?.Velocidades_propias ?? personaje;
        const idCampana = toInt(contextoIds?.idCampana);
        const idTrama = toInt(contextoIds?.idTrama);
        const idSubtrama = toInt(contextoIds?.idSubtrama);
        // La campaña es su id; el nombre solo dice si había una y no se ha llegado a saber cuál es.
        const tieneCampana = idCampana > 0;
        const esSinCampana = !tieneCampana && normalizarTexto(personaje?.Campana, true) === 'sin campana';
        const tieneHistoriaCompletaCampana = tieneCampana && idTrama > 0 && idSubtrama > 0;
        const mapasCatalogo = {
            clases: this.construirMapaNombreId(contextoIds?.catalogos?.clases),
            dominios: this.construirMapaNombreId(contextoIds?.catalogos?.dominios),
            idiomas: this.construirMapaNombreId(contextoIds?.catalogos?.idiomas),
            ventajas: this.construirMapaNombreId(contextoIds?.catalogos?.ventajas),
            escuelas: this.construirMapaNombreId(contextoIds?.catalogos?.escuelas),
            disciplinas: this.construirMapaNombreId(contextoIds?.catalogos?.disciplinas),
            regiones: this.construirMapaNombreId(contextoIds?.catalogos?.regiones),
        };

        if (nombre.length < 1)
            throw new Error('El personaje debe tener nombre antes de finalizar.');
        if (idRaza <= 0)
            throw new Error('La raza del personaje no es válida.');
        if (idTipoCriatura <= 0)
            throw new Error('El tipo de criatura del personaje no es válido.');
        if (!esSinCampana && !tieneCampana)
            throw new Error('No se pudo resolver la campaña del personaje.');
        if ((idTrama > 0 && idSubtrama <= 0) || (idTrama <= 0 && idSubtrama > 0))
            throw new Error('No se pudo resolver una historia de campaña completa: trama y subtrama deben viajar juntas.');

        const idAlineamiento = toInt(contextoIds?.idAlineamiento)
            || this.resolverIdAlineamientoDesdeNombre(personaje?.Alineamiento);
        const idGenero = toInt(contextoIds?.idGenero)
            || this.resolverIdGeneroDesdeNombre(personaje?.Genero);
        const idDeidadFromContexto = toInt(contextoIds?.idDeidad);
        const idDeidad = idDeidadFromContexto > 0 ? idDeidadFromContexto : 0;
        const idManiobrabilidad = toInt(contextoIds?.idManiobrabilidad) || idManiobrabilidadDelPersonaje(personaje);
        const idEspArcana = toInt(contextoIds?.idEspArcana)
            || this.resolverIdPorNombre((personaje?.Escuela_especialista as any)?.Nombre, mapasCatalogo.escuelas);
        const idEspPsionica = toInt(contextoIds?.idEspPsionica)
            || this.resolverIdPorNombre((personaje?.Disciplina_especialista as any)?.Nombre, mapasCatalogo.disciplinas);
        const idDisProhibida = toInt(contextoIds?.idDisProhibida)
            || this.resolverIdPorNombre(personaje?.Disciplina_prohibida, mapasCatalogo.disciplinas);
        const idRegion = this.resolverIdRegionParaPayload(personaje, contextoIds, mapasCatalogo.regiones);

        if (idAlineamiento <= 0)
            throw new Error('No se pudo resolver el id de alineamiento para el payload de creación.');
        if (idGenero <= 0)
            throw new Error('No se pudo resolver el id de género para el payload de creación.');
        if (!esSinDeidad(personaje?.Deidad) && idDeidad <= 0)
            throw new Error('No se pudo resolver el id de deidad para el payload de creación.');

        const caracteristicasPerdidas = caracteristicasPerdidasDe(personaje);
        const cuerpo = razaDelCuerpo(personaje);
        const idTamano = toInt(cuerpo?.Tamano?.Id);
        const idRazaBase = toInt((personaje as any)?.RazaBase?.Id);
        const modificadores = this.construirPayloadModificadores(personaje);
        const colecciones = this.construirPayloadColecciones(personaje, mapasCatalogo);
        const progresionLanzadorNormalizada = this.normalizarProgresionLanzadorParaPayload(progresionLanzador);

        const personajePayload: PersonajeCreateRequestDto['personaje'] = {
            nombre,
            ataqueBase: `${personaje?.Ataque_base ?? '0'}`.trim() || '0',
            idRaza,
            idTipoCriatura,
            idRegion,
            descripcionPersonalidad: `${personaje?.Personalidad ?? ''}`.trim(),
            descripcionHistoria: `${personaje?.Contexto ?? ''}`.trim(),
            armaduraNatural: toInt(personaje?.Armadura_natural),
            caDesvio: toInt(personaje?.Ca_desvio),
            altura: toNumber(personaje?.Altura),
            edad: toInt(personaje?.Edad),
            peso: toNumber(personaje?.Peso),
            ajuste: toInt(cuerpo?.Ajuste_nivel),
            deidad: idDeidad > 0 ? idDeidad : 0,
            idAlineamiento,
            idGenero,
            // Sin ningún DG (un PNJ sin clases ni DG raciales), 0: no tiene PG de DG.
            puntosGolpe: Math.max(0, toInt(personaje?.Vida)),
            pgsLic: toInt(personaje?.Pgs_lic),
            correr: toInt(velocidades?.Correr),
            nadar: toInt(velocidades?.Nadar),
            volar: toInt(velocidades?.Volar),
            idManiobrabilidad: idManiobrabilidad > 0 ? idManiobrabilidad : 0,
            trepar: toInt(velocidades?.Trepar),
            excavar: toInt(velocidades?.Excavar),
            // Con medios: 2,5 pies en una criatura Menuda.
            espacio: toNumber((personaje as any)?.Espacio),
            alcance: toNumber((personaje as any)?.Alcance),
            idEspArcana: idEspArcana > 0 ? idEspArcana : 0,
            idEspPsionica: idEspPsionica > 0 ? idEspPsionica : 0,
            idDisProhibida: idDisProhibida > 0 ? idDisProhibida : 0,
            visible_otros_usuarios: !!personaje?.visible_otros_usuarios,
            // PJ o PNJ, explícito (decisión del propietario del 2026-10-31); sin elegir, el valor por defecto: PJ.
            tipo: esPnj(personaje?.tipo) ? 'pnj' : 'pj',
        };
        const idPasoEdad = toInt(personaje?.IdPasoEdad);
        if (idPasoEdad > 0)
            personajePayload.idPasoEdad = idPasoEdad;
        // Un PNJ avanzado por DG (API 1.33.0).
        const dgsRacialesAvance = toInt(personaje?.DgsRacialesAvance);
        if (dgsRacialesAvance > 0)
            personajePayload.dgsRacialesAvance = dgsRacialesAvance;
        // Cómo se generaron sus características (API 1.35.0), también sin campaña: el +1 al VD de élite.
        if (personaje?.MetodoCaracteristicas)
            personajePayload.metodoCaracteristicas = leerMetodoCaracteristicas(personaje.MetodoCaracteristicas);
        if (idRazaBase > 0)
            personajePayload.idRazaBase = idRazaBase;
        if (tieneCampana)
            personajePayload.campana = { id: idCampana };
        if (tieneHistoriaCompletaCampana) {
            personajePayload.campana = { id: idCampana };
            personajePayload.trama = { id: idTrama };
            personajePayload.subtrama = { id: idSubtrama };
        }

        const payload: PersonajeCreateRequestDto = {
            personaje: personajePayload,
            caracteristicas: this.caracteristicasParaGuardar(personaje, caracteristicasPerdidas),
            tamano: {
                idTamano: idTamano > 0 ? idTamano : 0,
                origen: 'Web',
            },
        };
        if (Object.keys(modificadores).length > 0)
            payload.modificadores = modificadores;
        if (Object.keys(colecciones).length > 0)
            payload.colecciones = colecciones;
        if (progresionLanzadorNormalizada)
            payload.progresionLanzador = progresionLanzadorNormalizada;
        // Los aumentos de clase moldeadora van con el personaje (`ProgresionMoldeador`, que lleva el motor).
        const progresionMoldeador = normalizarProgresionMoldeador(personaje?.ProgresionMoldeador);
        if (progresionMoldeador.selecciones.length > 0)
            payload.progresionMoldeador = progresionMoldeador;
        const conjurosAdicionales = normalizarConjurosAdicionales(personaje?.ConjurosAdicionales);
        if (conjurosAdicionales.selecciones.length > 0)
            payload.conjurosAdicionales = conjurosAdicionales;
        if (mascotas?.familiar)
            payload.familiar = mascotas.familiar;
        if (mascotas?.companero)
            payload.companero = mascotas.companero;
        if (mascotas?.montura)
            payload.montura = mascotas.montura;
        if (tieneCampana) {
            payload.contextoCreacionCampana = {
                tiradaMinimaDeclarada: this.toNonNegativeIntOrNull(contextoCreacionCampana?.tiradaMinimaDeclarada),
                tablasDadosUsadas: this.toNonNegativeIntOrNull(contextoCreacionCampana?.tablasDadosUsadas),
                overrideReglasCampana: contextoCreacionCampana?.overrideReglasCampana === true,
            };
        }
        return payload;
    }

    private normalizarProgresionLanzadorParaPayload(
        progresionLanzador?: PersonajeProgresionLanzadorDto | null
    ): PersonajeProgresionLanzadorDto | null {
        const selecciones = toArray<any>(progresionLanzador?.selecciones)
            .map((seleccion) => ({
                idClaseAplicada: toInt(seleccion?.idClaseAplicada),
                nivelClaseAplicado: toInt(seleccion?.nivelClaseAplicado),
                indiceAumento: toInt(seleccion?.indiceAumento),
                idClaseObjetivo: toInt(seleccion?.idClaseObjetivo),
            }))
            .filter((seleccion) =>
                seleccion.idClaseAplicada > 0
                && seleccion.nivelClaseAplicado > 0
                && seleccion.indiceAumento > 0
                && seleccion.idClaseObjetivo > 0
            );
        if (selecciones.length < 1)
            return null;
        return { selecciones };
    }

    private construirPayloadModificadores(personaje: Personaje): PersonajeCreateModificadoresDto {
        const ca: { valor: number; origen?: string; }[] = [];
        const iniciativa: { valor: number; origen?: string; }[] = [];
        const presa: { valor: number; origen?: string; }[] = [];

        const modCaVarios = toInt(personaje?.Ca_varios);
        if (modCaVarios !== 0)
            ca.push({ valor: modCaVarios, origen: 'Varios' });

        toArray<any>(personaje?.Iniciativa_varios).forEach((entrada) => {
            const valor = toInt(entrada?.Valor ?? entrada?.valor);
            if (valor === 0)
                return;
            iniciativa.push({
                valor,
                origen: `${entrada?.Origen ?? entrada?.origen ?? 'Varios'}`.trim() || 'Varios',
            });
        });

        toArray<any>(personaje?.Presa_varios).forEach((entrada) => {
            const valor = toInt(entrada?.Valor ?? entrada?.valor);
            if (valor === 0)
                return;
            presa.push({
                valor,
                origen: `${entrada?.Origen ?? entrada?.origen ?? 'Varios'}`.trim() || 'Varios',
            });
        });

        const salvaciones = {
            fortaleza: {
                claseos: this.mapearModsSalvacion((personaje as any)?.Salvaciones?.fortaleza?.modsClaseos),
                varios: this.mapearModsSalvacion((personaje as any)?.Salvaciones?.fortaleza?.modsVarios),
            },
            reflejos: {
                claseos: this.mapearModsSalvacion((personaje as any)?.Salvaciones?.reflejos?.modsClaseos),
                varios: this.mapearModsSalvacion((personaje as any)?.Salvaciones?.reflejos?.modsVarios),
            },
            voluntad: {
                claseos: this.mapearModsSalvacion((personaje as any)?.Salvaciones?.voluntad?.modsClaseos),
                varios: this.mapearModsSalvacion((personaje as any)?.Salvaciones?.voluntad?.modsVarios),
            },
        };

        const payload: PersonajeCreateModificadoresDto = {};
        if (ca.length > 0)
            payload.ca = ca;
        if (iniciativa.length > 0)
            payload.iniciativa = iniciativa;
        if (presa.length > 0)
            payload.presa = presa;

        const haySalvaciones =
            salvaciones.fortaleza.claseos.length > 0
            || salvaciones.fortaleza.varios.length > 0
            || salvaciones.reflejos.claseos.length > 0
            || salvaciones.reflejos.varios.length > 0
            || salvaciones.voluntad.claseos.length > 0
            || salvaciones.voluntad.varios.length > 0;
        if (haySalvaciones)
            payload.salvaciones = salvaciones;
        return payload;
    }

    /**
     * Las características del cuerpo del alta (`caracteristicas`): su puntuación y si la ha perdido. Las mismas comprueba
     * antes de guardar lo que pide una raza mutada (`consultaRequisitosMutacion`).
     */
    private caracteristicasParaGuardar(
        personaje: Personaje,
        perdidas: ReturnType<typeof caracteristicasPerdidasDe>
    ): PersonajeCreateRequestDto['caracteristicas'] {
        const bloque = (valor: unknown, perdido: unknown) => ({ valor: toInt(valor), minimo: 0, perdido: !!perdido });
        return {
            fuerza: bloque(personaje?.Fuerza, perdidas.Fuerza),
            destreza: bloque(personaje?.Destreza, perdidas.Destreza),
            constitucion: bloque(personaje?.Constitucion, perdidas.Constitucion),
            inteligencia: bloque(personaje?.Inteligencia, perdidas.Inteligencia),
            sabiduria: bloque(personaje?.Sabiduria, perdidas.Sabiduria),
            carisma: bloque(personaje?.Carisma, perdidas.Carisma),
        };
    }

    /** Las clases del cuerpo del alta (`colecciones.clases`): `{ idClase, nivel }` de cada una con algún nivel. */
    private clasesParaGuardar(personaje: Personaje, mapaClases: Map<string, number>): { idClase: number; nivel: number; }[] {
        return toArray<any>(personaje?.desgloseClases)
            .map((entrada) => {
                const nombre = `${entrada?.Nombre ?? ''}`.trim();
                const idDirecto = toInt(entrada?.Id ?? entrada?.idClase ?? entrada?.id_clase);
                const idClase = idDirecto > 0 ? idDirecto : this.resolverIdPorNombre(nombre, mapaClases);
                const nivel = toInt(entrada?.Nivel ?? entrada?.nivel);
                if (idClase <= 0 || nivel <= 0)
                    return null;
                return { idClase, nivel };
            })
            .filter((entrada): entrada is { idClase: number; nivel: number; } => !!entrada);
    }

    /**
     * Lo que la creación ya sabe del personaje para comprobar, antes de guardar, lo que pide su raza mutada
     * (`POST /razas/{id}/requisitos-del-personaje`): su raza base, su alineamiento básico y lo mismo que manda el alta
     * (`caracteristicasParaGuardar`, `construirPayloadColecciones` y `normalizarProgresionLanzadorParaPayload`): sus
     * características, sus clases, sus plantillas y sus subtipos (su NEP), sus dotes, su progresión de lanzador y sus
     * rasgos raciales (su nivel de lanzador, con lo que le suma krau), su paso de edad (con una base por edades) y los DG
     * de su base avanzada (un PNJ). La regla la aplica la API.
     */
    consultaRequisitosMutacion(
        personaje: Personaje,
        idRazaBase: number | null,
        idAlineamiento: number | null,
        progresionLanzador?: PersonajeProgresionLanzadorDto | null
    ): RequisitosDelPersonajeConsulta {
        const caracteristicas = this.caracteristicasParaGuardar(personaje, caracteristicasPerdidasDe(personaje));
        const vacio = new Map<string, number>();
        const colecciones = this.construirPayloadColecciones(personaje, {
            clases: vacio, dominios: vacio, idiomas: vacio, ventajas: vacio, escuelas: vacio, disciplinas: vacio,
        });
        const progresion = this.normalizarProgresionLanzadorParaPayload(progresionLanzador);
        return {
            idRazaBase: toInt(idRazaBase) > 0 ? toInt(idRazaBase) : null,
            idAlineamiento: idAlineamiento === null ? null : toInt(idAlineamiento),
            caracteristicas: Object.fromEntries(Object.entries(caracteristicas).map(([nombre, bloque]) => [nombre, bloque.valor])),
            clases: colecciones.clases ?? [],
            plantillas: (colecciones.plantillas ?? []).map((p) => p.idPlantilla),
            subtipos: (colecciones.subtipos ?? []).map((s) => s.idSubtipo),
            dotes: [...new Set((colecciones.dotes ?? []).map((d) => d.idDote))],
            progresionLanzador: progresion
                ? { selecciones: progresion.selecciones.map((s) => ({ idClaseObjetivo: s.idClaseObjetivo })) }
                : null,
            idsRaciales: [...new Set((colecciones.raciales ?? []).map((r) => r.idRacial))],
            // La edad de una base por edades (la del alta): sus DG y su ajuste cuentan con los de la mutación.
            idPasoEdad: toInt(personaje?.IdPasoEdad) > 0 ? toInt(personaje?.IdPasoEdad) : null,
            // Un PNJ con la base avanzada por DG (API 1.36.0): los DG de la base son esos.
            dgsRacialesAvance: toInt(idRazaBase) > 0 && toInt(personaje?.DgsRacialesAvance) > 0 ? toInt(personaje.DgsRacialesAvance) : null,
        };
    }

    private construirPayloadColecciones(
        personaje: Personaje,
        mapasCatalogo: {
            clases: Map<string, number>;
            dominios: Map<string, number>;
            idiomas: Map<string, number>;
            ventajas: Map<string, number>;
            escuelas: Map<string, number>;
            disciplinas: Map<string, number>;
        }
    ): PersonajeCreateColeccionesDto {
        const colecciones: PersonajeCreateColeccionesDto = {};

        const clases = this.clasesParaGuardar(personaje, mapasCatalogo.clases);
        if (clases.length > 0)
            colecciones.clases = clases;

        const plantillas = toArray<any>(personaje?.Plantillas)
            .map((entrada) => {
                const idPlantilla = toInt(entrada?.Id ?? entrada?.id ?? entrada?.idPlantilla);
                if (idPlantilla <= 0)
                    return null;
                return { idPlantilla };
            })
            .filter((entrada): entrada is { idPlantilla: number; } => !!entrada);
        if (plantillas.length > 0)
            colecciones.plantillas = plantillas;

        const subtipos = toArray<any>((personaje?.Identidad_propia ?? personaje)?.Subtipos)
            .map((entrada) => {
                const idSubtipo = toInt(entrada?.Id ?? entrada?.id ?? entrada?.idSubtipo);
                if (idSubtipo <= 0)
                    return null;
                return { idSubtipo };
            })
            .filter((entrada): entrada is { idSubtipo: number; } => !!entrada);
        if (subtipos.length > 0)
            colecciones.subtipos = subtipos;

        const competenciasArma = mapCompetenciasPayload(
            personaje?.competencia_arma,
            ['Id', 'id', 'Id_arma', 'id_arma'],
            (idArma) => ({ idArma })
        );
        if (competenciasArma.length > 0)
            colecciones.competencia_arma = competenciasArma;

        const competenciasArmadura = mapCompetenciasPayload(
            personaje?.competencia_armadura,
            ['Id', 'id', 'Id_armadura', 'id_armadura', 'Id_arma', 'id_arma'],
            (idArmadura) => ({ idArmadura })
        );
        if (competenciasArmadura.length > 0)
            colecciones.competencia_armadura = competenciasArmadura;

        const competenciasGrupoArma = mapCompetenciasPayload(
            personaje?.competencia_grupo_arma,
            ['Id', 'id', 'Id_grupo', 'id_grupo', 'IdGrupo', 'idGrupo'],
            (idGrupoArma) => ({ idGrupoArma })
        );
        if (competenciasGrupoArma.length > 0)
            colecciones.competencia_grupo_arma = competenciasGrupoArma;

        const competenciasGrupoArmadura = mapCompetenciasPayload(
            personaje?.competencia_grupo_armadura,
            ['Id', 'id', 'Id_grupo', 'id_grupo', 'IdGrupo', 'idGrupo'],
            (idGrupoArmadura) => ({ idGrupoArmadura })
        );
        if (competenciasGrupoArmadura.length > 0)
            colecciones.competencia_grupo_armadura = competenciasGrupoArmadura;

        const dgsExtra: Array<{ valor: number; origen?: string; teriantropia?: boolean; }> = [];
        const dgsRaza = toInt((personaje as any)?.Raza?.Dgs_adicionales?.Cantidad);
        if (dgsRaza > 0) {
            dgsExtra.push({
                valor: dgsRaza,
                origen: `${(personaje as any)?.Raza?.Nombre ?? 'Raza'}`.trim() || 'Raza',
                teriantropia: false,
            });
        }
        if (dgsExtra.length > 0)
            colecciones.dgsExtra = dgsExtra;

        const escuelasProhibidas = toArray<any>((personaje as any)?.Escuelas_prohibidas)
            .map((entrada) => {
                const idDirecto = toInt(entrada?.Id ?? entrada?.id ?? entrada?.idEscuela ?? entrada?.id_escuela);
                const nombre = typeof entrada === 'string'
                    ? entrada
                    : `${entrada?.Nombre ?? entrada?.nombre ?? ''}`;
                const idEscuela = idDirecto > 0 ? idDirecto : this.resolverIdPorNombre(nombre, mapasCatalogo.escuelas);
                if (idEscuela <= 0)
                    return null;
                return { idEscuela };
            })
            .filter((entrada): entrada is { idEscuela: number; } => !!entrada);
        if (escuelasProhibidas.length > 0)
            colecciones.escuelasProhibidas = escuelasProhibidas;

        // Los dominios de su lanzamiento racial (tanda 8o), solo si los tiene elegidos o por elegir: sin la clave, la API
        // conserva los que tenía.
        if (Array.isArray(personaje?.Dominios_raciales))
            colecciones.dominiosRaciales = [...new Set(personaje.Dominios_raciales.map((d) => toInt(d?.Id)).filter((id) => id > 0))]
                .map((idDominio) => ({ idDominio }));

        const rd = this.mapearResistencias((personaje as any)?.Rds, 'rd');
        const rc = this.mapearResistencias((personaje as any)?.Rcs, 'rc');
        const re = this.mapearResistencias((personaje as any)?.Res, 're');
        if (rd.length > 0)
            colecciones.rd = rd;
        if (rc.length > 0)
            colecciones.rc = rc;
        if (re.length > 0)
            colecciones.re = re;

        const enemigosPredilectos = toArray<any>((personaje as any)?.enemigosPredilectos)
            .map((entrada) => {
                const idEnemigo = toInt(entrada?.id ?? entrada?.Id ?? entrada?.idEnemigo ?? entrada?.id_enemigo);
                if (idEnemigo <= 0)
                    return null;
                return {
                    idEnemigo,
                    cantidad: Math.max(1, toInt(entrada?.cantidad ?? entrada?.Cantidad ?? entrada?.veces)),
                };
            })
            .filter((entrada): entrada is { idEnemigo: number; cantidad: number; } => !!entrada);
        if (enemigosPredilectos.length > 0)
            colecciones.enemigosPredilectos = enemigosPredilectos;

        const habilidadesBase: Array<{
            idHabilidad: number;
            idExtra?: number;
            clasea?: boolean;
            rangos?: number;
            rangosVarios?: number;
            modVarios?: string;
        }> = [];
        const habilidadesCustom: Array<{
            idHabilidad: number;
            idExtra?: number;
            clasea?: boolean;
            rangos?: number;
            rangosVarios?: number;
            modVarios?: string;
        }> = [];

        toArray<any>((personaje as any)?.Habilidades).forEach((entrada) => {
            const idHabilidad = toInt(entrada?.Id ?? entrada?.id ?? entrada?.Id_habilidad ?? entrada?.id_habilidad);
            if (idHabilidad <= 0)
                return;
            const payload = {
                idHabilidad,
                idExtra: idExtraHabilidadParaGuardar(entrada),
                clasea: !!entrada?.Clasea,
                rangos: Math.max(0, toInt(entrada?.Rangos)),
                // Puede ser negativo: un penalizador racial (la API lo admite y la ficha lo suma).
                rangosVarios: toInt(entrada?.Rangos_varios),
                modVarios: `${entrada?.Varios ?? ''}`.trim(),
            };
            if (entrada?.Custom)
                habilidadesCustom.push(payload);
            else
                habilidadesBase.push(payload);
        });
        if (habilidadesBase.length > 0 || habilidadesCustom.length > 0) {
            colecciones.habilidades = {};
            if (habilidadesBase.length > 0)
                colecciones.habilidades.base = habilidadesBase;
            if (habilidadesCustom.length > 0)
                colecciones.habilidades.custom = habilidadesCustom;
        }

        // Las aptitudes especiales de las clases (en la creación, `Claseas`), con su extra; 0 es «Nada». Con la clase de la
        // elección de su extra, si la tiene y es suya (`especialesConSusClases`; tanda 8x; la API rechaza otra, E7 de la
        // revisión del máster de la 8x).
        const especiales: Array<{ idEspecial: number; idExtra: number; idClase?: number; }> = especialesConSusClases(toArray<any>((personaje as any)?.Claseas)
            .map((entrada) => {
                const idEspecial = toInt(entrada?.Id ?? entrada?.id ?? entrada?.idEspecial);
                if (idEspecial <= 0)
                    return null;
                const idClase = toInt(entrada?.Id_clase ?? entrada?.idClase);
                return { idEspecial, idExtra: extraComparable(entrada?.Id_extra ?? entrada?.idExtra), ...(idClase > 0 ? { idClase } : {}) };
            })
            .filter((entrada) => !!entrada), colecciones.clases);
        if (especiales.length > 0)
            colecciones.especiales = especiales;

        const ventajas = toArray<any>(personaje?.Ventajas)
            .map((entrada) => {
                const idDirecto = toInt(entrada?.Id ?? entrada?.id ?? entrada?.idVentaja ?? entrada?.id_ventaja);
                const nombre = typeof entrada === 'string'
                    ? entrada
                    : `${entrada?.Nombre ?? entrada?.nombre ?? ''}`;
                const idVentaja = idDirecto > 0 ? idDirecto : this.resolverIdPorNombre(nombre, mapasCatalogo.ventajas);
                if (idVentaja <= 0)
                    return null;
                return { idVentaja };
            })
            .filter((entrada): entrada is { idVentaja: number; } => !!entrada);
        if (ventajas.length > 0)
            colecciones.ventajas = ventajas;

        const idiomas = toArray<any>(personaje?.Idiomas)
            .map((entrada) => {
                const idDirecto = toInt(entrada?.Id ?? entrada?.id ?? entrada?.idIdioma ?? entrada?.id_idioma);
                const nombre = `${entrada?.Nombre ?? entrada?.nombre ?? ''}`.trim();
                const idIdioma = idDirecto > 0 ? idDirecto : this.resolverIdPorNombre(nombre, mapasCatalogo.idiomas);
                if (idIdioma <= 0)
                    return null;
                const origen = `${entrada?.Origen ?? entrada?.origen ?? ''}`.trim();
                return {
                    idIdioma,
                    origen: origen.length > 0 ? origen : undefined,
                };
            })
            .filter((entrada) => !!entrada) as { idIdioma: number; origen?: string; }[];
        if (idiomas.length > 0)
            colecciones.idiomas = idiomas;

        const dotes = toDoteContextualArray((personaje as any)?.DotesContextuales ?? (personaje as any)?.Dotes ?? [])
            // Las que da una aptitud con el extra de otra dote (tanda 10) no se guardan: la API las deriva al leer la ficha.
            .filter((entrada) => !esDoteDerivada(entrada))
            .map((entrada) => {
                const idDote = toInt(entrada?.Dote?.Id ?? (entrada as any)?.Dote?.id);
                if (idDote <= 0)
                    return null;
                const idExtra = Math.max(0, toInt((entrada as any)?.Contexto?.Id_extra));
                const origen = `${(entrada as any)?.Contexto?.Origen ?? (entrada as any)?.Contexto?.Entidad ?? 'API'}`.trim() || 'API';
                return {
                    idDote,
                    idExtra,
                    origen,
                    // Su extra es un arma natural (F24: Soltura con un arma con su mordisco).
                    ...marcaDeArmaNatural(entrada as any),
                    // El nivel del espacio de conjuro de Capacidad de conjuros mejorada (reglas épicas, tanda 4).
                    ...marcaDeEspacioDeConjuro(entrada as any),
                };
            })
            .filter((entrada) => !!entrada) as { idDote: number; idExtra?: number; origen?: string; extraArmaNatural?: boolean; nivelEspacioConjuro?: number; }[];
        if (dotes.length > 0)
            colecciones.dotes = dotes;

        const dominios = toArray<any>(personaje?.Dominios)
            .map((entrada) => {
                const idDirecto = toInt(entrada?.Id ?? entrada?.id ?? entrada?.idDominio ?? entrada?.id_dominio);
                const nombre = `${entrada?.Nombre ?? entrada?.nombre ?? ''}`.trim();
                const idDominio = idDirecto > 0 ? idDirecto : this.resolverIdPorNombre(nombre, mapasCatalogo.dominios);
                if (idDominio <= 0)
                    return null;
                const origen = `${entrada?.Origen ?? entrada?.origen ?? ''}`.trim();
                return {
                    idDominio,
                    origen: origen.length > 0 ? origen : 'No especifica',
                };
            })
            .filter((entrada) => !!entrada) as { idDominio: number; origen?: string; }[];
        if (dominios.length > 0)
            colecciones.dominios = dominios;

        // Con la clase que lo da (un mismo conjuro, una vez por clase: un mago 1 / hechicero 1 con proyectil mágico en las
        // dos guarda los dos; desde el 2026-11-07), su origen y si se copió al libro (comprado), para que los copiados no
        // cuenten en los que da cada nivel.
        const conjurosConocidos = toArray<any>(personaje?.Conjuros)
            .map((entrada) => {
                const idConjuro = toInt(entrada?.Id ?? entrada?.id ?? entrada?.idConjuro ?? entrada?.id_conjuro);
                if (idConjuro <= 0)
                    return null;
                const origen = `${entrada?.Origen ?? ''}`.trim().slice(0, 150);
                const idClase = this.resolverIdPorNombre(entrada?.Clase_origen ?? entrada?.Origen_clase, mapasCatalogo.clases);
                const copiado = entrada?.Copiado === true;
                // La dote que lo da (Conocimiento de conjuros; reglas épicas, tanda 4b): con su clase y sin copiar.
                const idDote = idClase > 0 && !copiado ? Math.max(0, toInt(entrada?.Id_dote ?? entrada?.idDote)) : 0;
                return {
                    idConjuro,
                    ...(idClase > 0 ? { idClase } : {}),
                    ...(origen.length > 0 ? { origen } : {}),
                    copiado,
                    ...(idDote > 0 ? { idDote } : {}),
                };
            })
            .filter((entrada): entrada is { idConjuro: number; idClase?: number; origen?: string; copiado: boolean; idDote?: number; } => !!entrada);
        if (conjurosConocidos.length > 0)
            colecciones.conjurosConocidos = conjurosConocidos;

        const sortilegas = toArray<any>(sortilegasPropias(personaje?.Sortilegas))
            .map((entrada) => {
                const idConjuro = toInt(entrada?.Conjuro?.Id ?? entrada?.Id ?? entrada?.idConjuro ?? entrada?.id_conjuro);
                if (idConjuro <= 0)
                    return null;
                return {
                    idConjuro,
                    nivelLanz: `${entrada?.Nivel_lanzador ?? entrada?.nivel_lanz ?? '0'}`.trim() || '0',
                    usos: `${entrada?.Usos_diarios ?? entrada?.usos ?? '0'}`.trim() || '0',
                    dgs: Math.max(0, toInt(entrada?.Dgs_necesarios ?? entrada?.dgs)),
                    origen: `${entrada?.Origen ?? entrada?.origen ?? 'API'}`.trim() || 'API',
                };
            })
            .filter((entrada) => !!entrada) as { idConjuro: number; nivelLanz?: string; usos?: string; dgs?: number; origen?: string; }[];
        if (sortilegas.length > 0)
            colecciones.sortilegas = sortilegas;

        // Los que dan sus aptitudes de clase no se guardan: la API los deriva.
        const raciales = toArray<any>(personaje?.Raciales)
            .filter((entrada) => entrada?.De_aptitud !== true)
            .map((entrada) => {
                const idRacial = toInt(entrada?.Id ?? entrada?.id ?? entrada?.idRacial ?? entrada?.id_racial);
                if (idRacial <= 0)
                    return null;
                return {
                    idRacial,
                    origen: `${entrada?.Origen ?? entrada?.origen ?? 'API'}`.trim() || 'API',
                };
            })
            .filter((entrada) => !!entrada) as { idRacial: number; origen?: string; }[];
        if (raciales.length > 0)
            colecciones.raciales = raciales;

        return colecciones;
    }

    private resolverIdRegionParaPayload(
        personaje: Personaje,
        contextoIds: PersonajeContextoIdsDto,
        mapaRegiones: Map<string, number>
    ): number {
        const idDesdeContexto = this.toNonNegativeIntOrNull((contextoIds as any)?.idRegion);
        if (idDesdeContexto !== null)
            return idDesdeContexto;

        const idDesdePersonaje = this.toNonNegativeIntOrNull((personaje as any)?.Id_region ?? (personaje as any)?.id_region);
        if (idDesdePersonaje !== null)
            return idDesdePersonaje;

        const idDesdeRegion = this.toNonNegativeIntOrNull(
            (personaje as any)?.Region?.Id
            ?? (personaje as any)?.Region?.id
            ?? (personaje as any)?.region?.Id
            ?? (personaje as any)?.region?.id
        );
        if (idDesdeRegion !== null)
            return idDesdeRegion;

        const nombreRegion = `${(personaje as any)?.Region?.Nombre
            ?? (personaje as any)?.Region?.nombre
            ?? (personaje as any)?.region?.Nombre
            ?? (personaje as any)?.region?.nombre
            ?? ''}`.trim();
        const idPorNombre = this.resolverIdPorNombre(nombreRegion, mapaRegiones);
        return idPorNombre > 0 ? idPorNombre : 0;
    }

    private mapearResistencias(
        values: any,
        key: 'rd' | 'rc' | 're'
    ): any[] {
        return toArray<any>(values)
            .map((entrada) => {
                const modificador = `${entrada?.Modificador ?? entrada?.modificador ?? entrada?.[key] ?? ''}`.trim();
                if (modificador.length < 1)
                    return null;
                const origen = `${entrada?.Origen ?? entrada?.origen ?? 'API'}`.trim() || 'API';
                if (key === 'rd')
                    return { rd: modificador, origen };
                if (key === 'rc')
                    return { rc: modificador, origen };
                return { re: modificador, origen };
            })
            .filter((entrada) => !!entrada);
    }

    /** Los modificadores de una salvación; los condicionales («Contra veneno») llevan su `condicion` y no se suman. */
    private mapearModsSalvacion(values: any): { valor: number; origen?: string; condicion?: string; }[] {
        return toArray<any>(values)
            .map((entrada) => {
                const valor = toInt(entrada?.valor ?? entrada?.Valor);
                if (valor === 0)
                    return null;
                const condicion = toNullableText(entrada?.condicion);
                return {
                    valor,
                    origen: `${entrada?.origen ?? entrada?.Origen ?? 'Varios'}`.trim() || 'Varios',
                    ...(condicion !== null ? { condicion } : {}),
                };
            })
            .filter((entrada) => !!entrada) as { valor: number; origen?: string; condicion?: string; }[];
    }

    private construirMapaNombreId(items?: CatalogoNombreIdDto[]): Map<string, number> {
        const mapa = new Map<string, number>();
        toArray<CatalogoNombreIdDto>(items).forEach((item) => {
            const id = toInt(item?.id);
            const key = normalizarTexto(item?.nombre, true);
            if (id > 0 && key.length > 0 && !mapa.has(key))
                mapa.set(key, id);
        });
        return mapa;
    }

    private resolverIdPorNombre(nombre: any, mapa: Map<string, number>): number {
        const key = normalizarTexto(nombre, true);
        if (key.length < 1)
            return 0;
        return toInt(mapa.get(key));
    }

    private toNonNegativeIntOrNull(value: any): number | null {
        if (value === null || value === undefined)
            return null;
        const text = `${value}`.trim();
        if (text.length < 1)
            return null;
        const parsed = Math.trunc(Number(text));
        if (!Number.isFinite(parsed) || parsed < 0)
            return null;
        return parsed;
    }

    private resolverIdGeneroDesdeNombre(nombreGenero: any): number {
        const key = normalizarTexto(nombreGenero, true);
        if (key === 'macho')
            return 1;
        if (key === 'hembra')
            return 2;
        if (key === 'hermafrodita')
            return 3;
        if (key === 'sin genero')
            return 4;
        return 0;
    }

    private resolverIdAlineamientoDesdeNombre(nombreAlineamiento: any): number {
        return getAlineamientoBasicoIdPorNombre(normalizarTexto(nombreAlineamiento, true));
    }

    public async crearPersonajeApiDesdeCreacion(payload: PersonajeCreateRequestDto): Promise<PersonajeCreateResponseDto> {
        try {
            const response = await firstValueFrom(
                this.http.post<PersonajeCreateApiResponseDto>(
                    `${environment.apiUrl}personajes/add`,
                    payload,
                    { headers: new HttpHeaders(await cabeceraApiConFirebase(this.auth)) }
                )
            );
            const idPersonaje = toInt(response?.idPersonaje);
            const ownerUserId = `${response?.ownerUserId ?? ''}`.trim();
            if (idPersonaje <= 0)
                throw new Error('La API no devolvió un id de personaje válido.');
            if (ownerUserId.length < 1)
                throw new Error('La API no devolvió un ownerUserId válido.');

            return {
                message: `${response?.message ?? 'Personaje creado'}`,
                idPersonaje,
                ownerUserId,
                // Lo que el máster (`overrideReglasCampana`) o un PNJ se ha saltado de la política, con su aviso.
                reglasIgnoradas: this.avisarReglasIgnoradas(response?.reglasIgnoradas),
                // Su sesión 0 «Creación» (desde el 2026-11-07; `docs/publica/SESIONES_FRONT.md`).
                ...(toInt(response?.idSesion) > 0 ? { idSesion: toInt(response.idSesion) } : {}),
            };
        } catch (error: any) {
            throw errorDePerfil(error, 'No se pudo crear el personaje en la API.');
        }
    }

    public normalizarPersonajeParaPersistenciaFinal(personaje: Personaje, idPersonaje: number): Personaje {
        const id = toInt(idPersonaje);
        const clonado = JSON.parse(JSON.stringify(personaje ?? {})) as Personaje;
        const dotesContextuales = toDoteContextualArray(clonado?.DotesContextuales ?? clonado?.Dotes ?? []);

        const dotesContextualesActualizadas = dotesContextuales.map((entrada) => {
            const contexto = { ...(entrada?.Contexto ?? ({} as any)) } as any;
            if (`${contexto?.Entidad ?? ''}`.trim().toLowerCase() === 'personaje')
                contexto.Id_personaje = id;
            return {
                ...entrada,
                Contexto: contexto,
            };
        });

        const clasesNormalizadas = Array.isArray(clonado?.desgloseClases)
            ? clonado.desgloseClases
                .map((entrada) => ({
                    Nombre: `${entrada?.Nombre ?? ''}`.trim(),
                    Nivel: Math.max(0, toInt(entrada?.Nivel)),
                }))
                .filter((entrada) => entrada.Nombre.length > 0 && entrada.Nivel > 0)
            : [];

        clonado.Id = id;
        clonado.ownerUid = toNullableText(clonado?.ownerUid);
        clonado.visible_otros_usuarios = !!clonado?.visible_otros_usuarios;
        clonado.Archivado = !!clonado?.Archivado;
        clonado.desgloseClases = clasesNormalizadas;
        clonado.Clases = resumenClases(clasesNormalizadas);
        clonado.Subtipos = normalizeSubtipoRefArray(clonado?.Subtipos ?? []);
        clonado.competencia_arma = normalizeCompetenciasPersonaje(clonado?.competencia_arma, {
            idKeys: ['Id', 'id', 'Id_arma', 'id_arma', 'i'],
            nombreKeys: ['Nombre', 'nombre', 'Arma', 'arma'],
        }) as PersonajeCompetenciaDirecta[];
        clonado.competencia_armadura = normalizeCompetenciasPersonaje(clonado?.competencia_armadura, {
            idKeys: ['Id', 'id', 'Id_armadura', 'id_armadura', 'Id_arma', 'id_arma', 'i'],
            nombreKeys: ['Nombre', 'nombre', 'Armadura', 'armadura', 'Arma', 'arma'],
            includeShield: true,
        }) as PersonajeCompetenciaArmaduraDirecta[];
        clonado.competencia_grupo_arma = normalizeCompetenciasPersonaje(clonado?.competencia_grupo_arma, {
            idKeys: ['Id', 'id', 'Id_grupo', 'id_grupo', 'IdGrupo', 'idGrupo', 'i'],
            nombreKeys: ['Nombre', 'nombre', 'Grupo', 'grupo'],
        }) as PersonajeCompetenciaDirecta[];
        clonado.competencia_grupo_armadura = normalizeCompetenciasPersonaje(clonado?.competencia_grupo_armadura, {
            idKeys: ['Id', 'id', 'Id_grupo', 'id_grupo', 'IdGrupo', 'idGrupo', 'i'],
            nombreKeys: ['Nombre', 'nombre', 'Grupo', 'grupo'],
        }) as PersonajeCompetenciaDirecta[];
        clonado.Raciales = normalizeRaciales(clonado?.Raciales ?? []);
        clonado.Familiares = normalizeFamiliarMonstruoDetalleArray(clonado?.Familiares ?? [], 1);
        clonado.Companeros = normalizeCompaneroMonstruoDetalleArray(clonado?.Companeros ?? [], 1);
        clonado.DotesContextuales = dotesContextualesActualizadas;
        clonado.Dotes = toDoteLegacyArray(dotesContextualesActualizadas);
        clonado.Caracteristicas_perdidas = caracteristicasPerdidasDe(clonado);
        clonado.Constitucion_perdida = !!clonado?.Caracteristicas_perdidas?.Constitucion;
        clonado.ProgresionLanzador = normalizarProgresionLanzadorPersonaje(clonado?.ProgresionLanzador);
        clonado.ProgresionMoldeador = normalizarProgresionMoldeador(clonado?.ProgresionMoldeador);
        clonado.ConjurosAdicionales = normalizarConjurosAdicionales(clonado?.ConjurosAdicionales);
        clonado.Niveles_lanzador = Array.isArray(clonado?.Niveles_lanzador) ? clonado.Niveles_lanzador : [];
        const idRegion = this.toNonNegativeIntOrNull(
            (clonado as any)?.Id_region
            ?? (clonado as any)?.id_region
            ?? (clonado as any)?.idRegion
            ?? (clonado as any)?.Region?.Id
            ?? (clonado as any)?.Region?.id
            ?? (clonado as any)?.region?.Id
            ?? (clonado as any)?.region?.id
        ) ?? 0;
        const nombreRegion = `${(clonado as any)?.Region?.Nombre
            ?? (clonado as any)?.Region?.nombre
            ?? (clonado as any)?.region?.Nombre
            ?? (clonado as any)?.region?.nombre
            ?? ''}`.trim();
        (clonado as any).Id_region = idRegion;
        (clonado as any).Region = {
            Id: idRegion,
            Nombre: nombreRegion.length > 0 ? nombreRegion : (idRegion === 0 ? 'Sin región' : ''),
        };
        return clonado;
    }

    /**
     * `PersonajeDetalle` (`GET /personajes/{id}` y `/personajes/publicos/{id}`) a la ficha de la web. Las listas, los
     * totales y los rellenos a `null` siguen el contrato desde el 2026-10-24 (`docs/publica/FICHA_NUEVA_FRONT.md`): los
     * totales se toman tal cual y un `null` se queda en vacío.
     */
    /**
     * Una ficha cruda de la API (la forma de `GET /personajes/{id}`) como la enseña la web: la de una sesión pasada
     * (`GET /personajes/{id}/sesiones/{numero}`, «Ver la ficha en esta sesión») pasa por el mismo mapper que la de ahora.
     */
    fichaDeApi(element: unknown): Personaje {
        return this.mapApiDetalleToPersonaje(element);
    }

    private mapApiDetalleToPersonaje(element: any): Personaje {
        const raza = element?.ra;
        const cuerpo = leerCuerpo(element?.cuerpo);
        const clases = toArray<PersonajeClaseDto>(element?.clases)
            .map((clase) => ({
                Id: toInt(clase?.id),
                Nombre: toText(clase?.nombre).trim(),
                Nivel: toNumber(clase?.nivel),
                // Los DG que da a su nivel (desde el 2026-11-07); sin el dato, uno por nivel.
                Dgs: toNumberOrNull(clase?.dgs) ?? toNumber(clase?.nivel),
                Caracteristica_lanzamiento: toNullableText(clase?.caracteristicaLanzamiento),
                ...(clase?.caracteristicaCd ? { Caracteristica_cd: clase.caracteristicaCd, Modificador_cd: toNumberOrNull(clase.modificadorCd) } : {}),
                // Las cifras de su magia, hechas por la API (desde 2026-10-26).
                Nivel_lanzador: clase?.nivelLanzador ?? null,
                // Lo que le suman sus rasgos (krau, desde el 2026-11-12); solo si le suman algo.
                ...bonificadoresNivelLanzador(clase?.bonificadoresNivelLanzador),
                Conjuros_diarios: Array.isArray(clase?.conjurosDiarios) ? clase.conjurosDiarios : null,
                Puntos_poder: clase?.puntosPoder ?? null,
                // Solo en la clase de su lanzamiento racial.
                ...(toNumberOrNull(clase?.nivelLanzamientoRacial) !== null ? { Nivel_lanzamiento_racial: toNumberOrNull(clase?.nivelLanzamientoRacial) } : {}),
                // Una ex clase (desde el 2026-11-13): la API ya le quita la magia si la pierde.
                ...(leerExClase(clase?.ex) ? { Ex: leerExClase(clase?.ex) } : {}),
                // Sus niveles de sustitución (R8), si tiene alguno.
                ...(toArray<any>(clase?.nivelesSustitucion).length > 0 ? {
                    Niveles_sustitucion: toArray<any>(clase?.nivelesSustitucion).map((n) => ({
                        nivelClase: toInt(n?.nivelClase), id: toInt(n?.id),
                        sustitucion: { id: toInt(n?.sustitucion?.id), nombre: toText(n?.sustitucion?.nombre) },
                    })),
                } : {}),
            }))
            .filter((clase) => clase.Nombre.length > 0);
        const plantillas = toArray<any>(element?.pla);
        // El NEP lo da la API (`nivelEfectivo`, un solo sitio): niveles de clase + DG raciales + ajustes de nivel.
        const nep = toNumber(element?.nivelEfectivo);
        const experienciaSesiones = leerExperiencia(element?.experiencia);

        const dotesContextuales = toDoteContextualArray(element?.dotes);
        const totales: PersonajeTotales = {
            iniciativa: normalizarTotal(element?.iniciativa) ?? totalVacio(),
            presa: normalizarTotal(element?.presa),
            salvaciones: {
                fortaleza: normalizarTotal(element?.salvaciones?.fortaleza) ?? totalVacio(),
                reflejos: normalizarTotal(element?.salvaciones?.reflejos) ?? totalVacio(),
                voluntad: normalizarTotal(element?.salvaciones?.voluntad) ?? totalVacio(),
            },
        };
        const idRegion = Math.max(0, toInt(element?.id_region));
        const idPersonaje = toInt(element?.i);
        const lineaDeSangre = normalizarLineaDeLaFicha(element?.lineaDeSangre);

        return {
            Id: idPersonaje,
            Nombre: toText(element?.n).trim(),
            ownerUid: extractOwnerUid(element),
            ownerDisplayName: extractOwnerDisplayName(element),
            visible_otros_usuarios: toBoolean(element?.visible_otros_usuarios),
            ...leerTipoYNivelPersonaje(element),
            CategoriaEdad: normalizarCategoriaEdadPersonaje(element?.categoriaEdad),
            IdPasoEdad: toNumberOrNull(element?.categoriaEdad?.idPasoEdad),
            AvanceDg: normalizarAvanceDgPersonaje(element?.avanceDg),
            AvanceDgDisponible: leerAvanceDgDisponible(element?.avanceDgDisponible),
            DgsRacialesAvance: toInt(element?.avanceDg?.dgs) > 0 ? toInt(element.avanceDg.dgs) : null,
            MetodoCaracteristicas: element?.metodoCaracteristicas ? leerMetodoCaracteristicas(element.metodoCaracteristicas) : null,
            PgAdicionales: normalizarPgAdicionalesPersonaje(element?.pgAdicionales),
            GradosSumados: normalizarGradosSumados(element?.gradosSumados),
            BonificadoresDotes: normalizarBonificadoresDotes(element?.bonificadoresDotes),
            Reserva_psionica: normalizarReservaPsionica(element?.reservaPsionica),
            ResistenciaConjurosTotal: normalizarResistenciaConjurosTotal(element?.resistenciaConjurosTotal),
            ResistenciasEnergia: normalizarResistenciasEnergiaTotales(element?.resistenciasEnergia),
            VulnerabilidadesEnergia: normalizarVulnerabilidadesEnergiaTotales(element?.vulnerabilidadesEnergia),
            LanzamientoRacial: normalizarLanzamientoRacial(element?.lanzamientoRacial),
            ConjurosEpicos: leerConjurosEpicosDeLaFicha(element?.conjurosEpicos),
            // Los dominios que eligió para su lanzamiento racial (tanda 8o): vuelven en el cuerpo de la subida y la corrección.
            ...dominiosRacialesDeLaFicha(normalizarLanzamientoRacial(element?.lanzamientoRacial)),
            Id_region: idRegion,
            Region: idRegion > 0 ? { Id: idRegion, Nombre: '' } : null,
            Personalidad: toText(element?.dcp),
            Contexto: toText(element?.dh),
            Ataque_base: toText(element?.a, '0'),
            Totales: totales,
            Tamano: element?.tamano?.nombre ?? (cuerpo ?? raza)?.Tamano?.Nombre,
            Tamano_efectivo: normalizarTamanoFicha(element?.tamano),
            Ca: element?.ca,
            Equipo: normalizarPiezasEquipo(element?.equipo),
            ModificadoresEquipo: normalizarModificadoresEquipo(element?.modificadoresEquipo),
            EquipoPuesto: normalizarEquipoPuesto(element?.equipoPuesto),
            Inherentes: normalizarInherentes(element?.bonificadoresInherentes),
            Movimiento: normalizarMovimiento(element?.movimiento),
            Defensa: normalizarDefensa(element?.defensa),
            SinIdentificar: leerSinIdentificarDeFicha(element?.sinIdentificar),
            PesoEquipo: toNumber(element?.pesoEquipo),
            Dinero: normalizarDinero(element?.dinero),
            Armadura_natural: element?.an,
            Ca_desvio: element?.cd,
            Ca_varios: element?.cv,
            Iniciativa_varios: modificadoresDePartes(totales.iniciativa, 'varios').map(({ valor, origen }) => ({ Valor: valor, Origen: origen })),
            Presa: totales.presa?.total ?? 0,
            Presa_varios: modificadoresDePartes(totales.presa, 'varios').map(({ valor, origen }) => ({ Valor: valor, Origen: origen })),
            Raza: raza,
            ...(cuerpo ? { Cuerpo: cuerpo } : {}),
            // La raza base de una raza mutada (`rb`, `{ Id, Nombre }`); `null` en las demás.
            RazaBase: idNombre(element?.rb, { filtro: 'conIdONombre' }),
            Tipo_criatura: element?.tc,
            Fuerza: element?.f,
            ModFuerza: element?.mf,
            Destreza: element?.d,
            ModDestreza: element?.md,
            Constitucion: element?.co,
            ModConstitucion: element?.mco,
            Caracteristicas_perdidas: normalizarCaracteristicasPerdidas(element?.cper),
            Constitucion_perdida: toBoolean(element?.cper?.Constitucion),
            Inteligencia: element?.int,
            ModInteligencia: element?.mint,
            Sabiduria: element?.s,
            ModSabiduria: element?.ms,
            Carisma: element?.car,
            ModCarisma: element?.mcar,
            NEP: nep,
            // Si es épico: sus niveles épicos y sus bonificadores (reglas épicas, tanda 1).
            Epico: leerEpico(element?.epico),
            Nivel_personaje: toNumberOrNull(element?.nivelPersonaje),
            // Los PX vigentes de la API (`experiencia`, desde las sesiones); sin ella, los mínimos de su NEP, como antes.
            Experiencia: experienciaSesiones?.px ?? experienciaParaNivel(nep),
            ExperienciaSesiones: experienciaSesiones,
            // `situacion` y no `muerto`: también muere por sus puntos de golpe, su Constitución o sus niveles negativos.
            Muerto: element?.comoEsta?.situacion === 'muerto',
            ComoEsta: leerComoEsta(element?.comoEsta),
            // La penalización de PX por multiclase, con la misma regla que la creación (MJ cap. 3): no se guarda. No cuentan
            // las de prestigio ni las que no penalizan la multiclase (las clases de monstruo), como en la creación.
            Penalizacion_experiencia: conLaPenalizacionDeLaLinea(penalizacionExperiencia(
                toArray<PersonajeClaseDto>(element?.clases).map((clase) => ({
                    id: toInt(clase?.id), nombre: toText(clase?.nombre).trim(), nivel: toNumber(clase?.nivel),
                    prestigio: noPenalizaMulticlase({ Prestigio: clase?.prestigio, Sin_penalizacion_multiclase: clase?.sinPenalizacionMulticlase }),
                })),
                clasePredilectaDeRaza(raza),
            ), lineaDeSangre?.penalizacionPx),
            Linea_de_sangre: lineaDeSangre,
            Elecciones_de_rasgos_pendientes: normalizarEleccionesDeRasgos(element?.eleccionesDeRasgosPendientes),
            Deidad: toText(element?.de),
            Alineamiento: toText(element?.ali),
            Genero: toText(element?.g),
            Campana: toText(element?.ncam),
            // Su campaña y lo que deja comprar u obtener, para la tienda de sus sesiones (solo en `GET /personajes/{id}`).
            IdCampana: toPositiveInt(element?.idCampana),
            PoliticaCompra: leerPoliticaCompra(element?.politicaCompra),
            // Las clases asociadas de un PNJ para su VD y si quien lo ve las decide (fase 5, tanda 4).
            ClasesAsociadas: leerClasesAsociadas(element?.clasesAsociadas),
            PuedeCambiarClasesAsociadas: element?.puedeCambiarClasesAsociadas === true,
            HabilidadesElegidas: toArray<HabilidadesElegidasDto>(element?.habilidadesElegidas),
            PuedeCambiarHabilidadesElegidas: element?.puedeCambiarHabilidadesElegidas === true,
            Trama: toText(element?.ntr),
            Subtrama: toText(element?.nst),
            Vida: element?.v,
            Correr: element?.cor,
            Nadar: element?.na,
            Volar: element?.vo,
            Trepar: element?.t,
            Excavar: element?.e,
            Oficial: element?.o,
            Homebrew: normalizarHomebrewGuardado(element?.homebrew),
            Dados_golpe: element?.dg,
            Pgs_lic: element?.pgl,
            Jugador: element?.ju,
            Edad: element?.edad,
            Altura: element?.alt,
            Peso: element?.peso,
            Clases: resumenClases(clases),
            desgloseClases: clases,
            ProgresionLanzador: normalizarProgresionLanzadorPersonaje(element?.progresionLanzador),
            ProgresionMoldeador: normalizarProgresionMoldeador(element?.progresionMoldeador),
            ConjurosAdicionales: normalizarConjurosAdicionales(element?.conjurosAdicionales),
            Niveles_lanzador: [],
            Dominios: nombresConId(element?.dominios),
            ...dominiosPerdidos(element?.dominios),
            Subtipos: normalizeSubtipoRefArray(element?.subtipos),
            competencia_arma: normalizeCompetenciasPersonaje(element?.competencia_arma, {
                idKeys: ['Id', 'id', 'Id_arma', 'id_arma', 'i'],
                nombreKeys: ['Nombre', 'nombre', 'Arma', 'arma'],
            }) as PersonajeCompetenciaDirecta[],
            competencia_armadura: normalizeCompetenciasPersonaje(element?.competencia_armadura, {
                idKeys: ['Id', 'id', 'Id_armadura', 'id_armadura', 'Id_arma', 'id_arma', 'i'],
                nombreKeys: ['Nombre', 'nombre', 'Armadura', 'armadura', 'Arma', 'arma'],
                includeShield: true,
            }) as PersonajeCompetenciaArmaduraDirecta[],
            competencia_grupo_arma: normalizeCompetenciasPersonaje(element?.competencia_grupo_arma, {
                idKeys: ['Id', 'id', 'Id_grupo', 'id_grupo', 'IdGrupo', 'idGrupo', 'i'],
                nombreKeys: ['Nombre', 'nombre', 'Grupo', 'grupo'],
            }) as PersonajeCompetenciaDirecta[],
            competencia_grupo_armadura: normalizeCompetenciasPersonaje(element?.competencia_grupo_armadura, {
                idKeys: ['Id', 'id', 'Id_grupo', 'id_grupo', 'IdGrupo', 'idGrupo', 'i'],
                nombreKeys: ['Nombre', 'nombre', 'Grupo', 'grupo'],
            }) as PersonajeCompetenciaDirecta[],
            Plantillas: plantillas,
            Familiares: normalizeFamiliarMonstruoDetalleArray(element?.familiares, 1),
            Companeros: normalizeCompaneroMonstruoDetalleArray(element?.companeros, 1),
            // La montura y las penalizaciones por mascota (desde la API 1.55.0).
            Montura: leerMonturaDeLaFicha(element?.montura),
            Penalizaciones_mascota: leerPenalizacionesPorMascota(element?.penalizacionesPorMascota),
            // Con la forma del catálogo de la API: sus niveles de clase (`Niveles_clase`), leídos como los del catálogo.
            Conjuros: toArray(element?.con).map(normalizeConjuroApi),
            // Sus armas naturales, ya resueltas por la API (desde el 2026-11-07).
            Armas_naturales: leerArmasNaturalesPersonaje(element?.armasNaturales),
            // Lo que sus rasgos suman solo en un caso, aparte (desde el 2026-11-12).
            Bonificadores_condicionales: leerBonificadoresCondicionales(element?.bonificadoresCondicionales),
            Bonificadores_ataque_rasgos: normalizarTotal({ desglose: element?.bonificadoresRasgos?.ataque })?.desglose ?? [],
            Claseas: toArray<PersonajeEspecialDto>(element?.especiales)
                .map((especial) => ({
                    Id: toInt(especial?.id),
                    Id_extra: toInt(especial?.idExtra),
                    Nombre: toText(especial?.nombre).trim(),
                    Extra: toText(especial?.extra).trim(),
                    Extra_comodin: especial?.extraComodin ?? null,
                    ...perdidaPor(especial?.perdidaPor),
                    ...(toInt(especial?.idClase) > 0 ? { Id_clase: toInt(especial?.idClase) } : {}),
                    // La energía de su extra (API 1.69.0, tanda 8y).
                    ...(especial?.energia !== undefined
                        ? { Energia: toInt(especial?.energia?.id) > 0 ? { Id: toInt(especial!.energia!.id), Nombre: toText(especial!.energia!.nombre) } : null }
                        : {}),
                    // Las veces que la mejora otra aptitud con su mismo extra (la familiaridad con el terreno mejorada; tanda 8z).
                    ...(toInt(especial?.mejoras) > 0 ? { Mejoras: toInt(especial?.mejoras) } : {}),
                    // Lo que da con su extra (API 1.71.0, tanda 9: la familiaridad con el terreno, +1 más cada mejora).
                    ...(especial?.bonificador !== undefined && especial?.bonificador !== null ? { Bonificador: toInt(especial.bonificador) } : {}),
                }))
                .filter((especial) => especial.Nombre.length > 0),
            Raciales: normalizeRaciales(element?.rac),
            Habilidades: toArray<PersonajeHabilidadDto>(element?.habilidades).map((habilidad) => ({
                Id: toInt(habilidad?.id),
                Nombre: toText(habilidad?.nombre),
                Clasea: toBoolean(habilidad?.deClase),
                Car: toText(habilidad?.caracteristica),
                Mod_car: toNumber(habilidad?.modificadorCaracteristica),
                Rangos: toNumber(habilidad?.rangos),
                // Los gratuitos de sus rasgos (el zafiro, Trepar): ya en el total; no se guardan.
                Rangos_gratuitos: toNumber(habilidad?.rangosGratuitos),
                Rangos_varios: toNumber(habilidad?.rangosVarios),
                Extra: toText(habilidad?.extra),
                Id_extra_guardado: toIntOrNull(habilidad?.idExtra),
                Varios: toText(habilidad?.varios),
                Custom: toBoolean(habilidad?.custom),
                Total: toNumber(habilidad?.total),
                Guardada: habilidad?.guardada !== false,
                Extra_comodin: habilidad?.extraComodin ?? null,
                // `bonificador`: lo que suman sus rasgos a las pruebas de su característica (el sigilo de poder); `equipo`, lo
                // que lleva puesto.
                Bonos: (normalizarTotal(habilidad)?.desglose ?? [])
                    .filter((parte) => parte.tipo === 'tamano' || parte.tipo === 'sinergia' || parte.tipo === 'armadura'
                        || parte.tipo === 'bonificador' || parte.tipo === 'equipo'),
                Bonos_condicionales: normalizarTotal(habilidad)?.condicionales ?? [],
                Elegir_10: toArray(habilidad?.elegir10),
            })),
            Dotes: toDoteLegacyArray(dotesContextuales),
            DotesContextuales: dotesContextuales,
            Ventajas: nombresConId(element?.ventajas),
            Idiomas: normalizeIdiomasPersonaje(element?.idi),
            Sortilegas: toArray(element?.sor),
            Incarnum: normalizarPersonajeIncarnum(element?.incarnum),
            Salvaciones: {
                fortaleza: salvacionComoModificadores(totales.salvaciones.fortaleza),
                reflejos: salvacionComoModificadores(totales.salvaciones.reflejos),
                voluntad: salvacionComoModificadores(totales.salvaciones.voluntad),
            },
            Rds: defensas(element?.reduccionesDano),
            Rcs: defensas(element?.resistenciasConjuros),
            Res: defensas(element?.resistenciasElementales),
            Capacidad_carga: {
                Ligera: toNumber(element?.ccl),
                Media: toNumber(element?.ccm),
                Pesada: toNumber(element?.ccp),
            },
            Escuela_especialista: {
                Nombre: toText(element?.espa),
                Calificativo: toText(element?.espan),
                Comodin: leerComodin(element?.espaComodin),
            },
            Disciplina_especialista: {
                Nombre: toText(element?.espp),
                Calificativo: toText(element?.esppn),
            },
            Disciplina_prohibida: toText(element?.disp),
            Escuelas_prohibidas: nombresConId(element?.escuelasProhibidas),
            // Sus enemigos predilectos (`{ id, nombre, cantidad, bonificador }`): los de la ficha, el detalle y la subida.
            enemigosPredilectos: enemigosDeLaFicha(element?.enemigosPredilectos),
            // `archivado` viene siempre en `PersonajeDetalle` (docs/publica/endpoints/personajes.md).
            Archivado: toBoolean(element?.archivado),
            CaracteristicasVarios: {
                Fuerza: [],
                Destreza: [],
                Constitucion: [],
                Inteligencia: [],
                Sabiduria: [],
                Carisma: [],
            },
        } as Personaje;
    }
}

/**
 * Hasta el 2026-10-25 se guardaba aquí, sin la cuenta, qué personajes había archivado quien usaba el navegador, por si
 * el detalle no traía `archivado`. El contrato lo trae siempre: se borra lo que quede para que otra cuenta no lo vea
 * (ecosistema-kit/CAMBIO_DE_CUENTA.md). Se puede quitar cuando haya pasado un tiempo.
 */
const MARCA_DE_ARCHIVADO_ANTIGUA = 'fichas.personajes.archivado.override.v1';

function borrarMarcaDeArchivadoAntigua(): void {
    try {
        globalThis.localStorage?.removeItem(MARCA_DE_ARCHIVADO_ANTIGUA);
    } catch {
        // Sin almacenamiento local no hay nada que borrar.
    }
}

function extractOwnerUid(value: any): string | null {
    if (!value || typeof value !== 'object')
        return null;

    return toNullableText(
        value.ownerUid
    );
}

function extractOwnerDisplayName(value: any): string | null {
    if (!value || typeof value !== 'object')
        return null;

    return toNullableText(
        value.ownerDisplayName
    );
}

/** Las listas `{ id, nombre }` de la ficha (dominios, ventajas, escuelas prohibidas). */
/** `avanceDg` de la ficha (un PNJ avanzado por DG; API 1.33.0), o `null`. */
function normalizarAvanceDgPersonaje(raw: any): AvanceDgPersonaje | null {
    if (!raw || typeof raw !== 'object' || toInt(raw?.dgs) <= 0)
        return null;
    return {
        dgsBase: toInt(raw.dgsBase),
        dgs: toInt(raw.dgs),
        tamanoBase: toInt(raw.tamanoBase?.id) > 0 ? idNombreFicha(raw.tamanoBase) : null,
        vdBase: toNumberOrNull(raw.vdBase),
    };
}

/** `pgAdicionales` de la ficha (los PG de su tipo a su tamaño, ya en sus PG; API 1.33.0), o `null`. */
function normalizarPgAdicionalesPersonaje(raw: any): PgAdicionalesPersonaje | null {
    if (!raw || typeof raw !== 'object' || toInt(raw?.pg) <= 0)
        return null;
    return { pg: toInt(raw.pg), tamano: toInt(raw.tamano?.id) > 0 ? idNombreFicha(raw.tamano) : null };
}

/** `gradosSumados` de la ficha (tanda 8a de las reglas épicas): solo los que tienen especial y total. */
function normalizarGradosSumados(raw: any): GradoSumadoPersonaje[] {
    return (Array.isArray(raw) ? raw : [])
        .map((item: any) => ({
            idEspecial: toInt(item?.idEspecial),
            especial: toText(item?.especial).trim(),
            total: toInt(item?.total),
            extra: toText(item?.extra).trim(),
            origenes: (Array.isArray(item?.origenes) ? item.origenes : [])
                .map((origen: any) => ({ origen: toText(origen?.origen).trim(), grado: toInt(origen?.grado) }))
                .filter((origen: { origen: string; grado: number; }) => origen.origen.length > 0 && origen.grado !== 0),
        }))
        .filter((item) => item.idEspecial > 0 && item.total > 0);
}

/** `bonificadoresDotes` de la ficha (tanda 8a), o `null` si no lo trae. */
function normalizarBonificadoresDotes(raw: any): BonificadoresDotesPersonaje | null {
    if (!raw || typeof raw !== 'object')
        return null;
    const lista = (valor: any): BonificadorDotePersonaje[] => (Array.isArray(valor) ? valor : [])
        .map((item: any) => ({
            origen: toText(item?.origen).trim(),
            extra: toText(item?.extra).trim() || null,
            valor: toInt(item?.valor),
            ...(toInt(item?.pierdeArmadura) > 0 ? { pierdeArmadura: toInt(item.pierdeArmadura) } : {}),
        }))
        .filter((item) => item.valor !== 0);
    return {
        ataque: lista(raw.ataque),
        ataqueArma: lista(raw.ataqueArma),
        danoArma: lista(raw.danoArma),
        resistenciaConjuros: lista(raw.resistenciaConjuros),
        correr: lista(raw.correr),
        armaduraNatural: lista(raw.armaduraNatural),
        ca: lista(raw.ca),
    };
}

/** `categoriaEdad` de la ficha (su edad en una raza por edades), o `null`. */
function normalizarCategoriaEdadPersonaje(raw: any): CategoriaEdadPersonaje | null {
    if (!raw || typeof raw !== 'object' || toInt(raw?.idPasoEdad) <= 0)
        return null;
    return {
        idPasoEdad: toInt(raw.idPasoEdad),
        edad: toNumber(raw?.edad),
        categoria: idNombre(raw?.categoria, { filtro: 'conIdONombre' }) ?? { Id: 0, Nombre: '' },
        orden: toNumber(raw?.orden),
        dgs: toNumber(raw?.dgs),
        ajusteNivel: toNumberOrNull(raw?.ajusteNivel),
        jugable: toBoolean(raw?.jugable),
        vd: toNumberOrNull(raw?.vd),
        nivelDeDragon: leerNivelDeDragon(raw?.nivelDeDragon),
    };
}

/** `Bonificadores_nivel_lanzador` de una clase de la ficha (lo que le suman sus rasgos: krau), solo si hay alguno. */
function bonificadoresNivelLanzador(raw: unknown): { Bonificadores_nivel_lanzador?: { origen: string; valor: number; }[]; } {
    const partes = (Array.isArray(raw) ? raw : [])
        .map((parte: any) => ({ origen: toText(parte?.origen).trim(), valor: toNumber(parte?.valor) }))
        .filter((parte) => parte.valor !== 0);
    return partes.length > 0 ? { Bonificadores_nivel_lanzador: partes } : {};
}

/** `lanzamientoRacial` de la ficha (lanza como la clase de su raza), o `null`. */
function normalizarLanzamientoRacial(raw: any): LanzamientoRacialPersonaje | null {
    if (!raw || typeof raw !== 'object' || (toInt(raw?.clase?.id) <= 0 && toText(raw?.clase?.nombre).trim().length < 1))
        return null;
    return {
        clase: { id: toInt(raw?.clase?.id), nombre: toText(raw?.clase?.nombre).trim(), conDominios: raw?.clase?.conDominios === true },
        nivelRacial: toNumber(raw?.nivelRacial),
        nivelesClase: toNumber(raw?.nivelesClase),
        nivel: toNumber(raw?.nivel),
        nivelLanzador: toNumberOrNull(raw?.nivelLanzador),
        caracteristicaLanzamiento: toNullableText(raw?.caracteristicaLanzamiento),
        modificadorLanzamiento: toNumberOrNull(raw?.modificadorLanzamiento),
        ...(raw?.caracteristicaCd ? { caracteristicaCd: toText(raw.caracteristicaCd), modificadorCd: toNumberOrNull(raw?.modificadorCd) } : {}),
        conjurosDiarios: toArray(raw?.conjurosDiarios),
        listas: normalizarListasLanzamiento(raw?.listas),
        listasAElegir: listasAElegirDeLaFicha(raw?.listasAElegir),
    };
}

/** `lanzamientoRacial.listasAElegir` de la ficha (tandas 8o y 8p), o `null`. */
function listasAElegirDeLaFicha(raw: any): ListasAElegirPersonaje | null {
    if (!raw || typeof raw !== 'object' || toInt(raw?.cantidad) < 1)
        return null;
    return {
        cantidad: toInt(raw.cantidad),
        candidatas: toArray<any>(raw?.candidatas)
            .map((c) => ({ id: toInt(c?.id), nombre: toText(c?.nombre).trim(), deLaDeidad: c?.deLaDeidad === true }))
            .filter((c) => c.id > 0),
        deLaDeidad: raw?.deLaDeidad === true,
        elegidas: toArray<any>(raw?.elegidas).map((id) => toInt(id)).filter((id) => id > 0),
        faltan: Math.max(0, toInt(raw?.faltan)),
    };
}

/** Los dominios de su lanzamiento racial que eligió (`Personaje.Dominios_raciales`), de la ficha; sin elección, nada. */
export function dominiosRacialesDeLaFicha(lanzamiento: LanzamientoRacialPersonaje | null | undefined): { Dominios_raciales?: { Id: number; Nombre: string; }[]; } {
    const elegir = lanzamiento?.listasAElegir;
    if (!elegir)
        return {};
    const nombres = new Map(elegir.candidatas.map((c) => [c.id, c.nombre] as const));
    return { Dominios_raciales: elegir.elegidas.map((id) => ({ Id: id, Nombre: nombres.get(id) ?? '' })) };
}

/** `{ Perdida_por }` de una aptitud que ha perdido por una ex clase; sin nada, nada. */
function perdidaPor(raw: unknown): { Perdida_por?: string[]; } {
    const nombres = textosNoVacios(raw);
    return nombres.length > 0 ? { Perdida_por: nombres } : {};
}

/** `{ Dominios_perdidos_por }` si ha perdido sus dominios (un ex clérigo); sin nada, nada. */
function dominiosPerdidos(raw: unknown): { Dominios_perdidos_por?: string[]; } {
    const nombres = [...new Set(toArray<any>(raw).flatMap((d) => perdidaPor(d?.perdidaPor).Perdida_por ?? []))];
    return nombres.length > 0 ? { Dominios_perdidos_por: nombres } : {};
}

/** `ex` de una clase de la ficha (`PersonajeExClaseDto`), o `null` si no es una ex clase. */
function leerExClase(raw: any): PersonajeExClase | null {
    if (!raw || typeof raw !== 'object' || !toText(raw?.nombre).trim())
        return null;
    return {
        Nombre: toText(raw.nombre).trim(),
        Motivos: textosNoVacios(raw.motivos),
        Pierde_magia: toBoolean(raw.pierdeMagia),
        Requiere_expiacion: toBoolean(raw.requiereExpiacion),
        Necesita_expiacion: toBoolean(raw.necesitaExpiacion),
        Sin_vuelta: toBoolean(raw.sinVuelta),
        ...(Array.isArray(raw.especiales) ? { Especiales: toArray<unknown>(raw.especiales).map((id) => toInt(id)).filter((id) => id > 0) } : {}),
    };
}

function nombresConId(raw: unknown): { Id: number; Nombre: string; }[] {
    return toArray<PersonajeNombreIdDto>(raw)
        .map((item) => ({ Id: toInt(item?.id), Nombre: toText(item?.nombre).trim() }))
        .filter((item) => item.Nombre.length > 0);
}

function defensas(raw: unknown): { Modificador: string; Origen: string; }[] {
    return toArray<PersonajeDefensaDto>(raw)
        .map((item) => ({ Modificador: toText(item?.valor).trim(), Origen: toText(item?.origen).trim() }))
        .filter((item) => item.Modificador.length > 0);
}

function salvacionComoModificadores(total: PersonajeTotalDto): Personaje['Salvaciones']['fortaleza'] {
    return {
        modsClaseos: modificadoresDePartes(total, 'clase'),
        modsVarios: modificadoresDePartes(total, 'varios'),
    };
}

function normalizeIdiomasPersonaje(raw: any): { Nombre: string; Descripcion: string; Secreto: boolean; Oficial: boolean; Origen?: string; }[] {
    const output: { Nombre: string; Descripcion: string; Secreto: boolean; Oficial: boolean; Origen?: string; }[] = [];
    toArray(raw).forEach((item) => {
        const nombre = toText(item?.Nombre).trim();
        if (nombre.length < 1)
            return;

        const idiomaNormalizado: { Nombre: string; Descripcion: string; Secreto: boolean; Oficial: boolean; Origen?: string; } = {
            Nombre: nombre,
            Descripcion: toText(item?.Descripcion).trim(),
            Secreto: toBoolean(item?.Secreto),
            Oficial: toBoolean(item?.Oficial),
        };

        const origen = toText(item?.Origen ?? item?.origen).trim();
        if (origen.length > 0)
            idiomaNormalizado.Origen = origen;

        output.push(idiomaNormalizado);
    });
    return output;
}

function normalizeCompetenciasPersonaje(
    raw: any,
    options: {
        idKeys: string[];
        nombreKeys: string[];
        includeShield?: boolean;
    }
): Array<PersonajeCompetenciaDirecta | PersonajeCompetenciaArmaduraDirecta> {
    const output: Array<PersonajeCompetenciaDirecta | PersonajeCompetenciaArmaduraDirecta> = [];
    const seen = new Set<string>();

    toArray(raw).forEach((item) => {
        const id = resolveCompetenciaId(item, options.idKeys);
        const nombre = resolveCompetenciaNombre(item, options.nombreKeys);
        if (id <= 0 && nombre.length < 1)
            return;

        const dedupeKey = id > 0 ? `id:${id}` : `nombre:${normalizarTexto(nombre, true)}`;
        if (seen.has(dedupeKey))
            return;
        seen.add(dedupeKey);

        const normalizado: PersonajeCompetenciaDirecta | PersonajeCompetenciaArmaduraDirecta = {
            Id: id > 0 ? id : 0,
            Nombre: nombre,
        };

        if (options.includeShield)
            (normalizado as PersonajeCompetenciaArmaduraDirecta).Es_escudo = toBoolean(item?.Es_escudo ?? item?.es_escudo);

        output.push(normalizado);
    });

    return output;
}

function mapCompetenciasPayload<T>(raw: any, idKeys: string[], build: (id: number) => T): T[] {
    const output: T[] = [];
    const seen = new Set<number>();

    toArray(raw).forEach((item) => {
        const id = resolveCompetenciaId(item, idKeys);
        if (id <= 0 || seen.has(id))
            return;
        seen.add(id);
        output.push(build(id));
    });

    return output;
}

function resolveCompetenciaId(item: any, idKeys: string[]): number {
    if (typeof item === 'number')
        return toInt(item);

    if (typeof item === 'string') {
        const parsed = Math.trunc(Number(item));
        return Number.isFinite(parsed) ? parsed : 0;
    }

    for (const key of idKeys) {
        const id = toInt(item?.[key]);
        if (id > 0)
            return id;
    }

    return 0;
}

function resolveCompetenciaNombre(item: any, nombreKeys: string[]): string {
    if (typeof item === 'string') {
        const text = item.trim();
        return Number.isFinite(Number(text)) ? '' : text;
    }

    for (const key of nombreKeys) {
        const text = toText(item?.[key]).trim();
        if (text.length > 0)
            return text;
    }

    return '';
}

/** Los cambios libres de `PATCH /personajes/{id}` (fase 6 de las sesiones): solo los que se mandan. */
export interface PersonajeCamposLibresDto {
    nombre?: string;
    descripcionPersonalidad?: string | null;
    descripcionHistoria?: string | null;
    idRegion?: number;
    idGenero?: number;
}
