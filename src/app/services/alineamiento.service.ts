import { HttpClient } from "@angular/common/http";
import { Injectable } from "@angular/core";
import { Database, Unsubscribe, onValue, ref } from '@angular/fire/database';
import { Observable, tap } from "rxjs";
import { environment } from 'src/environments/environment';
import {
    Alineamiento,
    AlineamientoBasicoCatalogItem,
    AlineamientoCombinacionCatalogItem,
    PreferenciaLeyCatalogItem,
    PreferenciaMoralCatalogItem,
    PrioridadAlineamientoCatalogItem,
} from "../interfaces/alineamiento";
import { FirebaseInjectionContextService } from "./firebase-injection-context.service";
import { toArray, toNumber } from 'src/app/services/utils/normalizacion';
import { basicosInterpretables, registrarAlineamientosBasicos } from 'src/app/services/utils/alineamiento-contrato';
import { cacheRtdbOApi, escucharCatalogo } from './catalogo-api';

@Injectable({
    providedIn: 'root'
})
export class AlineamientoService {

    constructor(
        private db: Database,
        private http: HttpClient,
        private firebaseContextSvc: FirebaseInjectionContextService,
    ) { }

    getAlineamiento(id: number): Observable<Alineamiento> {
        return new Observable((observador) => {
            let unsubscribe: Unsubscribe;

            const onNext = (snapshot: any) => {
                let alineamiento: Alineamiento = {
                    Id: id,
                    Basico: snapshot.child('Basico').val(),
                    Ley: snapshot.child('Ley').val(),
                    Moral: snapshot.child('Moral').val(),
                    Prioridad: snapshot.child('Prioridad').val(),
                    Descripcion: snapshot.child('Descripcion').val(),
                };
                observador.next(alineamiento);
            };

            const onError = (error: any) => {
                observador.error(error);
            };
            unsubscribe = this.firebaseContextSvc.run(() => {
                const dbRef = ref(this.db, `Alineamientos/${id}`);
                return onValue(dbRef, onNext, onError);
            });

            return () => {
                unsubscribe();
            };
        });
    }

    /**
     * Los alineamientos básicos con sus actitudes (caché `alineamientos_basicos`; si no trae el eje y el valor de las
     * actitudes, una de antes de la 4, `GET /alineamientos/basicos`). Cada lectura los registra para las reglas de la web
     * (`registrarAlineamientosBasicos`): el (ley, moral) de cada básico y sus actitudes salen de aquí, no de su id.
     */
    getAlineamientosBasicosCatalogo(): Observable<AlineamientoBasicoCatalogItem[]> {
        return cacheRtdbOApi<AlineamientoBasicoCatalogItem[]>({
            escuchar: escucharCatalogo(this.db, this.firebaseContextSvc, 'AlineamientosCatalogo/Basicos'),
            desdeCache: (snapshot) => this.sortById(toArray(snapshot.val?.())),
            cacheIncompleta: (items) => basicosInterpretables(items) < 1,
            pedir: () => this.http.get<any[]>(`${environment.apiUrl}alineamientos/basicos`),
            desdeApi: (respuesta) => this.sortById(toArray(respuesta)),
            unaPeticionALaVez: true,
        }).pipe(tap((items) => registrarAlineamientosBasicos(items)));
    }

    /**
     * Al arrancar la web (`provideAppInitializer`, sin esperar): registra los alineamientos básicos y los mantiene al día
     * mientras dure la página, para las reglas que los usan fuera de la creación (la ficha, los detalles, las sesiones).
     */
    registrarAlArrancar(): void {
        this.getAlineamientosBasicosCatalogo().subscribe({ error: () => undefined });
    }

    getAlineamientosCombinacionesCatalogo(): Observable<AlineamientoCombinacionCatalogItem[]> {
        return this.watchArrayPath<AlineamientoCombinacionCatalogItem>('AlineamientosCatalogo/Combinaciones');
    }

    getAlineamientosPrioridadesCatalogo(): Observable<PrioridadAlineamientoCatalogItem[]> {
        return this.watchArrayPath<PrioridadAlineamientoCatalogItem>('AlineamientosCatalogo/Prioridades');
    }

    getAlineamientosPreferenciaLeyCatalogo(): Observable<PreferenciaLeyCatalogItem[]> {
        return this.watchArrayPath<PreferenciaLeyCatalogItem>('AlineamientosCatalogo/PreferenciaLey');
    }

    getAlineamientosPreferenciaMoralCatalogo(): Observable<PreferenciaMoralCatalogItem[]> {
        return this.watchArrayPath<PreferenciaMoralCatalogItem>('AlineamientosCatalogo/PreferenciaMoral');
    }

    private watchArrayPath<T>(path: string): Observable<T[]> {
        return new Observable((observador) => {
            let unsubscribe: Unsubscribe;

            const onNext = (snapshot: any) => {
                const items: T[] = [];
                snapshot.forEach((child: any) => {
                    items.push(child.val() as T);
                });
                observador.next(this.sortById(items));
            };

            const onError = (error: any) => {
                observador.error(error);
            };

            unsubscribe = this.firebaseContextSvc.run(() => {
                const dbRef = ref(this.db, path);
                return onValue(dbRef, onNext, onError);
            });
            return () => unsubscribe();
        });
    }

    private sortById<T>(items: T[]): T[] {
        return [...items].sort((a: any, b: any) => toNumber(a?.Id) - toNumber(b?.Id));
    }

}
