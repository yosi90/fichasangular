import { HttpClient } from "@angular/common/http";
import { Injectable } from "@angular/core";
import { Auth } from "@angular/fire/auth";
import { Database } from "@angular/fire/database";
import { Observable, catchError, firstValueFrom, forkJoin, map, of, switchMap, take } from "rxjs";
import { environment } from "src/environments/environment";
import {
    CompaneroMonstruoDetalle,
    CompaneroProgresion,
    FamiliarMonstruoDetalle,
    FamiliarProgresion,
    LicantroposDelMonstruo,
    MonstruoCreateRequest,
    MonstruoDetalle,
    MonstruoIndice,
    MonstruoMutacionResponse,
    MonturaProgresion,
} from "../interfaces/monstruo";
import type { TipoDeMascota } from "../interfaces/sesiones";
import { cabeceraApiConFirebase } from "./platform-session.service";
import { errorDeCatalogo } from "./utils/error-catalogo";
import { MONSTRUO } from "./utils/nombres-de-catalogo";
import { idNombres, toInt } from "./utils/normalizacion";
import { leerRespuestaDeEscritura } from "./utils/respuesta-de-escritura";
import { FirebaseInjectionContextService } from "./firebase-injection-context.service";
import {
    leerCompaneroProgresion,
    leerFamiliarProgresion,
    leerMonturaProgresion,
    normalizeCompaneroMonstruoDetalle,
    normalizeFamiliarMonstruoDetalle,
    normalizeMonstruoDetalle,
    normalizeMonstruoIndice,
} from "./utils/monstruo-mapper";
import { cacheRtdbOApi, escucharRtdb, listaRtdb } from './catalogo-api';

@Injectable({
    providedIn: "root"
})
export class MonstruoService {

    constructor(
        private db: Database,
        private http: HttpClient,
        private firebaseContextSvc: FirebaseInjectionContextService,
        private auth?: Auth,
    ) { }

    getMonstruo(id: number): Observable<MonstruoDetalle> {
        return cacheRtdbOApi({
            escuchar: escucharRtdb(this.db, this.firebaseContextSvc, `Monstruos/${id}`),
            desdeCache: (snapshot) => normalizeMonstruoDetalle(snapshot.val(), 1),
            pedir: () => this.http.get(`${environment.apiUrl}monstruos/${id}`),
            desdeApi: (raw) => normalizeMonstruoDetalle(raw, 1),
            avisos: {
                noEncontrado: { titulo: "Monstruo no encontrado", texto: `No existe el monstruo con id ${id}` },
                error: "Error al obtener el monstruo",
            },
        });
    }

    /**
     * El índice ligero de los monstruos (`MonstruosIndice`, ordenado por nombre): lo que leen el listado, sus filtros, la
     * búsqueda global y las listas que solo necesitan el nombre. La rama `Monstruos` entera no se baja: el detalle se lee
     * por su id (`getMonstruo`).
     */
    getMonstruosIndice(): Observable<MonstruoIndice[]> {
        return listaRtdb(
            escucharRtdb(this.db, this.firebaseContextSvc, "MonstruosIndice"),
            (valor) => normalizeMonstruoIndice(valor),
            (monstruo) => monstruo.Id > 0,
        );
    }

    /**
     * El detalle de los monstruos que pueden ser mascota, para los selectores del familiar, del compañero y de la montura: los
     * ids del índice con `Familiar`, `Companero` o `Montura` (solo los de `tipo`, si se dice) y el `getMonstruo` de cada uno, por nombre. Emite
     * una vez. Un monstruo que no se puede leer se queda fuera; si no se puede leer ninguno, termina con error.
     */
    getMonstruosMascota(tipo?: TipoDeMascota): Observable<MonstruoDetalle[]> {
        const puedeSer = (monstruo: MonstruoIndice) => tipo === 'familiar'
            ? monstruo.Familiar
            : tipo === 'companero' ? monstruo.Companero
                : tipo === 'montura' ? !!monstruo.Montura : monstruo.Familiar || monstruo.Companero || !!monstruo.Montura;
        return this.getMonstruosIndice().pipe(
            take(1),
            switchMap((indice) => {
                const ids = indice.filter(puedeSer).map((monstruo) => monstruo.Id);
                if (ids.length < 1)
                    return of([] as MonstruoDetalle[]);
                return forkJoin(ids.map((id) => this.getMonstruo(id).pipe(
                    take(1),
                    catchError(() => of(null)),
                ))).pipe(map((monstruos) => {
                    const leidos = monstruos.filter((monstruo): monstruo is MonstruoDetalle => !!monstruo && monstruo.Id > 0);
                    if (leidos.length < 1)
                        throw new Error("No se ha podido leer ningún monstruo de las mascotas.");
                    return leidos;
                }));
            }),
        );
    }

