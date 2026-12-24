import { HttpClient } from "@angular/common/http";
import { Injectable } from "@angular/core";
import { Auth } from "@angular/fire/auth";
import { Database } from "@angular/fire/database";
import { Observable, Subject, firstValueFrom, map } from "rxjs";
import { environment } from "src/environments/environment";
import {
    EspecialBonificadores,
    EspecialClaseDetalle,
    EspecialClaseMutationApiResponse,
    EspecialClaseMutationRequest,
    EspecialClaseMutationResponse,
    EspecialExtraRef,
    EspecialFlagsExtra,
    EspecialGrado,
    EspecialHabilidadRef,
    EspecialRefSimple,
    EspecialSePierde,
    RequisitosDeExtra
} from "../interfaces/especial";
import { FirebaseInjectionContextService } from "./firebase-injection-context.service";
import { cabeceraApiConFirebase } from './platform-session.service';
import { idNombre, idNombres, toArray, toBoolean, toInt, toNumber, toPositiveInt, toText } from 'src/app/services/utils/normalizacion';
import { cacheRtdbOApi, escucharRtdb } from './catalogo-api';
import { leerCompetencias } from 'src/app/services/utils/competencias';
import { errorDeCatalogo } from "src/app/services/utils/error-catalogo";
import { ESPECIAL } from "src/app/services/utils/nombres-de-catalogo";
import { leerComodin } from "src/app/services/utils/comodin";
import { normalizarEsenciaRasgo } from './utils/incarnum-mapper';
import { modificadoresDeCaracteristicaDe } from './utils/modificadores-de-caracteristica';
import { leerNivelesComoClase, normalizarPrerrequisitosEspecial } from './utils/aptitudes-clase';
import { leerArmasNaturales } from './utils/armas-naturales';
import { leerCumpleComo, leerRequisitosDeExtra } from './utils/requisitos-de-extras';
import { normalizeManualOpcional } from './utils/manual-mapper';

function normalizeRefSimple(raw: any): EspecialRefSimple {
    return {
        Id: toNumber(raw?.Id),
        Nombre: toText(raw?.Nombre),
    };
}

function normalizeBonificadores(raw: any): EspecialBonificadores {
    return {
        Caracteristica: toNumber(raw?.Caracteristica),
        Fuerza: toNumber(raw?.Fuerza),
        Destreza: toNumber(raw?.Destreza),
        Constitucion: toNumber(raw?.Constitucion),
        Inteligencia: toNumber(raw?.Inteligencia),
        Sabiduria: toNumber(raw?.Sabiduria),
        Carisma: toNumber(raw?.Carisma),
        CA: toNumber(raw?.CA),
        Armadura_natural: toNumber(raw?.Armadura_natural),
        Tamano_pasos: toInt(raw?.Tamano_pasos),
    };
}

function normalizeFlagsExtra(raw: any): EspecialFlagsExtra {
    return {
        No_aplica: toBoolean(raw?.No_aplica),
        Da_CA: toBoolean(raw?.Da_CA),
        Da_armadura_natural: toBoolean(raw?.Da_armadura_natural),
        Da_RD: toBoolean(raw?.Da_RD),
        Da_velocidad: toBoolean(raw?.Da_velocidad),
        Da_PG: toBoolean(raw?.Da_PG),
    };
}

/** `Grado` del especial (tanda 8a de las reglas épicas); sin dato, ni se suma ni cuenta en otro. */
export function normalizeGradoEspecial(raw: any): EspecialGrado {
    const idEspecial = toInt(raw?.Id_especial);
    return {
        Sumable: toBoolean(raw?.Sumable),
        Id_especial: idEspecial > 0 ? idEspecial : null,
        Adicional: Math.max(0, toInt(raw?.Adicional)),
    };
}

/** `Se_pierde` del especial (API 1.31.0); sin él, nunca. */
export function normalizeSePierde(raw: any): EspecialSePierde {
    return {
        Armadura: idNombre(raw?.Armadura),
        Escudo: toBoolean(raw?.Escudo),
        Carga: idNombre(raw?.Carga),
    };
}

function normalizeExtra(raw: any): EspecialExtraRef {
    return {
        Id_extra: toNumber(raw?.Id_extra),
        Extra: toText(raw?.Extra),
        Extra_comodin: leerComodin(raw?.Extra_comodin),
        Orden: toNumber(raw?.Orden),
        Repetible: toBoolean(raw?.Repetible),
        Veces_maximas: toInt(raw?.Veces_maximas) >= 2 ? toInt(raw?.Veces_maximas) : null,
        Energia: idNombre(raw?.Energia),
        // El subtipo que da el extra (caché `especiales` 24, tanda 8z: el elemento de la especialidad elemental).
        Subtipo: idNombre(raw?.Subtipo),
        // Lo que pide elegirlo (caché `especiales` 27, tanda 11: la energía del clérigo, el don divino del hierofante).
        ...conRequisitos(raw?.Prerrequisitos),
    };
}

