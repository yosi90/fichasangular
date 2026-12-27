import { of } from 'rxjs';
import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { FICHA_DETALLE_COMPONENTES } from 'src/app/components/detalles/ficha';
import { ListadoEstadoComponent } from 'src/app/components/shared/listado-estado/listado-estado.component';
import { TextoManualComponent } from 'src/app/components/shared/texto-manual/texto-manual.component';
import { CreadorEnCampanaService, FaseCreador } from 'src/app/services/creador-en-campana/creador-en-campana.service';
import { ManualService } from 'src/app/services/manual.service';
import { CREACION_MARCO_COMPONENTES } from '../marco';
import { PuertaCreadorComponent } from './puerta-creador.component';
import { ReglasCampanaComponent } from './reglas-campana.component';

describe('PuertaCreadorComponent', () => {
    let fixture: ComponentFixture<PuertaCreadorComponent>;
    let creador: any;
    const raiz = (): HTMLElement => fixture.nativeElement;
    const texto = (): string => (raiz().textContent ?? '').replace(/\s+/g, ' ').trim();
    const boton = (nombre: string): HTMLButtonElement => Array.from(raiz().querySelectorAll('button')).find((uno) => uno.textContent?.trim() === nombre)!;

    beforeEach(async () => {
        creador = {
            fase: signal<FaseCreador>('reglas'), alias: signal('berto'), ocupado: signal(false), incrustado: true,
            nombreCampana: 'El faro', webQueDirige: 'Crónica',
            detalle: signal({ politicaCreacion: { nepMaximoPersonajeNuevo: 5, permitirLineasDeSangre: false } }),
            personaje: signal({ id: 50, nombre: 'Kael', linea: 'Elfo · Mago 3', enLaCampana: true }), fallo: signal({ nombre: 'Kael' }),
            ...jasmine.createSpyObj('creador', ['empezar', 'cancelar', 'entrar', 'cambiarDeCuenta', 'aceptarInvitacion', 'rechazarInvitacion', 'reintentar', 'crearSinCampana', 'volver']),
        };
        await TestBed.configureTestingModule({
            declarations: [PuertaCreadorComponent, ReglasCampanaComponent, ListadoEstadoComponent, TextoManualComponent, ...CREACION_MARCO_COMPONENTES, ...FICHA_DETALLE_COMPONENTES],
            imports: [MatIconModule, MatTooltipModule],
            providers: [
                { provide: CreadorEnCampanaService, useValue: creador },
                { provide: ManualService, useValue: { getManuales: () => of([{ Id: 54, Nombre: 'Manual del jugador' }, { Id: 39, Nombre: 'Libris Mortis' }]) } },
            ],
        }).compileComponents();
        fixture = TestBed.createComponent(PuertaCreadorComponent);
        fixture.detectChanges();
    });

    it('las reglas y el permiso, sin marcar; sin él no se empieza y se dice', () => {
        expect(raiz().querySelector('dt')?.textContent).toBe('Nivel efectivo (NEP)');
        expect(raiz().querySelector('dd')?.textContent).toBe('5, como mucho');
        expect(texto()).toContain('Líneas de sangre');
        const casilla = raiz().querySelector<HTMLInputElement>('input[type=checkbox]')!;
        expect(casilla.checked).toBeFalse();
        expect(texto()).toContain('Crónica puede apuntar en su ficha');

        boton('Empezar').click();
        fixture.detectChanges();
        expect(creador.empezar).not.toHaveBeenCalled();
        expect(raiz().querySelector('[role=alert]')?.textContent).toContain('Hace falta para jugar en «El faro».');

        casilla.click();
        fixture.detectChanges();
        expect(raiz().querySelector('[role=alert]')).toBeNull();
        boton('Empezar').click();
        expect(creador.empezar).toHaveBeenCalledOnceWith(true);
    });

    it('los manuales que admite, por su nombre; sin límite no salen', async () => {
        expect(texto()).not.toContain('Solo de estos manuales');
        creador.detalle.set({ politicaCreacion: { manualesAdmitidos: [54] } });
        fixture.detectChanges();
        await fixture.whenStable();
        fixture.detectChanges();
        expect(texto()).toMatch(/Solo de estos manuales\s*Manual del jugador/);
        expect(texto()).not.toContain('Libris Mortis');
    });

    it('en una campaña de máster no hay permiso que dar', () => {
        creador.webQueDirige = null;
        creador.detalle.set({ politicaCreacion: {} });
        fixture.detectChanges();
        expect(raiz().querySelector('input')).toBeNull();
        expect(texto()).toContain('Sin límites');
        boton('Empezar').click();
        expect(creador.empezar).toHaveBeenCalledOnceWith(false);
    });

    it('la × solo dentro de otra web: en Rol la lleva la pestaña', () => {
        expect(raiz().querySelector('[aria-label="Cancelar el personaje"]')).not.toBeNull();
        creador.incrustado = false;
        creador.detalle.set({ politicaCreacion: {} });
        fixture.detectChanges();
        expect(raiz().querySelector('[aria-label="Cancelar el personaje"]')).toBeNull();
    });

    it('cada final dice qué ha pasado y cómo seguir', () => {
        const casos: Array<[FaseCreador, string, string, string]> = [
            ['sin_sesion', 'Entra con tu cuenta de Yosiftware', 'Entrar', 'entrar'],
            ['otra_cuenta', 'Aquí has entrado como berto.', 'Cambiar de cuenta', 'cambiarDeCuenta'],
            ['invitacion', 'Tienes una invitación a «El faro»', 'Aceptar y seguir', 'aceptarInvitacion'],
            ['no_abre', 'No se ha podido abrir', 'Reintentar', 'reintentar'],
            ['no_guardado', 'No se ha podido guardar a Kael', 'Reintentar', 'reintentar'],
            ['archivada_al_guardar', 'Puedes crear a Kael sin campaña.', 'Crearlo sin campaña', 'crearSinCampana'],
            ['creado', 'Kael ya está en «El faro»', 'Volver a la aventura', 'volver'],
        ];
        for (const [fase, frase, accion, metodo] of casos) {
            creador.fase.set(fase);
            fixture.detectChanges();
            expect(texto()).toContain(frase);
            creador[metodo].calls.reset();
            boton(accion).click();
            expect(creador[metodo]).toHaveBeenCalledTimes(1);
        }
        for (const [fase, frase] of [['no_esta', 'No estás en «El faro»'], ['archivada', '«El faro» está archivada'], ['sin_permiso', 'Tu cuenta no puede crear personajes']] as const) {
            creador.fase.set(fase);
            fixture.detectChanges();
            expect(texto()).toContain(frase);
            expect(raiz().querySelector('button')).toBeNull();
        }
        creador.fase.set('creando');
        fixture.detectChanges();
        expect(texto()).toBe('');
    });
});
