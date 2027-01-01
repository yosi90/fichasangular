import { leerCuerpoDeListado, razaConCuerpo } from 'src/app/services/utils/cuerpo';
import { Injectable } from '@angular/core';
import { leerTipoYNivelPersonaje } from '../utils/tipo-personaje';
import { leerCategoriaEdadListado } from '../utils/razas-por-edades';
import { PersonajeSimple } from '../../interfaces/simplificaciones/personaje-simple';
import { Database, onValue, ref } from '@angular/fire/database';
import { Auth, onAuthStateChanged } from '@angular/fire/auth';
import { BehaviorSubject, Observable, firstValueFrom } from 'rxjs';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { environment } from 'src/environments/environment';
import { RazaSimple } from 'src/app/interfaces/simplificaciones/raza-simple';
import { esperarSesionFirebase, FirebaseInjectionContextService } from '../firebase-injection-context.service';
import { PrivateUserFirestoreService } from '../private-user-firestore.service';
import { cabeceraApiConFirebase } from '../platform-session.service';
import { toBoolean, toInt, toNullableText, toNumber } from 'src/app/services/utils/normalizacion';
import { resumenClases } from '../utils/resumen-clases';

@Injectable({
    providedIn: 'root'
})
export class ListaPersonajesService {
    private readonly authReadyPromise: Promise<void>;
    private readonly personajesSubject = new BehaviorSubject<PersonajeSimple[]>([]);
    private personajesLoaded = false;
    private personajesLoadingPromise: Promise<void> | null = null;
    private actorCacheKey = '';
    private loadGeneration = 0;
    private privateCharactersUnsubscribe: (() => void) | null = null;

    constructor(
        private auth: Auth,
        private db: Database,
        private http: HttpClient,
        private firebaseContextSvc: FirebaseInjectionContextService,
        private privateUserFirestoreSvc?: PrivateUserFirestoreService
    ) {
        this.authReadyPromise = esperarSesionFirebase(this.auth, this.firebaseContextSvc);
        this.actorCacheKey = this.buildActorCacheKey(this.auth.currentUser);
        this.subscribeAuthState((user) => {
            const nextActorCacheKey = this.buildActorCacheKey(user);
            if (nextActorCacheKey === this.actorCacheKey)
                return;

            this.actorCacheKey = nextActorCacheKey;
            this.invalidateLoadedPersonajes();
            this.stopPrivateCharactersSubscription();
            this.personajesLoadingPromise = this.reloadPersonajesForCurrentActor();
        });
    }

    async getPersonajes(): Promise<Observable<PersonajeSimple[]>> {
        await this.ensurePersonajesLoaded();
        return this.personajesSubject.asObservable();
    }

    public ceateDataTable() {
        let columns: ({ title: string; columnDef: string; header: string; cell: (pj: PersonajeSimple) => string; } | { title: string; columnDef: string; header: string; cell: (pj: PersonajeSimple) => boolean; })[] = [];
        columns = [
            {
                title: 'Nombre del personaje',
                columnDef: 'expand',
                header: 'Nombre',
                cell: (pj: PersonajeSimple) => `${pj.Nombre}`,
            },
            {
                title: 'Clases y nivel',
                columnDef: 'expand',
                header: 'Clases',
                cell: (pj: PersonajeSimple) => `${pj.Clases}`,
            },
            {
                title: 'Raza del personaje',
                columnDef: 'expand',
                header: 'Raza',
                cell: (pj: PersonajeSimple) => razaConCuerpo(pj.Raza.Nombre, pj.CuerpoListado),
            },
            {
                title: 'Estado de la ficha',
                columnDef: 'expand',
                header: '¿Archivado?',
                cell: (pj: PersonajeSimple) => pj.Archivado,
            },
            {
                title: 'Personalidad del personaje',
                columnDef: 'expandedDetail',
                header: 'Personalidad',
                cell: (pj: PersonajeSimple) => `${pj.Personalidad}`,
            },
            {
                title: 'Contexto del personaje',
                columnDef: 'expandedDetail',
                header: 'Contexto',
                cell: (pj: PersonajeSimple) => `${pj.Contexto}`,
            },
            {
                title: 'Campaña en la que aparece',
                columnDef: 'expandedDetail',
                header: 'Campaña',
                cell: (pj: PersonajeSimple) => `${pj.Campana}`,
            },
            {
                title: 'Trama de la campaña',
                columnDef: 'expandedDetail',
                header: 'Trama',
                cell: (pj: PersonajeSimple) => `${pj.Trama}`,
            },
            {
                title: 'Subtrama de la trama',
                columnDef: 'expandedDetail',
                header: 'Subtrama',
                cell: (pj: PersonajeSimple) => `${pj.Subtrama}`,
            },
        ];
        return columns;
    }

