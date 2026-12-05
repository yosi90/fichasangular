import { HttpClient } from "@angular/common/http";
import { Injectable } from "@angular/core";
import { Database } from "@angular/fire/database";
import { Observable } from "rxjs";
import { EnemigoPredilectoDetalle } from "../interfaces/enemigo-predilecto-detalle";
import { FirebaseInjectionContextService } from "./firebase-injection-context.service";
import { toArray, toBoolean, toNumber, toText } from 'src/app/services/utils/normalizacion';
import { PASO_DE_ENEMIGO } from 'src/app/services/utils/enemigos-predilectos';
import { escucharRtdb, listaRtdb } from './catalogo-api';

export function normalizeEnemigoPredilecto(raw: any): EnemigoPredilectoDetalle {
    return {
        Id: toNumber(raw?.Id),
        Nombre: toText(raw?.Nombre),
        Solo_con_aptitud: toBoolean(raw?.Solo_con_aptitud),
        Aptitudes: toArray(raw?.Aptitudes)
            .map((a: any) => ({ Id: toNumber(a?.Id), Nombre: toText(a?.Nombre), Paso: toNumber(a?.Paso) || PASO_DE_ENEMIGO }))
            .filter((a: { Id: number; }) => a.Id > 0),
    };
}

@Injectable({
    providedIn: "root"
})
export class EnemigoPredilectoService {

    constructor(
        private db: Database,
        private http: HttpClient,
        private firebaseContextSvc: FirebaseInjectionContextService,
    ) { }

    getEnemigosPredilectos(): Observable<EnemigoPredilectoDetalle[]> {
        return listaRtdb(
            escucharRtdb(this.db, this.firebaseContextSvc, "EnemigosPredilectos"),
            (valor) => normalizeEnemigoPredilecto(valor),
            (enemigo) => enemigo.Id > 0 && enemigo.Nombre.trim().length > 0,
        );
    }

}