function conRequisitos(raw: unknown): { Prerrequisitos?: RequisitosDeExtra; } {
    const requisitos = leerRequisitosDeExtra(raw);
    return requisitos ? { Prerrequisitos: requisitos } : {};
}

function normalizeHabilidad(raw: any): EspecialHabilidadRef {
    return {
        Id_habilidad: toNumber(raw?.Id_habilidad),
        Habilidad: toText(raw?.Habilidad),
        // Sin extra, la API manda `null` (el «-» de relleno): -1, no el 0 de «Elegir».
        Id_extra: raw?.Id_extra === null || raw?.Id_extra === undefined ? -1 : toNumber(raw.Id_extra),
        Extra: toText(raw?.Extra),
        Extra_comodin: leerComodin(raw?.Extra_comodin),
        Rangos: toNumber(raw?.Rangos),
    };
}

export function normalizeEspecial(raw: any): EspecialClaseDetalle {
    return {
        Id: toNumber(raw?.Id),
        Nombre: toText(raw?.Nombre),
        Descripcion: toText(raw?.Descripcion),
        Manual: normalizeManualOpcional(raw?.Manual),
        Oficial: raw?.Oficial === undefined ? undefined : toBoolean(raw?.Oficial),
        Extra: toBoolean(raw?.Extra),
        Repetible: toBoolean(raw?.Repetible),
        Repite_mismo_extra: toBoolean(raw?.Repite_mismo_extra ?? raw?.Repetible_mismo_extra),
        Repite_combinacion: toBoolean(raw?.Repite_combinacion ?? raw?.Repetible_combinacion),
        Activa_extra: toBoolean(raw?.Activa_extra),
        Otorga_dote: toBoolean(raw?.Otorga_dote),
        Otorga_familiar: toBoolean(raw?.Otorga_familiar),
        Otorga_companero: toBoolean(raw?.Otorga_companero),
        Otorga_montura: toBoolean(raw?.Otorga_montura),
        Otorga_enemigo_predilecto: toBoolean(raw?.Otorga_enemigo_predilecto),
        Caracteristica: normalizeRefSimple(raw?.Caracteristica),
        Bonificadores: normalizeBonificadores(raw?.Bonificadores),
        Flags_extra: normalizeFlagsExtra(raw?.Flags_extra),
        Grado: normalizeGradoEspecial(raw?.Grado),
        Cumple_como: leerCumpleComo(raw?.Cumple_como),
        Rd_se_apila: toBoolean(raw?.Rd_se_apila),
        Energia_de_la_dote: idNombre(raw?.Energia_de_la_dote),
        Extras_compartidos_con: idNombre(raw?.Extras_compartidos_con),
        Extras_de: idNombres(raw?.Extras_de),
        Repite_mismo_extra_cada_niveles: toPositiveInt(raw?.Repite_mismo_extra_cada_niveles),
        Una_eleccion: toBoolean(raw?.Una_eleccion),
        Aviso_al_reciclar: toText(raw?.Aviso_al_reciclar).trim() || null,
        Subtipo_del_extra_de: idNombre(raw?.Subtipo_del_extra_de),
        Bonificador_por_extra: toPositiveInt(raw?.Bonificador_por_extra),
        Se_pierde: normalizeSePierde(raw?.Se_pierde),
        Tipo_bonificador: idNombre(raw?.Tipo_bonificador),
        Niveles_como_clase: leerNivelesComoClase(raw?.Niveles_como_clase),
        Subtipo: normalizeRefSimple(raw?.Subtipo),
        Extras: toArray(raw?.Extras).map(normalizeExtra),
        Habilidades: toArray(raw?.Habilidades).map(normalizeHabilidad),
        Armas_naturales: leerArmasNaturales(raw?.Armas_naturales),
        Prerrequisitos: normalizarPrerrequisitosEspecial(raw?.Prerrequisitos),
        Esencia: normalizarEsenciaRasgo(raw?.Esencia),
        // La lista cerrada de la dote y lo que suma cada extra (tanda 8g): sin leerlas, la edición las mandaba vacías y las borraba.
        Dotes_lista: toArray(raw?.Dotes_lista).map((fila: any) => ({
            Id_dote: toInt(fila?.Id_dote), Dote: toText(fila?.Dote), Id_extra: Math.max(0, toInt(fila?.Id_extra)), Extra: toText(fila?.Extra),
            ...(toBoolean(fila?.Excluida) ? { Excluida: true } : {}),
        })).filter((fila) => fila.Id_dote > 0),
        // Las dotes que da con cada extra de otra dote (tanda 10: Lanzamiento crítico).
        Dotes_derivadas: toArray(raw?.Dotes_derivadas).map((fila: any) => ({
            Dote: { Id: toInt(fila?.Dote?.Id), Nombre: toText(fila?.Dote?.Nombre) },
            Dote_origen: { Id: toInt(fila?.Dote_origen?.Id), Nombre: toText(fila?.Dote_origen?.Nombre) },
            Solo_arrojadizas: toBoolean(fila?.Solo_arrojadizas),
            Frase: toText(fila?.Frase),
        })).filter((fila) => fila.Dote.Id > 0 && fila.Dote_origen.Id > 0),
        ...modificadoresDeCaracteristicaDe(raw),
        Habilidades_por_extra: toArray(raw?.Habilidades_por_extra).map((fila: any) => ({
            Id_extra: toInt(fila?.Id_extra), Extra: toText(fila?.Extra), Id_habilidad: toInt(fila?.Id_habilidad),
            Habilidad: toText(fila?.Habilidad), Bonificador: toInt(fila?.Bonificador),
        })).filter((fila) => fila.Id_extra > 0 && fila.Id_habilidad > 0),
        // Las competencias que da (tanda 8s); en la RTDB, una lista vacía no está.
        Competencias: leerCompetencias(raw?.Competencias),
    };
}