    pjs(headers?: HttpHeaders): Observable<any> {
        const personajes = this.http.get(`${environment.apiUrl}personajes`, headers ? { headers } : undefined);
        return personajes;
    }

    public actualizarVisibilidadEnCache(idPersonaje: number, visible: boolean): void {
        const id = toInt(idPersonaje);
        if (id <= 0 || !this.personajesLoaded)
            return;

        this.personajesSubject.next(
            this.personajesSubject.value.map((personaje) => {
                if (toInt(personaje?.Id) !== id)
                    return personaje;

                return {
                    ...personaje,
                    visible_otros_usuarios: !!visible,
                };
            })
        );
    }

    public actualizarArchivadoEnCache(idPersonaje: number, archivado: boolean): void {
        const id = toInt(idPersonaje);
        if (id <= 0 || !this.personajesLoaded)
            return;

        this.personajesSubject.next(
            this.personajesSubject.value.map((personaje) => {
                if (toInt(personaje?.Id) !== id)
                    return personaje;

                return {
                    ...personaje,
                    Archivado: !!archivado,
                };
            })
        );
    }

    public upsertPersonajeCreadoEnCache(personajeRaw: any): void {
        const personaje = this.mapApiToPersonajeSimple(personajeRaw);
        const id = toInt(personaje?.Id);
        if (id <= 0)
            return;

        this.personajesLoaded = true;
        this.personajesSubject.next(this.mergePersonajes(this.personajesSubject.value, [personaje]));
    }

    private mapApiToPersonajeSimple(element: any): PersonajeSimple {
        const idRegion = Math.max(0, toInt(
            element?.id_region
            ?? element?.idRegion
            ?? element?.Id_region
            ?? element?.Region?.Id
            ?? element?.Region?.id
            ?? element?.region?.Id
            ?? element?.region?.id
        ));
        const nombreRegion = `${element?.Region?.Nombre
            ?? element?.Region?.nombre
            ?? element?.region?.Nombre
            ?? element?.region?.nombre
            ?? ''}`.trim();
        const raza = (element?.r
            ?? element?.ra
            ?? element?.Raza
            ?? element?.raza
            ?? { Id: 0, Nombre: 'Sin raza' }) as RazaSimple;
        const cuerpo = leerCuerpoDeListado(element?.Cuerpo ?? element?.cuerpo);
        // `GET /personajes` da las clases como lista (`clases`); las proyecciones de Firestore y la RTDB, como texto.
        const clases = Array.isArray(element?.clases)
            ? resumenClases(element.clases.map((clase: any) => ({ Nombre: clase?.nombre, Nivel: clase?.nivel })))
            : `${element?.c
                ?? element?.Clases
                ?? ''}`.trim();
        const contexto = `${element?.co
            ?? element?.dh
            ?? element?.Contexto
            ?? element?.Descripcion_historia
            ?? ''}`.trim();
        const personalidad = `${element?.p
            ?? element?.dcp
            ?? element?.Personalidad
            ?? element?.Descripcion_personalidad
            ?? ''}`.trim();
        // Sin campaña, trama, subtrama o región, las copias de Firebase y la API los dan a `null` (o no los traen):
        // quedan vacíos, sin volver a poner «Sin campaña», «Trama base», «Subtrama base» ni «Sin región».
        const campana = this.resolveContextLabel(
            element?.ca
            ?? element?.ncam
            ?? element?.Campaña
            ?? element?.Campana,
            ''
        );
        const trama = this.resolveContextLabel(
            element?.t
            ?? element?.ntr
            ?? element?.Trama,
            ''
        );
        const subtrama = this.resolveContextLabel(
            element?.s
            ?? element?.nst
            ?? element?.Subtrama,
            ''
        );

        return {
            Id: toInt(element?.i ?? element?.Id ?? element?.Id_personaje),
            Nombre: `${element?.n ?? element?.Nombre ?? ''}`.trim(),
            ownerUid: extractOwnerUid(element),
            ownerDisplayName: extractOwnerDisplayName(element),
            campaignId: toNullablePositiveInt(element?.campaignId ?? element?.campaign_id ?? element?.idCampana),
            campaignName: toNullableText(element?.campaignName ?? element?.campaign_name ?? element?.nombreCampana),
            accessReason: normalizeAccessReason(element?.accessReason ?? element?.access_reason),
            visible_otros_usuarios: toBoolean(element?.visible_otros_usuarios),
            Id_region: idRegion,
            Region: {
                Id: idRegion,
                Nombre: nombreRegion,
            },
            Raza: raza,
            ...(cuerpo ? { CuerpoListado: cuerpo } : {}),
            Clases: clases,
            Contexto: contexto,
            Personalidad: personalidad,
            Campana: campana,
            Trama: trama,
            Subtrama: subtrama,
            Archivado: toBoolean(element?.archivado ?? element?.Archivado ?? element?.a),
            oficial: typeof (element?.oficial ?? element?.o) === 'boolean' ? (element?.oficial ?? element?.o) : null,
            ...leerTipoYNivelPersonaje(element),
            categoriaEdad: leerCategoriaEdadListado(element),
        };
    }

