import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FaltaDeHabilidades } from 'src/app/services/nuevo-personaje.service';
import { FaltaRepartoComponent } from './falta-reparto.component';
import { RepartoRangosComponent } from './reparto-rangos.component';

@Component({
    standalone: true,
    imports: [FaltaRepartoComponent, RepartoRangosComponent],
    template: `<app-reparto-rangos [motor]="motor"></app-reparto-rangos><app-falta-reparto [motor]="motor"></app-falta-reparto>`,
})
class PantallaDePruebaComponent {
    motor: any;
}

describe('El reparto de rangos de las sesiones: por qué no se puede cerrar', () => {
    const SABER: any = { Id: 32, Nombre: 'Saber', Custom: false, Rangos: 0, Extra: '' };
    let fixture: ComponentFixture<PantallaDePruebaComponent>;
    let falta: FaltaDeHabilidades;
    const pie = (): HTMLElement => fixture.nativeElement.querySelector('app-falta-reparto');

    beforeEach(() => {
        falta = { puntos: 3, sinExtra: null, conExtraRepetido: null };
        fixture = TestBed.configureTestingModule({ imports: [PantallaDePruebaComponent] }).createComponent(PantallaDePruebaComponent);
        fixture.componentInstance.motor = {
            EstadoFlujo: { habilidades: { puntosRestantes: 3, rangosIniciales: {} } },
            getHabilidadesSesion: () => [SABER],
            esHabilidadClaseaEfectiva: () => true,
            obtenerLimiteRangoHabilidad: () => 4,
            puedeSubirRangoHabilidad: () => true,
            esExtraHabilidadPendienteParaSesion: () => !!falta.sinExtra,
            getOpcionesExtraHabilidad: () => [{ Extra: 'Arcano' }, { Extra: 'Historia' }],
            faltaParaCerrarHabilidades: () => falta,
        };
    });

    it('dice los puntos que quedan y, cuando no falta nada, calla', () => {
        fixture.detectChanges();
        expect(pie().textContent).toContain('Te quedan 3 puntos por repartir.');
        expect(pie().querySelector('button')).toBeNull();
        falta = { puntos: 0, sinExtra: null, conExtraRepetido: null };
        fixture.changeDetectorRef.markForCheck();
        fixture.detectChanges();
        expect(pie().textContent?.trim()).toBe('');
    });

    it('si falta una especialidad, la nombra y lleva a elegirla', () => {
        falta = { puntos: 0, sinExtra: SABER, conExtraRepetido: null };
        document.body.appendChild(fixture.nativeElement);
        fixture.detectChanges();
        const ir = pie().querySelector('button')!;
        expect(ir.textContent).toBe('Elige la especialidad de Saber.');
        ir.click();
        expect(document.activeElement).toBe(fixture.nativeElement.querySelector('select'));
    });

    it('la que ya tiene otra', () => {
        falta = { puntos: -1, sinExtra: null, conExtraRepetido: SABER };
        fixture.detectChanges();
        expect(pie().textContent).toContain('Te has pasado 1 punto: quita rangos. La especialidad de Saber ya la tiene otra: elige una distinta.');
    });
});