@Injectable({
    providedIn: "root"
})
export class EspecialService {
    private readonly especialesMutadosSubject = new Subject<EspecialClaseDetalle>();
    readonly especialesMutados$ = this.especialesMutadosSubject.asObservable();

    constructor(
        private auth: Auth,
        private db: Database,
        private http: HttpClient,
        private firebaseContextSvc: FirebaseInjectionContextService,
    ) { }

    getEspecial(id: number): Observable<EspecialClaseDetalle> {
        return cacheRtdbOApi({
            escuchar: escucharRtdb(this.db, this.firebaseContextSvc, `Especiales/${id}`),
            desdeCache: (snapshot) => normalizeEspecial(snapshot.val()),
            pedir: () => this.http.get(`${environment.apiUrl}clases/habilidades/${id}`),
            desdeApi: (raw) => normalizeEspecial(raw),
            avisos: {
                noEncontrado: { titulo: "Especial no encontrado", texto: `No existe el especial con id ${id}` },
                error: "Error al obtener el especial",
            },
        });
    }

    getEspecialFresco(id: number): Observable<EspecialClaseDetalle> {
        return this.http.get(`${environment.apiUrl}clases/habilidades/${toInt(id)}`)
            .pipe(map((raw: any) => normalizeEspecial(raw)));
    }

    getEspeciales(): Observable<EspecialClaseDetalle[]> {
        return cacheRtdbOApi({
            escuchar: escucharRtdb(this.db, this.firebaseContextSvc, "Especiales"),
            desdeCache: (snapshot) => {
                const especiales: EspecialClaseDetalle[] = [];
                snapshot.forEach((obj: any) => {
                    especiales.push(normalizeEspecial(obj.val()));
                });
                return especiales;
            },
            pedir: () => this.http.get(`${environment.apiUrl}clases/habilidades`),
            desdeApi: (raw) => toArray(raw).map(normalizeEspecial),
        });
    }

    public async crearEspecial(payload: EspecialClaseMutationRequest): Promise<EspecialClaseMutationResponse> {
        try {
            const headers = await cabeceraApiConFirebase(this.auth);
            const response = await firstValueFrom(
                this.http.post<EspecialClaseMutationApiResponse>(`${environment.apiUrl}clases/habilidades/add`, payload, { headers })
            );
            const normalized = this.normalizarMutacionResponse(response, payload, "Especial creado");
            this.notificarEspecialMutado(normalized.especial);
            return normalized;
        } catch (error: any) {
            throw errorDeCatalogo(error, "crear", ESPECIAL);
        }
    }

