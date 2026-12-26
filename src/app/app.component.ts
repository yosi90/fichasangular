import { Component, HostListener, Inject, OnDestroy, OnInit, Optional } from '@angular/core';
import { Observable, Subject, fromEvent, takeUntil } from 'rxjs';
import Swal from 'sweetalert2';
import { CampaignRealtimeSyncService } from './services/campaign-realtime-sync.service';
import { CampaignSpacesBridgeService } from './services/campaign-spaces-bridge.service';
import { PAGINA_INCRUSTADA, PaginaIncrustada } from './services/creador-en-campana/pagina-incrustada';
import { ChatFloatingService } from './services/chat-floating.service';
import { FirebaseSessionBridgeService } from './services/firebase-session-bridge.service';
import { PlatformSessionService } from './services/platform-session.service';
import { toUserFacingErrorMessage } from './services/utils/user-facing-error.util';
import { compararTexto } from 'src/app/services/utils/orden-texto';
import { BuscadorGlobalVentanaService } from './components/shared/buscador-global/buscador-global.component';
import { BienvenidaTemaService } from './services/tema-web/bienvenida-tema.service';
import { opcionesDeVentanaSwal } from './services/utils/ventanas-swal';

@Component({
    selector: 'app-root',
    templateUrl: './app.component.html',
    styleUrls: ['./app.component.sass'],
    standalone: false
})
export class AppComponent implements OnInit, OnDestroy {
    private static swalConfigurado = false;
    private readonly destroy$ = new Subject<void>();
    height: number = typeof window !== 'undefined' ? window.innerHeight : 0;
    width: number = typeof window !== 'undefined' ? window.innerWidth : 0;
    resize$: Observable<Event> = fromEvent(window, 'resize');

    constructor(
        private campaignRealtimeSyncSvc: CampaignRealtimeSyncService,
        private platformSessionSvc: PlatformSessionService,
        private firebaseSessionBridgeSvc: FirebaseSessionBridgeService,
        private chatFloatingSvc: ChatFloatingService,
        private campaignSpacesBridgeSvc: CampaignSpacesBridgeService,
        private buscadorGlobal: BuscadorGlobalVentanaService,
        // Al construirse pinta el tema (`TemaWebService`, `data-tema` en `<html>`) antes de la primera vista.
        private bienvenidaTema: BienvenidaTemaService,
        @Optional() @Inject(PAGINA_INCRUSTADA) pagina: PaginaIncrustada | null = null,
    ) {
        this.incrustada = !!pagina;
    }

    /** Se sirve solo el creador, dentro de otra web (docs/publica/CREADOR_INCRUSTADO.md). */
    readonly incrustada: boolean;

    /** La búsqueda global, desde cualquier pantalla: Ctrl+K (⌘K en Mac) la abre y la cierra. */
    @HostListener('document:keydown', ['$event'])
    alPulsarTecla(evento: KeyboardEvent): void {
        if (!this.incrustada && (evento.ctrlKey || evento.metaKey) && !evento.altKey && !evento.shiftKey && evento.key?.toLowerCase() === 'k') {
            evento.preventDefault();
            this.buscadorGlobal.alternar();
        }
    }

    async ngOnInit(): Promise<void> {
        this.configurarSwalGlobal();
        this.firebaseSessionBridgeSvc.iniciar();
        this.platformSessionSvc.iniciar();
        this.campaignRealtimeSyncSvc.init();
        if (!this.incrustada) {
            this.bienvenidaTema.iniciar();
            this.chatFloatingSvc.init();
            this.campaignSpacesBridgeSvc.init();
        }
        this.resize$
            .pipe(takeUntil(this.destroy$))
            .subscribe(() => {
                this.height = window.innerHeight;
                this.width = window.innerWidth;
            });
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
    }

    get isDesktopLayout(): boolean {
        return ChatFloatingService.esEscritorio(this.width, this.height);
    }

    private configurarSwalGlobal(): void {
        if (AppComponent.swalConfigurado)
            return;

        // Todas las ventanas de SweetAlert2 pasan por aquí: lo común (la clase del tema, el orden de los botones; ver
        // `opcionesDeVentanaSwal`) y el texto saneado para la persona.
        const originalFire = (Swal.fire as any).bind(Swal);

        (Swal as any).fire = ((...args: any[]) => {
            const normalizedArgs = args;

            if (normalizedArgs.length === 0)
                return originalFire(opcionesDeVentanaSwal());

            if (normalizedArgs.length === 1 && normalizedArgs[0] && typeof normalizedArgs[0] === 'object' && !Array.isArray(normalizedArgs[0])) {
                const options = normalizedArgs[0];
                return originalFire(opcionesDeVentanaSwal({
                    ...options,
                    text: this.sanitizeSwalText(options?.text, options?.title, options?.icon),
                }));
            }

            if (normalizedArgs.length <= 3) {
                const [title, text, icon] = normalizedArgs;
                return originalFire(opcionesDeVentanaSwal({
                    title,
                    text: this.sanitizeSwalText(text, title, icon),
                    icon,
                }));
            }

            return originalFire(...normalizedArgs);
        }) as typeof Swal.fire;

        AppComponent.swalConfigurado = true;
    }

    private sanitizeSwalText(rawText: any, title: any, icon: any): string | undefined {
        const text = `${rawText ?? ''}`.trim();
        if (text.length < 1)
            return undefined;

        const fallback = this.resolveSwalFallback(title, icon);
        return toUserFacingErrorMessage(text, fallback);
    }

    private resolveSwalFallback(title: any, icon: any): string {
        const normalizedTitle = `${title ?? ''}`.trim();
        const normalizedIcon = `${icon ?? ''}`.trim().toLowerCase();
        const genericTitle = normalizedTitle.length < 1
            || compararTexto(normalizedTitle, 'error') === 0
            || compararTexto(normalizedTitle, 'warning') === 0
            || compararTexto(normalizedTitle, 'aviso') === 0;

        if (!genericTitle)
            return normalizedTitle.endsWith('.') ? normalizedTitle : `${normalizedTitle}.`;
        if (normalizedIcon === 'success')
            return 'Acción completada.';
        if (normalizedIcon === 'info')
            return 'Hay un aviso para revisar.';
        return 'No se pudo completar la acción.';
    }
}

