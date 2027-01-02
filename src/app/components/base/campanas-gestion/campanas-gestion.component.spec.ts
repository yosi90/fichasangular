import { Component, Input, NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { ApiActionGuardService } from 'src/app/services/api-action-guard.service';
import { AppToastService } from 'src/app/services/app-toast.service';
import { CampanaService } from 'src/app/services/campana.service';
import { CampaignRealtimeSyncService } from 'src/app/services/campaign-realtime-sync.service';
import { ChatFloatingService } from 'src/app/services/chat-floating.service';
import { PlatformSpacesService } from 'src/app/services/platform-spaces.service';
import { UserProfileNavigationService } from 'src/app/services/user-profile-navigation.service';
import { UserService } from 'src/app/services/user.service';
import { of, Subject } from 'rxjs';
import { CampanasGestionComponent } from './campanas-gestion.component';
import { CampanasGestionEstado } from './campanas-gestion.estado';
import { ManualesAdmitidosComponent } from './manuales-admitidos.component';
import { ManualService } from 'src/app/services/manual.service';

@Component({ template: '' })
class PanelDePrueba {
    @Input() idCampana = 0;
    @Input() campana = '';
}

describe('CampanasGestionComponent', () => {
    let fixture: ComponentFixture<CampanasGestionComponent>;
    let component: CampanasGestionComponent;
    let estado: CampanasGestionEstado;
    let campanaSvc: jasmine.SpyObj<CampanaService>;

    const detalle = (partial: Record<string, any> = {}) => ({
        campaign: { id: 7, nombre: 'El paso gris', campaignRole: 'master', membershipStatus: 'activo' },
        ownerUid: 'uid-1',
        ownerDisplayName: 'Yosi',
        activeMasterUid: 'uid-1',
        activeMasterDisplayName: 'Yosi',
        espacio: { id: 41, entrada: 'solicitud' as const },
        politicaCreacion: null,
        members: [
            { uid: 'uid-1', displayName: 'Yosi', email: null, campaignRole: 'master', membershipStatus: 'activo', isActive: true },
            { uid: 'uid-2', displayName: 'Brenna', email: null, campaignRole: 'jugador', membershipStatus: 'activo', isActive: true },
            { uid: 'uid-3', displayName: 'Myra', email: null, campaignRole: 'jugador', membershipStatus: 'activo', isActive: true },
        ],
        pendingInvitations: [],
        joinRequests: [],
        pendingTransfer: null,
        includeInactiveMembers: false,
        tramas: [
            { id: 1, nombre: 'La caravana', visibleParaJugadores: true, subtramas: [{ id: 11, nombre: 'El vado', visibleParaJugadores: false }] },
            { id: 2, nombre: 'El traidor', visibleParaJugadores: false, subtramas: [] },
        ],
        ...partial,
    });

    beforeEach(async () => {
        campanaSvc = jasmine.createSpyObj<CampanaService>('CampanaService', ['listProfileCampaigns', 'getCampaignDetail', 'watchCampaignSummaries', 'updateCampaign', 'avisarVista', 'createCampaignSpace']);
        campanaSvc.getCampaignDetail.and.resolveTo(detalle() as any);
        campanaSvc.updateCampaign.and.resolveTo({} as any);
        campanaSvc.watchCampaignSummaries.and.returnValue(() => undefined);

        await TestBed.configureTestingModule({
            declarations: [CampanasGestionComponent, ManualesAdmitidosComponent],
            imports: [FormsModule, MatSlideToggleModule],
            providers: [
                CampanasGestionEstado,
                { provide: ManualService, useValue: { getManuales: () => of([]) } },
                {
                    provide: UserService,
                    useValue: {
                        getCurrentRole: () => 'master',
                        can: () => true,
                        canProceed: () => true,
                        CurrentUserUid: 'uid-1',
                        getAccessRestrictionMessage: () => '',
                        getComplianceErrorMessage: () => '',
                    },
                },
                { provide: CampanaService, useValue: campanaSvc },
                { provide: CampaignRealtimeSyncService, useValue: { events$: new Subject() } },
                { provide: UserProfileNavigationService, useValue: jasmine.createSpyObj('UserProfileNavigationService', ['openSocial']) },
                { provide: AppToastService, useValue: jasmine.createSpyObj('AppToastService', ['showSuccess', 'showError', 'showInfo']) },
                { provide: ApiActionGuardService, useValue: { shouldAllow: () => ({ status: 'allowed' }) } },
                { provide: ChatFloatingService, useValue: jasmine.createSpyObj('ChatFloatingService', ['abrir']) },
                { provide: PlatformSpacesService, useValue: jasmine.createSpyObj('PlatformSpacesService', ['cambiarEntrada']) },
            ],
            schemas: [NO_ERRORS_SCHEMA],
        }).compileComponents();

        estado = TestBed.inject(CampanasGestionEstado);
        estado.uidActual = 'uid-1';
        estado.campaigns = [
            { id: 7, nombre: 'El paso gris', campaignRole: 'master', membershipStatus: 'activo' } as any,
            { id: 8, nombre: 'Tormenta de arena', campaignRole: 'master', membershipStatus: 'activo' } as any,
        ];
        fixture = TestBed.createComponent(CampanasGestionComponent);
        component = fixture.componentInstance;
    });

    const raiz = () => fixture.nativeElement as HTMLElement;
    const textos = (selector: string) => Array.from(raiz().querySelectorAll(selector)).map((n) => (n.textContent ?? '').replace(/\s+/g, ' ').trim());

    async function elegir(id: number): Promise<void> {
        await estado.seleccionarCampana(id);
        fixture.detectChanges();
    }

    it('pinta las campañas como tarjetas, con la elegida marcada, y «Nueva campaña» arriba', async () => {
        await elegir(7);

        expect(textos('.campanas-nueva')[0]).toContain('Nueva campaña');
        expect(textos('.campanas-tarjeta__nombre')).toEqual(['El paso gris', 'Tormenta de arena']);
        const elegidas = raiz().querySelectorAll('.campanas-tarjeta--elegida');
        expect(elegidas.length).toBe(1);
        expect(elegidas[0].getAttribute('aria-pressed')).toBe('true');
        expect(Array.from(raiz().querySelectorAll('.campanas-tarjeta app-icono-rol')).map((i) => i.getAttribute('tipo'))).toEqual(['campana', 'campana']);
        expect(raiz().querySelector('.campanas-cabecera app-icono-rol')?.getAttribute('tipo')).toBe('campana');
    });

    for (const pestana of ['poblaciones', 'tesoros'] as const) it(`«${pestana}» se carga al abrirla, con la campaña elegida`, async () => {
        await elegir(7);
        component.componentesAparte[pestana] = PanelDePrueba;
        component.abrirPestana(pestana);
        await fixture.whenStable();
        expect(component.pestana).toBe(pestana);
        expect(component.entradasAparte).toEqual({ idCampana: 7, campana: 'El paso gris' });
        // La misma referencia mientras no cambie: si no, la lista se volvería a pedir sola.
        expect(component.entradasAparte).toBe(component.entradasAparte);
    });

    it('«grupo» sabe si está archivada y lleva a invitar', async () => {
        await elegir(7);
        component.componentesAparte.grupo = PanelDePrueba;
        component.abrirPestana('grupo');
        await fixture.whenStable();
        expect(component.entradasAparte).toEqual({ idCampana: 7, campana: 'El paso gris', archivada: false, alInvitar: jasmine.any(Function) });
        expect(component.entradasAparte).toBe(component.entradasAparte);
        (component.entradasAparte['alInvitar'] as () => void)();
        await new Promise((sigue) => setTimeout(sigue));
        expect(component.pestana).toBe('jugadores');
    });

    it('al abrir una campaña avisa a la API de que la ha abierto (su última actividad en ella)', async () => {
        await elegir(7);

        expect(campanaSvc.avisarVista).toHaveBeenCalledOnceWith(7);
    });

    it('lleva la cabecera de ficha con la campaña y sus pestañas, con la política abierta al elegirla', async () => {
        await elegir(7);

        expect(textos('.campanas-cabecera__nombre')).toEqual(['El paso gris']);
        expect(component.lineaTipo).toBe('Campaña · Master · 2 jugadores');
        expect(textos('[role="tab"]')).toEqual(['Política de creación', 'Jugadores', 'Grupo', 'Historias', 'Poblaciones', 'Tesoros']);
        expect(raiz().querySelector('#campanas-pestana-politica')!.getAttribute('aria-selected')).toBe('true');
        expect(textos('.campanas-bloque__titulo')).toEqual(['Nombre', 'Entrada', 'Tiradas', 'Contenido', 'Tienda del final de la creación', 'Comprar durante la campaña']);
        expect(raiz().querySelectorAll('mat-slide-toggle').length).toBeGreaterThan(0);
        expect(textos('.campanas-accion')).toContain('Guardar la política');
        expect(textos('.campanas-cabecera__acciones button')).toContain('link Copiar el enlace para pedir entrar');
    });

    it('las clases de monstruo, junto a las demás opciones de «Contenido»: sin dato, sí; el «no» de la API se lee y se guarda', async () => {
        await elegir(7);
        expect(textos('.campanas-fila__etiqueta')).toContain('Clases de monstruo (los muertos vivientes de Libris Mortis)');
        expect(estado.campaignCreatePolicyDraft.permitirClasesDeMonstruo).toBeTrue();

        campanaSvc.getCampaignDetail.and.resolveTo(detalle({ politicaCreacion: { permitirClasesDeMonstruo: false } }) as any);
        await elegir(8);
        expect(estado.campaignCreatePolicyDraft.permitirClasesDeMonstruo).toBeFalse();
        expect((estado as any).buildCampaignPolicyForSave().permitirClasesDeMonstruo).toBeFalse();
        estado.campaignCreatePolicyDraft.permitirClasesDeMonstruo = true;
        expect((estado as any).buildCampaignPolicyForSave().permitirClasesDeMonstruo).toBeTrue();
    });

    it('el reciclaje del Manual del jugador II, con su ayuda: sin dato, sí; el «no» de la API se lee y se guarda', async () => {
        await elegir(7);
        expect(textos('.campanas-fila__etiqueta')).toContain('Reciclaje (Manual del jugador II) help_outline');
        expect(raiz().querySelector('[aria-label="Información sobre el reciclaje"]')).not.toBeNull();
        expect(raiz().querySelector('[aria-label="Permitir reciclar al subir de nivel"]')).not.toBeNull();
        expect(estado.campaignCreatePolicyDraft.permitirReciclaje).toBeTrue();
        expect((estado as any).buildCampaignPolicyForSave().permitirReciclaje).toBeTrue();

        campanaSvc.getCampaignDetail.and.resolveTo(detalle({ politicaCreacion: { permitirReciclaje: false } }) as any);
        await elegir(8);
        expect(estado.campaignCreatePolicyDraft.permitirReciclaje).toBeFalse();
        expect((estado as any).buildCampaignPolicyForSave().permitirReciclaje).toBeFalse();
        estado.campaignCreatePolicyDraft.permitirReciclaje = true;
        expect((estado as any).buildCampaignPolicyForSave().permitirReciclaje).toBeTrue();
    });

    it('las puntuaciones de élite y corrientes (Guía del DM, pág. 169), en «Tiradas»: sin dato, sí; el «no» se lee y se guarda', async () => {
        await elegir(7);
        expect(textos('.campanas-fila__etiqueta')).toContain('Puntuaciones fijas');
        expect(raiz().querySelector('[aria-label="Permitir las puntuaciones fijas: de élite, corrientes y estándar"]')).not.toBeNull();
        expect(estado.campaignCreatePolicyDraft.permitirPuntuacionesFijas).toBeTrue();
        expect((estado as any).buildCampaignPolicyForSave().permitirPuntuacionesFijas).toBeTrue();

        campanaSvc.getCampaignDetail.and.resolveTo(detalle({ politicaCreacion: { permitirPuntuacionesFijas: false } }) as any);
        await elegir(8);
        expect(estado.campaignCreatePolicyDraft.permitirPuntuacionesFijas).toBeFalse();
        expect((estado as any).buildCampaignPolicyForSave().permitirPuntuacionesFijas).toBeFalse();
    });

    it('los niveles épicos (Guía del DM, págs. 206-209), en «Contenido»: sin dato, sí; el «no» se lee y se guarda', async () => {
        await elegir(7);
        expect(textos('.campanas-fila__etiqueta')).toContain('Niveles épicos (más allá de NEP 20)');
        expect(raiz().querySelector('[aria-label="Permitir niveles épicos"]')).not.toBeNull();
        expect(estado.campaignCreatePolicyDraft.permitirNivelesEpicos).toBeTrue();
        expect((estado as any).buildCampaignPolicyForSave().permitirNivelesEpicos).toBeTrue();

        campanaSvc.getCampaignDetail.and.resolveTo(detalle({ politicaCreacion: { permitirNivelesEpicos: false } }) as any);
        await elegir(8);
        expect(estado.campaignCreatePolicyDraft.permitirNivelesEpicos).toBeFalse();
        expect((estado as any).buildCampaignPolicyForSave().permitirNivelesEpicos).toBeFalse();
    });

    it('el NEP y el dinero con los que se empieza y los manuales: sin dato, ninguno; se leen y se guardan', async () => {
        await elegir(7);
        expect(textos('.campanas-fila__etiqueta')).toContain('NEP con el que se empieza');
        expect(textos('.campanas-fila__etiqueta')).toContain('Dinero con el que se empieza (po)');
        expect((estado as any).buildCampaignPolicyForSave())
            .toEqual(jasmine.objectContaining({ manualesAdmitidos: null, nepInicialPersonajeNuevo: null, dineroInicialPersonajeNuevo: null }));

        const suyas = { manualesAdmitidos: [54, 47], nepMaximoPersonajeNuevo: 5, nepInicialPersonajeNuevo: 3, dineroInicialPersonajeNuevo: 0 };
        campanaSvc.getCampaignDetail.and.resolveTo(detalle({ politicaCreacion: suyas }) as any);
        await elegir(8);
        expect((estado as any).buildCampaignPolicyForSave()).toEqual(jasmine.objectContaining(suyas));

        // Se empieza, como mucho, con el NEP máximo.
        estado.campaignCreatePolicyDraft.nepMaximoPersonajeNuevo = 2;
        estado.onCampaignMaxNepBlur();
        expect(estado.campaignCreatePolicyDraft.nepInicialPersonajeNuevo).toBe(2);
    });

    it('las líneas de sangre, en «Contenido»: sin dato, sí; el «no» se lee y se guarda', async () => {
        await elegir(7);
        expect(raiz().querySelector('[aria-label="Permitir líneas de sangre"]')).not.toBeNull();
        expect((estado as any).buildCampaignPolicyForSave().permitirLineasDeSangre).toBeTrue();

        campanaSvc.getCampaignDetail.and.resolveTo(detalle({ politicaCreacion: { permitirLineasDeSangre: false } }) as any);
        await elegir(8);
        expect(estado.campaignCreatePolicyDraft.permitirLineasDeSangre).toBeFalse();
        expect((estado as any).buildCampaignPolicyForSave().permitirCambioDeEspecie).withContext('una API anterior no la manda').toBeFalse();
        estado.campaignCreatePolicyDraft.permitirCambioDeEspecie = true;
        expect((estado as any).buildCampaignPolicyForSave().permitirCambioDeEspecie).toBeTrue();
        expect((estado as any).buildCampaignPolicyForSave().permitirLineasDeSangre).toBeFalse();
    });

    it('las pestañas abren jugadores e historias con las mismas acciones de siempre', async () => {
        await elegir(7);

        component.abrirPestana('jugadores');
        await fixture.whenStable();
        fixture.detectChanges();
        expect(estado.campaignWorkspaceMode).toBe('peopleStories');
        expect(estado.campaignWorkspaceTab).toBe('usuarios');
        expect(component.pestana).toBe('jugadores');
        expect(textos('.campanas-persona__texto strong')).toEqual(['Yosi', 'Brenna', 'Myra']);

        component.abrirPestana('historias');
        await fixture.whenStable();
        fixture.detectChanges();
        expect(component.pestana).toBe('historias');
        expect(textos('.campanas-nodo__texto strong')).toEqual(['La caravana', 'El traidor']);
        const iconos = textos('.campanas-nodo__icono');
        expect(iconos).toEqual(['auto_stories', 'lock', 'lock']);

        component.abrirPestana('politica');
        await fixture.whenStable();
        expect(estado.campaignWorkspaceMode).toBe('config');
    });

    it('se mueve entre pestañas con las flechas', async () => {
        await elegir(7);
        component.componentesAparte.tesoros = PanelDePrueba;
        const abrir = spyOn(component, 'abrirPestana').and.callThrough();

        const tab = raiz().querySelector<HTMLElement>('#campanas-pestana-politica')!;
        tab.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
        expect(abrir).toHaveBeenCalledWith('jugadores');

        tab.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
        expect(abrir).toHaveBeenCalledWith('tesoros');
    });

    describe('en una suya que dirige la aventura', () => {
        const mia = { id: 9, nombre: 'La torre hundida', campaignRole: 'jugador', membershipStatus: 'activo', isOwner: true, propietarioDeAventura: true } as any;
        let espacios: jasmine.SpyObj<PlatformSpacesService>;

        const abrir = async (espacio: unknown): Promise<void> => {
            espacios = TestBed.inject(PlatformSpacesService) as jasmine.SpyObj<PlatformSpacesService>;
            espacios.invitarCorreo = jasmine.createSpy('invitarCorreo').and.resolveTo();
            campanaSvc.getCampaignDetail.and.resolveTo(detalle({
                campaign: mia, tipo: 'aventura', activeMasterUid: null, espacio,
                members: ['uid-1', 'uid-2'].map((uid) => ({ uid, displayName: uid, email: null, campaignRole: 'jugador', membershipStatus: 'activo', isActive: true })),
            }) as any);
            estado.campaigns = [mia, { ...mia, id: 10, propietarioDeAventura: undefined }];
            await elegir(9);
        };

        it('solo se ve su grupo, y no se puede sacar a sí misma', async () => {
            await abrir({ id: 41, entrada: 'invitacion' });
            expect(textos('.campanas-tarjeta__nombre')).toEqual(['La torre hundida']);
            expect(textos('.campanas-pestana')).toEqual(['Jugadores']);
            expect(component.pestana).toBe('jugadores');
            expect(raiz().textContent).toContain('La dirige la aventura');
            expect(raiz().textContent).not.toContain('Traspasar el máster');
            expect(textos('button').filter((b) => b === 'Sacar').length).toBe(1);
            expect(estado.selectedCampaignCanManage).toBeFalse();
        });

        it('sin espacio todavía, lo crea al invitar', async () => {
            await abrir(null);
            campanaSvc.createCampaignSpace.and.resolveTo({ id: 55, entrada: 'invitacion' });
            expect(raiz().textContent).not.toContain('aún no tiene su espacio');
            estado.memberInviteEmailDraft = 'ana@ejemplo.es';
            await estado.invitarPorCorreo();
            expect(campanaSvc.createCampaignSpace).toHaveBeenCalledOnceWith(9);
            expect(espacios.invitarCorreo).toHaveBeenCalledOnceWith(55, 'ana@ejemplo.es');
        });
    });

    it('al crear una campaña no hay pestañas y la acción es «Crear campaña»', () => {
        estado.seleccionarNuevaCampana();
        fixture.detectChanges();

        expect(textos('.campanas-cabecera__nombre')).toEqual(['Nueva campaña']);
        expect(raiz().querySelector('[role="tablist"]')).toBeNull();
        expect(textos('.campanas-accion')).toContain('Crear campaña');
    });

    it('sin campañas dice que aún no diriges ninguna y ofrece crearla', () => {
        estado.campaigns = [];
        fixture.detectChanges();

        expect(raiz().textContent).toContain('Aún no diriges ninguna campaña.');
        expect(textos('.campanas-vacio .campanas-accion')).toEqual(['Nueva campaña']);
    });
});