    /** El monstruo recién leído de la API (`GET /monstruos/<id>`), sin pasar por la caché: el que se va a modificar. */
    getMonstruoFresco(id: number): Observable<MonstruoDetalle> {
        return this.http.get(`${environment.apiUrl}monstruos/${toInt(id)}`)
            .pipe(map((raw) => normalizeMonstruoDetalle(raw, 1)));
    }

    /**
     * Las plantillas con las que un monstruo es familiar o compañero (`GET /monstruos/plantillas-familiar`: básica,
     * celestial, infernal…), para los niveles de clase de «Insertar/Modificar monstruo».
     */
    getPlantillasFamiliar(): Observable<{ Id: number; Nombre: string; }[]> {
        return this.http.get(`${environment.apiUrl}monstruos/plantillas-familiar`).pipe(
            map((raw) => idNombres(raw)),
        );
    }

    /** `POST /monstruos/add`. Las cachés las rehace el backend. */
    async crearMonstruo(payload: MonstruoCreateRequest): Promise<MonstruoMutacionResponse> {
        try {
            const headers = await this.cabeceras();
            const response = await firstValueFrom(this.http.post(`${environment.apiUrl}monstruos/add`, payload, { headers }));
            return this.leerMutacion(response, "Monstruo creado");
        } catch (error: unknown) {
            throw errorDeCatalogo(error, "crear", MONSTRUO);
        }
    }

    /**
     * `PUT /monstruos/<id>`: el mismo cuerpo que el alta, que **reemplaza el monstruo entero** (lo que no venga queda
     * vacío), así que se manda siempre el formulario completo.
     */
    async actualizarMonstruo(idMonstruo: number, payload: MonstruoCreateRequest): Promise<MonstruoMutacionResponse> {
        try {
            const headers = await this.cabeceras();
            const response = await firstValueFrom(this.http.put(`${environment.apiUrl}monstruos/${toInt(idMonstruo)}`, payload, { headers }));
            return this.leerMutacion(response, "Monstruo actualizado");
        } catch (error: unknown) {
            throw errorDeCatalogo(error, "actualizar", MONSTRUO);
        }
    }

    private cabeceras(): Promise<{ Authorization: string }> {
        return cabeceraApiConFirebase(this.auth, () => new Error("Debes iniciar sesión para gestionar monstruos"));
    }

    private leerMutacion(response: any, mensajePorDefecto: string): MonstruoMutacionResponse {
        const { message, id } = leerRespuestaDeEscritura(response, 'idMonstruo', mensajePorDefecto);
        return {
            message,
            idMonstruo: id,
            monstruo: response?.monstruo ? normalizeMonstruoDetalle(response.monstruo, 1) : null,
            licantropos: leerLicantropos(response?.licantropos),
        };
    }

    getFamiliar(idFamiliar: number): Observable<FamiliarMonstruoDetalle> {
        return cacheRtdbOApi({
            escuchar: escucharRtdb(this.db, this.firebaseContextSvc, `Familiares/${idFamiliar}`),
            desdeCache: (snapshot) => normalizeFamiliarMonstruoDetalle(snapshot.val(), 1),
            pedir: () => this.http.get(`${environment.apiUrl}familiares/${idFamiliar}`),
            desdeApi: (raw) => normalizeFamiliarMonstruoDetalle(raw, 1),
            avisos: {
                noEncontrado: { titulo: "Familiar no encontrado", texto: `No existe el familiar con id ${idFamiliar}` },
                error: "Error al obtener el familiar",
            },
        });
    }

    getFamiliares(): Observable<FamiliarMonstruoDetalle[]> {
        return listaRtdb(
            escucharRtdb(this.db, this.firebaseContextSvc, "Familiares"),
            (valor) => normalizeFamiliarMonstruoDetalle(valor, 1),
            (familiar) => familiar.Id_familiar > 0,
        );
    }