    private async buildAuthHeaders(): Promise<HttpHeaders> {
        await this.authReadyPromise;
        return new HttpHeaders(await cabeceraApiConFirebase(this.auth));
    }

    protected subscribeAuthState(handler: (firebaseUser: any) => void): () => void {
        try {
            return this.firebaseContextSvc.run(() => onAuthStateChanged(this.auth, handler));
        } catch {
            return () => undefined;
        }
    }

    private async ensurePersonajesLoaded(): Promise<void> {
        if (this.personajesLoaded)
            return;

        if (!this.personajesLoadingPromise)
            this.personajesLoadingPromise = this.reloadPersonajesForCurrentActor();

        await this.personajesLoadingPromise;
    }

    private invalidateLoadedPersonajes(): void {
        this.loadGeneration += 1;
        this.personajesLoaded = false;
        this.personajesLoadingPromise = null;
    }

    private async reloadPersonajesForCurrentActor(): Promise<void> {
        const requestGeneration = ++this.loadGeneration;
        try {
            const personajes = await this.fetchPersonajesForCurrentActor();
            if (requestGeneration !== this.loadGeneration)
                return;

            this.personajesLoaded = true;
            this.personajesSubject.next([...personajes]);
            if (requestGeneration === this.loadGeneration && this.privateUserFirestoreSvc && this.auth.currentUser)
                this.startPrivateCharactersSubscription();
        } catch {
            if (requestGeneration !== this.loadGeneration)
                return;

            this.personajesLoaded = true;
            this.personajesSubject.next([]);
        } finally {
            if (requestGeneration === this.loadGeneration)
                this.personajesLoadingPromise = null;
        }
    }

    private async fetchPersonajesForCurrentActor(): Promise<PersonajeSimple[]> {
        await this.authReadyPromise;
        if (!this.auth.currentUser)
            return this.readPublicPersonajesFromCache();

        const publicPersonajes = await this.readPublicPersonajesSafely();
        const actorScopedPersonajes = this.privateUserFirestoreSvc
            ? await this.privateUserFirestoreSvc.listCharacters()
            : await this.fetchPersonajesFromApi();

        return this.mergePersonajes(publicPersonajes, actorScopedPersonajes);
    }

    private startPrivateCharactersSubscription(): void {
        if (!this.privateUserFirestoreSvc || !this.auth.currentUser)
            return;

        this.stopPrivateCharactersSubscription();
        this.privateCharactersUnsubscribe = this.privateUserFirestoreSvc.watchCharacters(
            (personajes) => {
                void this.publishMergedAuthenticatedCharacters(personajes);
            },
            () => {
                void this.publishMergedAuthenticatedCharacters([]);
            }
        );
    }

    private stopPrivateCharactersSubscription(): void {
        if (!this.privateCharactersUnsubscribe)
            return;

        this.privateCharactersUnsubscribe();
        this.privateCharactersUnsubscribe = null;
    }

    private async fetchPersonajesFromApi(): Promise<PersonajeSimple[]> {
        const headers = await this.buildAuthHeaders();
        const response = await firstValueFrom(this.pjs(headers));
        return (Array.isArray(response) ? response : Object.values(response ?? {}))
            .map((element: any) => this.mapApiToPersonajeSimple(element));
    }

