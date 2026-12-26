import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Auth } from '@angular/fire/auth';
import { firstValueFrom } from 'rxjs';
import { cabeceraApiConFirebase } from '../platform-session.service';
import { errorDePerfil } from './error-api';

export interface OpcionesPeticion {
    cuerpo?: unknown;
    /** Los nulos y los vacíos no se mandan. */
    parametros?: Record<string, unknown>;
}

/** Una petición a la API con la cuenta de quien la hace; si falla, un `ProfileApiError` con su `code`, su `field` y su mensaje. */
export async function pedirALaApi<T>(http: HttpClient, auth: Auth, metodo: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE', url: string,
    porDefecto: string, { cuerpo, parametros = {} }: OpcionesPeticion = {}): Promise<T> {
    try {
        const headers = new HttpHeaders(await cabeceraApiConFirebase(auth));
        const params = Object.entries(parametros).reduce((todos, [clave, valor]) =>
            valor === null || valor === undefined || valor === '' ? todos : todos.set(clave, `${valor}`), new HttpParams());
        return await firstValueFrom(http.request<T>(metodo, url, { headers, params, ...(cuerpo !== undefined ? { body: cuerpo } : {}) }));
    } catch (error) {
        throw errorDePerfil(error, porDefecto);
    }
}
