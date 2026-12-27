import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output, signal } from '@angular/core';
import { ComponentFixture, DeferBlockBehavior, DeferBlockState, TestBed } from '@angular/core/testing';
import { CreacionAbiertaService } from 'src/app/services/creacion-abierta.service';
import { CreadorEnCampanaService } from 'src/app/services/creador-en-campana/creador-en-campana.service';
import { InicioPnjDeRaza, NuevoPersonajeService } from 'src/app/services/nuevo-personaje.service';
import { CreadorDiferidoComponent } from '../creador-diferido/creador-diferido.component';
import { CreacionModule } from '../creacion.module';
import { CreadorComponent } from './creador.component';

/** El creador, sin sus pasos: toma el inicio pedido al crearse, como el de verdad. */
@Component({ selector: 'app-nuevo-personaje', standalone: true, template: '' })
class NuevoPersonajeDePruebaComponent {
    @Input() campanaFija: unknown;
    @Input() aceptaAventura = false;
    @Input() cancelable = false;
    @Input() descargaHojas = false;
    @Output() personajeFinalizado = new EventEmitter<number>();
    @Output() conjuroDetallesId = new EventEmitter<number>();
    readonly inicio: InicioPnjDeRaza | null;

    constructor(motor: NuevoPersonajeService) {
        this.inicio = motor.tomarInicioPedido();
        ultimo = this;
    }
}

@Component({ selector: 'app-puerta-creador', standalone: true, template: 'La puerta' })
class PuertaDePruebaComponent { }

let ultimo: NuevoPersonajeDePruebaComponent | null = null;

describe('El creador, en su pestaña', () => {
    let fixture: ComponentFixture<CreadorDiferidoComponent>;
    const enCampana = {
        activo: signal(false), campana: signal<unknown>(null), fase: signal('cargando'), aceptaAventura: signal(false),
    };
    const pestanas = {
        soloCreador: false,
        onNuevoPersonajeFinalizado: jasmine.createSpy('onNuevoPersonajeFinalizado'),
        abrirDetallesConjuroPorId: jasmine.createSpy('abrirDetallesConjuroPorId'),
    };

    beforeEach(() => {
        ultimo = null;
        enCampana.activo.set(false);
        enCampana.campana.set(null);
        TestBed.configureTestingModule({
            imports: [CreadorDiferidoComponent],
            providers: [{ provide: CreadorEnCampanaService, useValue: enCampana }, { provide: NuevoPersonajeService, useValue: new NuevoPersonajeService() }],
            deferBlockBehavior: DeferBlockBehavior.Manual,
        });
        TestBed.overrideComponent(CreadorComponent, {
            remove: { imports: [CreacionModule] },
            add: { imports: [CommonModule, NuevoPersonajeDePruebaComponent, PuertaDePruebaComponent] },
        });
        fixture = TestBed.createComponent(CreadorDiferidoComponent);
        fixture.componentRef.setInput('pestanas', pestanas);
        fixture.detectChanges();
    });

    async function pintar(estado: DeferBlockState): Promise<HTMLElement> {
        const [bloque] = await fixture.getDeferBlocks();
        await bloque.render(estado);
        fixture.detectChanges();
        return fixture.nativeElement;
    }

    it('mientras llega, «Cargando…»; si no llega, lo dice', async () => {
        const cargando = await pintar(DeferBlockState.Loading);
        expect(cargando.querySelector('[role=status]')?.textContent).toContain('Cargando…');
        expect(ultimo).toBeNull();
        const error = await pintar(DeferBlockState.Error);
        expect(error.querySelector('[role=alert]')?.textContent).toContain('Recarga la página');
    });

    it('el inicio pedido antes de cargarse le llega al creador, y lo que pide va a las pestañas', async () => {
        TestBed.inject(CreacionAbiertaService).pedirInicioPnjDeRaza({ idRaza: 7, nombre: 'Ogro' });
        await pintar(DeferBlockState.Complete);
        expect(ultimo?.inicio).toEqual({ idRaza: 7, nombre: 'Ogro' });
        expect(ultimo?.cancelable).toBeFalse();
        expect(ultimo?.descargaHojas).toBeTrue();

        ultimo!.conjuroDetallesId.emit(12);
        expect(pestanas.abrirDetallesConjuroPorId).toHaveBeenCalledOnceWith(12);
        ultimo!.personajeFinalizado.emit(412);
        expect(pestanas.onNuevoPersonajeFinalizado).toHaveBeenCalledOnceWith(412);
    });

    it('con la campaña ya elegida, primero la puerta; el creador, al empezar', async () => {
        enCampana.activo.set(true);
        const vista = await pintar(DeferBlockState.Complete);
        expect(vista.textContent).toContain('La puerta');
        expect(ultimo).toBeNull();

        enCampana.campana.set({ Id: 7 });
        enCampana.fase.set('creando');
        fixture.detectChanges();
        expect(ultimo).not.toBeNull();
        expect(vista.querySelector('app-nuevo-personaje')?.hasAttribute('hidden')).toBeFalse();

        enCampana.fase.set('creado');
        fixture.detectChanges();
        expect(vista.querySelector('app-nuevo-personaje')?.hasAttribute('hidden')).toBeTrue();
    });
});