    private async publishMergedAuthenticatedCharacters(actorScopedPersonajes: PersonajeSimple[]): Promise<void> {
        const publicPersonajes = await this.readPublicPersonajesSafely();
        this.personajesLoaded = true;
        this.personajesSubject.next(this.mergePersonajes(publicPersonajes, actorScopedPersonajes));
    }

    private async readPublicPersonajesSafely(): Promise<PersonajeSimple[]> {
        try {
            return await this.readPublicPersonajesFromCache();
        } catch {
            return [];
        }
    }

    private mergePersonajes(
        publicPersonajes: PersonajeSimple[],
        actorScopedPersonajes: PersonajeSimple[],
    ): PersonajeSimple[] {
        const merged = new Map<number, PersonajeSimple>();

        for (const personaje of publicPersonajes ?? []) {
            const id = toInt(personaje?.Id);
            if (id > 0)
                merged.set(id, personaje);
        }

        for (const personaje of actorScopedPersonajes ?? []) {
            const id = toInt(personaje?.Id);
            if (id > 0)
                merged.set(id, personaje);
        }

        return Array.from(merged.values());
    }

    private async readPublicPersonajesFromCache(): Promise<PersonajeSimple[]> {
        const payload = await this.readCacheSnapshot('listado-personajes');
        if (Array.isArray(payload)) {
            return payload
                .map((element: any, index: number) => {
                    if (!element)
                        return null;
                    const fallbackId = toNumber(element?.Id) > 0
                        ? element.Id
                        : (toNumber(element?.i) > 0 ? element.i : index);
                    return this.mapApiToPersonajeSimple({
                        ...(element as Record<string, any>),
                        Id: fallbackId,
                    });
                })
                .filter((personaje): personaje is PersonajeSimple => !!personaje)
                .filter((personaje) => this.esVisibleParaInvitado(personaje));
        }

        return Object.entries(payload ?? {})
            .map(([id, element]) => this.mapApiToPersonajeSimple({
                ...(element as Record<string, any>),
                Id: toNumber((element as any)?.Id) > 0 ? (element as any).Id : id,
            }))
            .filter((personaje) => this.esVisibleParaInvitado(personaje));
    }

    private async readCacheSnapshot(path: string): Promise<any> {
        return new Promise((resolve, reject) => {
            try {
                this.firebaseContextSvc.run(() => onValue(
                    ref(this.db, path),
                    (snapshot) => resolve(snapshot.val()),
                    reject,
                    { onlyOnce: true }
                ));
            } catch (error) {
                reject(error);
            }
        });
    }

    /** Lo que ve una visita: los personajes públicos, sin archivar y sin campaña (por `campaignId`, no por el nombre). */
    private esVisibleParaInvitado(personaje: PersonajeSimple): boolean {
        return personaje?.visible_otros_usuarios === true
            && personaje?.Archivado !== true
            && (personaje?.campaignId ?? null) === null;
    }

    private resolveContextLabel(value: any, fallback: string): string {
        if (typeof value === 'string') {
            const text = value.trim();
            return text.length > 0 ? text : fallback;
        }

        if (value && typeof value === 'object') {
            const namedValue = `${value?.Nombre ?? value?.nombre ?? value?.Label ?? value?.label ?? ''}`.trim();
            if (namedValue.length > 0)
                return namedValue;
        }

        const text = `${value ?? ''}`.trim();
        return text.length > 0 ? text : fallback;
    }

    private buildActorCacheKey(user: any): string {
        const uid = `${user?.uid ?? ''}`.trim();
        return uid.length > 0 ? `user:${uid}` : 'guest';
    }
}

function toNullablePositiveInt(value: any): number | null {
    const parsed = toInt(value);
    return parsed > 0 ? parsed : null;
}

function extractOwnerUid(value: any): string | null {
    if (!value || typeof value !== 'object')
        return null;

    const text = `${value.ownerUid ?? ''}`.trim();
    return text.length > 0 ? text : null;
}

function extractOwnerDisplayName(value: any): string | null {
    if (!value || typeof value !== 'object')
        return null;

    const text = `${value.ownerDisplayName ?? ''}`.trim();
    return text.length > 0 ? text : null;
}

function normalizeAccessReason(value: any): PersonajeSimple['accessReason'] {
    const normalized = `${value ?? ''}`.trim().toLowerCase();
    if (normalized === 'owner' || normalized === 'campaign_public' || normalized === 'campaign_master')
        return normalized;
    return null;
}
