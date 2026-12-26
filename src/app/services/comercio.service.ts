import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Auth } from '@angular/fire/auth';
import { Observable, distinctUntilChanged, firstValueFrom, skip } from 'rxjs';
import {
    CambiosPoblacionDto, ConsultaConjuro, ConsultaEncargo, ConsultaVentas, CrearPoblacionDto, Encargo, EncargosCampana, FiltrosMercancia,
    OpcionesPoblacion, PaginaMercancia, PasoDelTiempo, PedidoEncargo, PiezaMaldita, PoblacionDetalle, PoblacionesCampana, VistaPoblacion,
} from 'src/app/interfaces/comercio';
import { environment } from 'src/environments/environment';
import { CampanaService } from './campana.service';
import {
    leerConsultaConjuro, leerConsultaEncargo, leerConsultaVentas, leerEncargo, leerEncargosCampana, leerMalditos, leerMercancia, leerOpciones,
    leerPasoDelTiempo, leerPoblacion, leerPoblaciones,
} from './utils/comercio-mapper';
import { errorDePerfil } from './utils/error-api';
import { cabeceraApiConFirebase } from './platform-session.service';
import { toArray } from './utils/normalizacion';

/**
 * Las poblaciones de una campaña, sus tiendas, lo que compran, los encargos y el paso de los días (contrato:
 * `docs/publica/POBLACIONES_FRONT.md`). Lo que un personaje compra, vende o encarga se guarda en su sesión
 * (`SesionesService`); aquí se pregunta antes. Los errores, como `ProfileApiError`, con su `code` y su `field`.
 */
@Injectable({ providedIn: 'root' })
export class ComercioService {
    constructor(private auth: Auth, private http: HttpClient, private campanaSvc: CampanaService) { }

    async opciones(): Promise<OpcionesPoblacion> {
        return leerOpciones(await this.pedir('GET', 'campanas/poblaciones/opciones', 'No se ha podido leer lo que se puede pedir.'));
    }

    async poblaciones(idCampana: number): Promise<PoblacionesCampana> {
        return leerPoblaciones(await this.pedir('GET', `campanas/${idCampana}/poblaciones`, 'No se han podido leer las poblaciones.'));
    }

    async crear(idCampana: number, pedido: CrearPoblacionDto): Promise<PoblacionDetalle> {
        return leerPoblacion(await this.pedir('POST', `campanas/${idCampana}/poblaciones`, 'No se ha podido crear la población.', pedido));
    }

    async poblacion(idCampana: number, id: number, vista: VistaPoblacion = 'master'): Promise<PoblacionDetalle> {
        return leerPoblacion(await this.pedir('GET', this.ruta(idCampana, id), 'No se ha podido leer la población.', undefined,
            vista === 'jugador' ? { vista } : {}));
    }

    async cambiar(idCampana: number, id: number, cambios: CambiosPoblacionDto): Promise<PoblacionDetalle> {
        return leerPoblacion(await this.pedir('PATCH', this.ruta(idCampana, id), 'No se ha podido cambiar la población.', cambios));
    }

    async borrar(idCampana: number, id: number): Promise<void> {
        await this.pedir('DELETE', this.ruta(idCampana, id), 'No se ha podido borrar la población.');
    }

    async mercancia(idCampana: number, id: number, filtros: FiltrosMercancia = {}): Promise<PaginaMercancia> {
        return leerMercancia(await this.pedir('GET', `${this.ruta(idCampana, id)}/mercancia`, 'No se ha podido leer lo que hay en las tiendas.',
            undefined, { ...filtros, vista: filtros.vista === 'jugador' ? 'jugador' : null, nuevas: filtros.nuevas || null }));
    }

    async conjuro(idCampana: number, id: number, idConjuro: number, nivelLanzador?: number | null): Promise<ConsultaConjuro> {
        return leerConsultaConjuro(await this.pedir('POST', `${this.ruta(idCampana, id)}/conjuro`, 'No se ha podido preguntar por el conjuro.',
            { idConjuro, ...(nivelLanzador ? { nivelLanzador } : {}) }));
    }

