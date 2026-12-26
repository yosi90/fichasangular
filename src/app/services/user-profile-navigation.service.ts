import { Injectable } from '@angular/core';
import { Observable, Subject } from 'rxjs';
import {
    SocialHubOpenRequest,
    SocialHubSectionId,
    UserPrivateProfileOpenRequest,
    UserPrivateProfileSectionId,
    UserPublicProfileTab
} from '../interfaces/user-account';
import { AyudaSolicitud, SeccionAyuda, esSeccionAyuda } from '../interfaces/ayuda';
import { VISTA_NUEVO_PERSONAJE } from './creador-en-campana/pagina-incrustada';
import { toPositiveInt } from './utils/normalizacion';
import { PlatformSessionService } from './platform-session.service';

@Injectable({
    providedIn: 'root'
})
export class UserProfileNavigationService {
    private readonly privateProfileSubject = new Subject<UserPrivateProfileOpenRequest>();
    private readonly publicProfileSubject = new Subject<UserPublicProfileTab>();
    private readonly socialSubject = new Subject<SocialHubOpenRequest>();
    private readonly ayudaSubject = new Subject<AyudaSolicitud>();
    private readonly nuevoPersonajeSubject = new Subject<number | null>();

    readonly privateProfileOpen$: Observable<UserPrivateProfileOpenRequest> = this.privateProfileSubject.asObservable();
    readonly publicProfileOpen$: Observable<UserPublicProfileTab> = this.publicProfileSubject.asObservable();
    readonly socialOpen$: Observable<SocialHubOpenRequest> = this.socialSubject.asObservable();
    readonly ayudaOpen$: Observable<AyudaSolicitud> = this.ayudaSubject.asObservable();
    /** Crear un personaje en una campaña (su id; `null`, el del enlace no vale). */
    readonly nuevoPersonajeEnCampana$: Observable<number | null> = this.nuevoPersonajeSubject.asObservable();

    constructor(private platformSessionSvc: PlatformSessionService) { }

    openPrivateProfile(request?: UserPrivateProfileOpenRequest | UserPrivateProfileSectionId): void {
        if (typeof request === 'string' || !request) {
            this.privateProfileSubject.next({
                section: request ?? 'resumen',
                requestId: Date.now(),
            });
            return;
        }

        this.privateProfileSubject.next({
            section: request.section ?? 'resumen',
            requestId: Number(request.requestId) > 0 ? Number(request.requestId) : Date.now(),
            campaignId: Number(request.campaignId) > 0 ? Number(request.campaignId) : null,
        });
    }

    openPublicProfile(payload: UserPublicProfileTab): void {
        this.publicProfileSubject.next(payload);
    }

    openSocial(request?: SocialHubOpenRequest | SocialHubSectionId): void {
        if (typeof request === 'string') {
            this.socialSubject.next({
                section: request,
                requestId: Date.now(),
            });
            return;
        }

        this.socialSubject.next({
            section: request?.section ?? 'resumen',
            campaignId: Number(request?.campaignId) > 0 ? Number(request?.campaignId) : null,
            requestId: Number(request?.requestId) > 0 ? Number(request?.requestId) : Date.now(),
        });
    }

    /** La moderación de la cuenta (avisos, limitaciones y alegaciones) está en la web social de Yosiftware. */
    openAccountRestriction(): void {
        window.open(this.platformSessionSvc.urlSocial('moderacion'), '_blank', 'noopener');
    }

    /** La Ayuda, una sola pestaña, abierta en una sección (Primeros pasos, si no se dice) y, si se pide, en un apartado. */
    openAyuda(seccion: SeccionAyuda = 'primeros-pasos', apartado: string | null = null): void {
        this.ayudaSubject.next({ seccion, id: Date.now(), apartado });
    }

    /** Errores y propuestas: el formulario de la plataforma, sobre la web (ecosistema-kit/ACCESO.md). */
    openFeedbackBug(): void {
        void this.platformSessionSvc.reportar('error').catch(() => undefined);
    }

    openFeedbackFeature(): void {
        void this.platformSessionSvc.reportar('propuesta').catch(() => undefined);
    }

    /**
     * Las vistas que se abren sin sesión: crear un personaje en una campaña (`?vista=nuevo-personaje&campana={id}`, que pide
     * entrar ella misma) y la Ayuda (`?vista=ayuda&seccion={sección}#{apartado}`). Su enlace público es la
     * información de privacidad de 3.5 Companion (`?vista=ayuda&seccion=legal#legal-companion`, docs/publica/ANDROID_COMPANION.md).
     */
    esVistaSinSesion(parametros: URLSearchParams): boolean {
        return ['ayuda', VISTA_NUEVO_PERSONAJE].includes(`${parametros.get('vista') ?? ''}`.trim());
    }

    /**
     * Las vistas de Rol de un enlace: las de las notificaciones de Rol en el centro de la plataforma
     * (docs/publica/MIGRACION_PLATAFORMA_FRONT.md), `?vista=campanas&campana={id}` y `?vista=cuenta`, y la Ayuda
     * ([esVistaSinSesion]), con `ancla` (el `#` del enlace) como apartado. Devuelve `true` si el enlace era de una vista de Rol.
     */
    abrirVista(parametros: URLSearchParams, ancla: string = ''): boolean {
        const vista = `${parametros.get('vista') ?? ''}`.trim();
        if (vista === 'ayuda') {
            const seccion = `${parametros.get('seccion') ?? ''}`.trim();
            const apartado = `${ancla ?? ''}`.replace(/^#/, '').trim();
            this.openAyuda(esSeccionAyuda(seccion) ? seccion : 'primeros-pasos', apartado.length > 0 ? apartado : null);
            return true;
        }
        if (vista === VISTA_NUEVO_PERSONAJE) {
            this.nuevoPersonajeSubject.next(toPositiveInt(parametros.get('campana')));
            return true;
        }
        if (vista === 'campanas') {
            const campana = Math.trunc(Number(parametros.get('campana')));
            this.openSocial({
                section: 'campanas',
                campaignId: Number.isFinite(campana) && campana > 0 ? campana : null,
                requestId: Date.now(),
            });
            return true;
        }
        if (vista === 'cuenta') {
            this.openPrivateProfile('resumen');
            return true;
        }
        return false;
    }
}
