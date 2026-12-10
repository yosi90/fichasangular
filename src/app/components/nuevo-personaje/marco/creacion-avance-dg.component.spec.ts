import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AvanceDgRaza, AvanceRaza } from 'src/app/interfaces/raza';
import { AVISO_AVANCE_ATAQUES_ESPECIALES, AVISO_AVANCE_VD_DOBLADO } from 'src/app/services/utils/avance-dg';
import { normalizeRazaApi } from 'src/app/services/utils/raza-mapper';
import { razaAvanzadaApi, razaConAvanceApi } from 'src/testing/raza-con-avance';
import { CreacionAvanceDgComponent } from './creacion-avance-dg.component';

@Component({
    template: `<app-creacion-avance-dg [avanceDg]="avanceDg" [dgs]="dgs" [avance]="avance" (elegir)="elegidos = $event"></app-creacion-avance-dg>`,
    standalone: false
})
class AvanceDgDePruebaComponent {
    avanceDg: AvanceDgRaza | null = normalizeRazaApi(razaConAvanceApi()).Avance_dg ?? null;
    dgs: number | null = null;
    avance: AvanceRaza | null = null;
    elegidos: number | null = null;
}

describe('«DG raciales» de la creación de un PNJ (fase 5, tanda 5b)', () => {
    let fixture: ComponentFixture<AvanceDgDePruebaComponent>;
    let host: AvanceDgDePruebaComponent;
    const el = (): HTMLElement => fixture.nativeElement;
    const botones = (): HTMLButtonElement[] => Array.from(el().querySelectorAll('button'));
    const avisos = (): string[] => Array.from(el().querySelectorAll('.creacion-aviso')).map((p) => (p.textContent ?? '').trim());

    beforeEach(async () => {
        await TestBed.configureTestingModule({ declarations: [AvanceDgDePruebaComponent, CreacionAvanceDgComponent] }).compileComponents();
        fixture = TestBed.createComponent(AvanceDgDePruebaComponent);
        host = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('una opción por DG, con sus DG sin avanzar elegidos; al pulsar emite los DG', () => {
        expect(el().querySelector('h3')?.textContent).toBe('DG raciales');
        expect(botones().length).toBe(9);
        expect(botones()[8].getAttribute('aria-label')).toBe('12 DG · Grande · VD 7');
        expect(botones()[0].getAttribute('aria-checked')).toBe('true');
        expect(avisos()).toEqual([]);

        botones()[8].click();
        expect(host.elegidos).toBe(12);
    });

    it('con la raza avanzada, los avisos de lo que no se calcula', () => {
        const avance = normalizeRazaApi(razaAvanzadaApi(12)).Avance!;
        host.dgs = 12;
        host.avance = { ...avance, Vd_doblado: true };
        fixture.detectChanges();

        expect(botones()[8].getAttribute('aria-checked')).toBe('true');
        expect(avisos()).toEqual([AVISO_AVANCE_ATAQUES_ESPECIALES, AVISO_AVANCE_VD_DOBLADO]);
    });
});