    getCompanero(idCompanero: number): Observable<CompaneroMonstruoDetalle> {
        return cacheRtdbOApi({
            escuchar: escucharRtdb(this.db, this.firebaseContextSvc, `Companeros/${idCompanero}`),
            desdeCache: (snapshot) => normalizeCompaneroMonstruoDetalle(snapshot.val(), 1),
            pedir: () => this.http.get(`${environment.apiUrl}companeros/${idCompanero}`),
            desdeApi: (raw) => normalizeCompaneroMonstruoDetalle(raw, 1),
            avisos: {
                noEncontrado: { titulo: "Compañero animal no encontrado", texto: `No existe el compañero animal con id ${idCompanero}` },
                error: "Error al obtener el compañero animal",
            },
        });
    }

    getCompaneros(): Observable<CompaneroMonstruoDetalle[]> {
        return listaRtdb(
            escucharRtdb(this.db, this.firebaseContextSvc, "Companeros"),
            (valor) => normalizeCompaneroMonstruoDetalle(valor, 1),
            (companero) => companero.Id_companero > 0,
        );
    }

    /**
     * La tabla del compañero animal y lo que da cada nivel (Manual del jugador, pág. 36): la caché `CompanerosProgresion`
     * o, si no está o le falta la tabla, `GET /companeros/progresion`.
     */
    getCompanerosProgresion(): Observable<CompaneroProgresion> {
        return cacheRtdbOApi({
            escuchar: escucharRtdb(this.db, this.firebaseContextSvc, "CompanerosProgresion"),
            desdeCache: (snapshot) => leerCompaneroProgresion(snapshot.val()),
            cacheIncompleta: (progresion) => progresion.Bonos.length < 1,
            pedir: () => this.http.get(`${environment.apiUrl}companeros/progresion`),
            desdeApi: (raw) => leerCompaneroProgresion(raw),
            unaPeticionALaVez: true,
        });
    }

    /**
     * Las tablas del familiar, lo que da cada nivel y lo que sigue cada pseudoplantilla (Manual del jugador, pág. 45;
     * Draconomicon, pág. 141; Guía del DM, pág. 200): la caché `FamiliaresProgresion` o, si no está o le faltan las tablas,
     * `GET /familiares/progresion`.
     */
    /**
     * Las tablas de la montura especial, lo que da cada nivel y las plantillas que dan resistencia a conjuros
     * (`GET /monturas/progresion`, sin caché propia: la web la pide al abrir el paso de la montura; tanda 8i y 8k).
     */
    getMonturasProgresion(): Observable<MonturaProgresion> {
        return this.http.get(`${environment.apiUrl}monturas/progresion`).pipe(map((raw) => leerMonturaProgresion(raw)));
    }

    getFamiliaresProgresion(): Observable<FamiliarProgresion> {
        return cacheRtdbOApi({
            escuchar: escucharRtdb(this.db, this.firebaseContextSvc, "FamiliaresProgresion"),
            desdeCache: (snapshot) => leerFamiliarProgresion(snapshot.val()),
            cacheIncompleta: (progresion) => progresion.Tablas.length < 1,
            pedir: () => this.http.get(`${environment.apiUrl}familiares/progresion`),
            desdeApi: (raw) => leerFamiliarProgresion(raw),
            unaPeticionALaVez: true,
        });
    }

}

/** `licantropos` de la respuesta del alta y la edición, con las listas siempre presentes; `null` si no viene. */
export function leerLicantropos(raw: any): LicantroposDelMonstruo | null {
    if (!raw || typeof raw !== 'object')
        return null;
    const lista = (valor: any) => Array.isArray(valor) ? valor : [];
    const referencia = (item: any) => ({ Id: toInt(item?.Id), Nombre: `${item?.Nombre ?? ''}` });
    return {
        Generadas: lista(raw.Generadas).map((item: any) => ({
            ...referencia(item),
            Nacimiento: item?.Nacimiento === true,
            Accion: item?.Accion === 'regenerada' || item?.Accion === 'enlazada' ? item.Accion : 'creada',
        })),
        Retiradas: lista(raw.Retiradas).map(referencia),
        Desenlazadas: lista(raw.Desenlazadas).map(referencia),
        Avisos: lista(raw.Avisos).map((item: any) => ({ code: `${item?.code ?? ''}`, message: `${item?.message ?? ''}` })),
    };
}
