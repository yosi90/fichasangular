import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from 'src/environments/environment';
import { LineaDeSangreCatalogo } from '../interfaces/linea-de-sangre';
import { normalizarCatalogoDeLineas } from './utils/linea-de-sangre-mapper';
import { porNombre } from './utils/orden-texto';

/**
 * Las líneas de sangre (`GET /lineas-de-sangre`). Sin caché en la RTDB: se piden cuando hacen falta (su listado, la creación
 * y la búsqueda). El rasgo entero de una, con su progresión, es `RacialService.getRacial`.
 */
@Injectable({ providedIn: 'root' })
export class LineaDeSangreService {
    constructor(private http: HttpClient) { }

    getLineas(): Observable<LineaDeSangreCatalogo[]> {
        return this.http.get(`${environment.apiUrl}lineas-de-sangre`)
            .pipe(map((raw) => normalizarCatalogoDeLineas(raw).sort(porNombre)));
    }
}
