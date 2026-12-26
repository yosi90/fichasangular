import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Auth } from '@angular/fire/auth';
import {
    BotinDelGrupo, LoQueSeCoge, LoQueSeDevuelve, PartesIguales, PedidoDeTesoro, RepartoDto, SinIdentificarDeCampana, TesoroTirado,
} from 'src/app/interfaces/botin';
import { environment } from 'src/environments/environment';
import { leerBotin, leerPartesIguales, leerSinIdentificarDeCampana, leerTesoro } from './utils/botin-mapper';
import { toArray, toBoolean, toInt } from './utils/normalizacion';
import { OpcionesPeticion, pedirALaApi } from './utils/peticion-api';

/**
 * El tesoro de un encuentro y el botín del grupo de una campaña (contrato: `docs/publica/POBLACIONES_FRONT.md`, «El tesoro de
 * un encuentro»). Los errores, como `ProfileApiError`. Lo que cambia se nota en `ComercioService.cambios$`.
 */
@Injectable({ providedIn: 'root' })
export class BotinService {
    /** Los envíos de los que no se sabe si llegaron: al repetirlos van con la misma clave, para no repartir dos veces. */
    private readonly sinRespuesta = new Map<string, string>();

    constructor(private auth: Auth, private http: HttpClient) { }

    // El máster: tirarlo y repartirlo

    async tirar(idCampana: number, pedido: PedidoDeTesoro): Promise<TesoroTirado> {
        return leerTesoro(await this.pedir('POST', `campanas/${idCampana}/tesoro`, 'No se ha podido tirar el tesoro.', { cuerpo: pedido }));
    }

    /** Otra cosa de esa categoría (la de un objeto, `gema` o `arte`), para ponerla en lugar de la que había. */
    async tirarOtra(idCampana: number, categoria: string, malditos: boolean): Promise<Pick<TesoroTirado, 'bienes' | 'objetos'>> {
        return leerTesoro(await this.pedir('POST', `campanas/${idCampana}/tesoro/otra`, 'No se ha podido tirar otra cosa.', { cuerpo: { categoria, malditos } }));
    }

    /** Devuelve el id del reparto, con el que se deshace. */
    async repartir(idCampana: number, reparto: RepartoDto): Promise<number> {
        const respuesta = await this.enviar(`campanas/${idCampana}/tesoro/reparto`, 'No se ha podido repartir el tesoro.', reparto);
        return toInt(respuesta?.idReparto);
    }

    /** Si ese reparto aún se puede deshacer: nadie se ha llevado nada de él. */
    async sePuedeDeshacer(idCampana: number, idReparto: number): Promise<boolean> {
        const respuesta = await this.pedir('GET', `campanas/${idCampana}/repartos`, 'No se han podido leer los repartos.');
        return toArray(respuesta?.repartos).some((r: any) => toInt(r?.id) === idReparto && toBoolean(r?.deshacible));
    }

    async deshacer(idCampana: number, idReparto: number): Promise<void> {
        await this.pedir('POST', `campanas/${idCampana}/repartos/${idReparto}/deshacer`, 'No se ha podido deshacer.');
    }

    // El botín

    async botin(idCampana: number): Promise<BotinDelGrupo> {
        return leerBotin(await this.pedir('GET', `campanas/${idCampana}/fondo`, 'No se ha podido leer el botín del grupo.'));
    }

    async coger(idCampana: number, idPersonaje: number, que: LoQueSeCoge): Promise<void> {
        await this.enviar(`campanas/${idCampana}/fondo/coger`, 'No se ha podido coger.', { idPersonaje, ...que });
    }

    async devolver(idCampana: number, idPersonaje: number, que: LoQueSeDevuelve): Promise<void> {
        await this.enviar(`campanas/${idCampana}/fondo/devolver`, 'No se ha podido devolver.', { idPersonaje, ...que });
    }

    /** El máster se lo quita a un personaje: para otro (`a`) o, con `null`, para nadie. */
    async corregir(idCampana: number, idPersonaje: number, a: number | null, que: LoQueSeDevuelve): Promise<void> {
        await this.enviar(`campanas/${idCampana}/fondo/corregir`, 'No se ha podido cambiar quién lo tiene.', { idPersonaje, a, ...que });
    }

    /** Lo que se llevaría cada personaje, sin repartir nada. */
    async partesIguales(idCampana: number): Promise<PartesIguales> {
        return leerPartesIguales(await this.pedir('GET', `campanas/${idCampana}/fondo/partes-iguales`, 'No se ha podido calcular lo de cada uno.'));
    }

    /** Lo reparte entre todos; `po`, las que se han visto: si ya no son esas, no se reparte nada. */
    async repartirAPartesIguales(idCampana: number, po: number): Promise<void> {
        await this.enviar(`campanas/${idCampana}/fondo/partes-iguales`, 'No se ha podido repartir.', { po });
    }

    async cambiarDinero(idCampana: number, po: number): Promise<void> {
        await this.pedir('PATCH', `campanas/${idCampana}/fondo`, 'No se ha podido cambiar el dinero.', { cuerpo: { po } });
    }

    async quitarDelBotin(idCampana: number, id: number): Promise<void> {
        await this.pedir('DELETE', `campanas/${idCampana}/fondo/objetos/${id}`, 'No se ha podido quitar.');
    }

    // Lo que nadie ha identificado, en el botín o de un personaje: el mismo id

    /** Lo que llevan los personajes: a quien juega, solo lo de los suyos. */
    async sinIdentificar(idCampana: number): Promise<SinIdentificarDeCampana> {
        return leerSinIdentificarDeCampana(await this.pedir('GET', `campanas/${idCampana}/sin-identificar`, 'No se ha podido leer lo que está sin identificar.'));
    }

    async cambiarLoQueParece(idCampana: number, id: number, parece: string): Promise<void> {
        await this.pedir('PATCH', `campanas/${idCampana}/sin-identificar/${id}`, 'No se ha podido cambiar lo que ven.', { cuerpo: { parece } });
    }

    /** Con `descubrir`, si está maldito, ya se sabe lo que es de verdad. */
    async identificar(idCampana: number, id: number, descubrir: boolean): Promise<void> {
        await this.pedir('POST', `campanas/${idCampana}/sin-identificar/${id}/identificar`, 'No se ha podido identificar.', { cuerpo: descubrir ? { descubrir } : {} });
    }

    private async enviar(ruta: string, porDefecto: string, cuerpo: object): Promise<any> {
        const envio = `${ruta} ${JSON.stringify(cuerpo)}`;
        const clave = this.sinRespuesta.get(envio) ?? crypto.randomUUID();
        this.sinRespuesta.set(envio, clave);
        try {
            const respuesta = await this.pedir('POST', ruta, porDefecto, { cuerpo, cabeceras: { 'Idempotency-Key': clave } });
            this.sinRespuesta.delete(envio);
            return respuesta;
        } catch (error: any) {
            if (error?.status >= 400 && error.status < 500)
                this.sinRespuesta.delete(envio);
            throw error;
        }
    }

    private pedir(metodo: 'GET' | 'POST' | 'PATCH' | 'DELETE', ruta: string, porDefecto: string, opciones: OpcionesPeticion = {}): Promise<any> {
        return pedirALaApi(this.http, this.auth, metodo, `${environment.apiUrl}${ruta}`, porDefecto, opciones);
    }
}