    /** Pasan los días en toda la campaña: se renuevan sus tiendas y avanzan los encargos. */
    async pasarDias(idCampana: number, dias: number): Promise<PasoDelTiempo> {
        return leerPasoDelTiempo(await this.pedir('POST', `campanas/${idCampana}/tiempo`, 'No se han podido pasar los días.', { dias }));
    }

    async encargosDeCampana(idCampana: number): Promise<EncargosCampana> {
        return leerEncargosCampana(await this.pedir('GET', `campanas/${idCampana}/encargos`, 'No se han podido leer los encargos.'));
    }

    async malditos(idCampana: number): Promise<PiezaMaldita[]> {
        return leerMalditos(await this.pedir('GET', `campanas/${idCampana}/malditos`, 'No se han podido leer las piezas malditas.'));
    }

    async descubrirMaldita(idCampana: number, idPersonajeEquipo: number): Promise<void> {
        await this.pedir('POST', `campanas/${idCampana}/malditos/${idPersonajeEquipo}/descubrir`, 'No se ha podido descubrir la pieza.');
    }

    // Lo de un personaje

    async encargosDe(idPersonaje: number): Promise<Encargo[]> {
        const respuesta = await this.pedir('GET', `personajes/${idPersonaje}/encargos`, 'No se han podido leer sus encargos.');
        return toArray(respuesta?.encargos).map(leerEncargo);
    }

    async consultarEncargo(idPersonaje: number, pedido: PedidoEncargo): Promise<ConsultaEncargo> {
        return leerConsultaEncargo(await this.pedir('POST', `personajes/${idPersonaje}/encargos/consulta`, 'No se ha podido preguntar por la pieza.', pedido));
    }

    /** Lo que le dan por lo que lleva; las de `piezas`, en su orden, se reparten el dinero que hay. */
    async consultarVentas(idPersonaje: number, idPoblacion: number | null,
        piezas: { idPersonajeEquipo: number; cantidad: number; }[] = []): Promise<ConsultaVentas> {
        return leerConsultaVentas(await this.pedir('POST', `personajes/${idPersonaje}/ventas/consulta`, 'No se ha podido preguntar lo que le dan.',
            { ...(idPoblacion ? { idPoblacion } : {}), ...(piezas.length > 0 ? { piezas } : {}) }));
    }

    /**
     * Avisa cada vez que cambia algo del comercio de la campaña que esta cuenta ve (`comercioRevision` de sus campañas): una
     * población, dónde está el grupo o el día. La primera lectura no avisa.
     */
    cambios$(idCampana: number): Observable<string | null> {
        return new Observable<string | null>((observador) => this.campanaSvc.watchCampaignSummaries((campanas) => {
            const campana = campanas.find((c) => c.id === idCampana);
            if (campana)
                observador.next(campana.comercioRevision ?? null);
        }, () => undefined)).pipe(distinctUntilChanged(), skip(1));
    }

    private ruta(idCampana: number, id: number): string {
        return `campanas/${idCampana}/poblaciones/${id}`;
    }

    private async pedir(metodo: 'GET' | 'POST' | 'PATCH' | 'DELETE', ruta: string, porDefecto: string, cuerpo?: unknown,
        parametros: Record<string, unknown> = {}): Promise<any> {
        try {
            const headers = new HttpHeaders(await cabeceraApiConFirebase(this.auth));
            const params = Object.entries(parametros).reduce((todos, [clave, valor]) =>
                valor === null || valor === undefined || valor === '' ? todos : todos.set(clave, `${valor}`), new HttpParams());
            return await firstValueFrom(this.http.request<any>(metodo, `${environment.apiUrl}${ruta}`,
                { headers, params, ...(cuerpo !== undefined ? { body: cuerpo } : {}) }));
        } catch (error) {
            throw errorDePerfil(error, porDefecto);
        }
    }
}