    public async actualizarEspecial(idEspecial: number, payload: EspecialClaseMutationRequest): Promise<EspecialClaseMutationResponse> {
        try {
            const headers = await cabeceraApiConFirebase(this.auth);
            const id = toInt(idEspecial);
            const response = await firstValueFrom(
                this.http.put<EspecialClaseMutationApiResponse>(`${environment.apiUrl}clases/habilidades/${id}`, payload, { headers })
            );
            const normalized = this.normalizarMutacionResponse(response, payload, "Especial actualizado");
            this.notificarEspecialMutado(normalized.especial);
            return normalized;
        } catch (error: any) {
            throw errorDeCatalogo(error, "actualizar", ESPECIAL);
        }
    }

    private normalizarMutacionResponse(
        response: EspecialClaseMutationApiResponse,
        payload: EspecialClaseMutationRequest,
        fallbackMessage: string,
    ): EspecialClaseMutationResponse {
        const idEspecial = toInt(response?.idEspecial ?? response?.id_especial ?? response?.especial?.Id);
        if (!Number.isFinite(idEspecial) || idEspecial <= 0)
            throw new Error("La API no devolvió un idEspecial válido");

        return {
            message: `${response?.message ?? fallbackMessage}`,
            idEspecial,
            especial: normalizeEspecial(response?.especial ?? {
                Id: idEspecial,
                Nombre: payload.especial.nombre,
                Descripcion: payload.especial.descripcion,
                Extra: payload.especial.extra,
                Repetible: payload.especial.repetible,
                Repite_mismo_extra: payload.especial.rep_mismo_extra,
                Repite_combinacion: payload.especial.rep_comb,
                Activa_extra: payload.especial.act_extra,
                Otorga_dote: payload.especial.otorga_dote,
                Otorga_familiar: payload.especial.otorga_familiar,
                Otorga_companero: payload.especial.otorga_companero,
                Otorga_montura: payload.especial.otorga_montura,
                Otorga_enemigo_predilecto: payload.especial.otorga_enemigo_predilecto,
                Caracteristica: { Id: payload.especial.id_caracteristica_ca, Nombre: "" },
                Bonificadores: {
                    Caracteristica: payload.especial.caracteristica,
                    Fuerza: payload.especial.bonificadores.fuerza,
                    Destreza: payload.especial.bonificadores.destreza,
                    Constitucion: payload.especial.bonificadores.constitucion,
                    Inteligencia: payload.especial.bonificadores.inteligencia,
                    Sabiduria: payload.especial.bonificadores.sabiduria,
                    Carisma: payload.especial.bonificadores.carisma,
                    CA: payload.especial.bonificadores.ca,
                    Armadura_natural: payload.especial.bonificadores.arm_nat,
                    Tamano_pasos: payload.especial.bonificadores.tamano_pasos ?? 0,
                },
                Flags_extra: {
                    No_aplica: payload.especial.flags_extra.no_aplica,
                    Da_CA: payload.especial.flags_extra.da_ca,
                    Da_armadura_natural: payload.especial.flags_extra.da_armadura_natural,
                    Da_RD: payload.especial.flags_extra.da_rd,
                    Da_velocidad: payload.especial.flags_extra.da_velocidad,
                    Da_PG: payload.especial.flags_extra.da_pg === true,
                },
                Grado: {
                    Sumable: payload.especial.grado?.sumable === true,
                    Id_especial: payload.especial.grado?.id_especial ?? null,
                    Adicional: payload.especial.grado?.adicional ?? 0,
                },
                Rd_se_apila: payload.especial.rd_se_apila === true,
                Se_pierde: {
                    Armadura: (payload.especial.se_pierde?.id_armadura ?? 0) > 0
                        ? { Id: payload.especial.se_pierde!.id_armadura, Nombre: "" } : null,
                    Escudo: payload.especial.se_pierde?.escudo === true,
                    Carga: (payload.especial.se_pierde?.id_carga ?? 0) > 0
                        ? { Id: payload.especial.se_pierde!.id_carga, Nombre: "" } : null,
                },
                Tipo_bonificador: (payload.especial.id_tipo_bonificador ?? 0) > 0
                    ? { Id: payload.especial.id_tipo_bonificador!, Nombre: "" } : null,
                Niveles_como_clase: (payload.niveles_como_clase ?? []).map((item) => ({
                    Especial: { Id: item.id_especial, Nombre: "" },
                    Clase: { Id: item.id_clase, Nombre: "" },
                    Aun_sin_niveles: item.aun_sin_niveles === true,
                })),
                Subtipo: { Id: payload.especial.id_subtipo, Nombre: "" },
                Extras: [],
                Habilidades: [],
                Oficial: payload.especial.oficial,
            }),
        };
    }

    private notificarEspecialMutado(especial: EspecialClaseDetalle): void {
        if (!especial || Number(especial.Id) <= 0)
            return;
        this.especialesMutadosSubject.next(especial);
    }
}
