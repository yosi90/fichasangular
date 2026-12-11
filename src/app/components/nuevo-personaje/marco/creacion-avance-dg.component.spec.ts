import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AvanceDgRaza, AvanceRaza } from 'src/app/interfaces/raza';
import { AVISO_AVANCE_ATAQUES_ESPECIALES, AVISO_AVANCE_VD_DOBLADO } from 'src/app/services/utils/avance-dg';
import { normalizeRazaApi } from 'src/app/services/utils/raza-mapper';
import { razaAvanzadaApi, razaConAvanceApi } from 'src/testing/raza-con-avance';
import { CreacionAvanceDgComponent } from './creacion-avance-dg.component';

@Component({
    template: `<app-creacion-avance-dg [avanceDg]="avanceDg" [dgs]="dgs" [avance]="avance" [titulo]="titulo" [tarjeta]="tarjeta"
        (elegir)="elegir($event)"></app-creacion-avance-dg>`,
    standalone: false
})
class AvanceDgDePruebaComponent {
    avanceDg: AvanceDgRaza | null = normalizeRazaApi(razaConAvanceApi()).Avance_dg ?? null;
    dgs: number | null = null;
    avance: AvanceRaza | null = null;
    titulo = 'DG raciales';
    tarjeta = true;
    elegidos: number | null = null;

    /** Como la creación y el detalle del monstruo: lo que se elige pasa a ser lo que se mira. */
    elegir(dgs: number): void {
        this.elegidos = dgs;
        this.dgs = dgs;
    }
}

describe('«DG raciales» de la creación de un PNJ (fase 5, tanda 5b)', () => {
    let fixture: ComponentFixture<AvanceDgDePruebaComponent>;
    let host: AvanceDgDePruebaComponent;
    const el = (): HTMLElement => fixture.nativeElement;
    const radios = (): HTMLInputElement[] => Array.from(el().querySelectorAll('input[type="radio"]'));
    const marcados = (): string[] => radios().filter((r) => r.checked).map((r) => r.getAttribute('aria-label') ?? '');
    const avisos = (): string[] => Array.from(el().querySelectorAll('.creacion-aviso')).map((p) => (p.textContent ?? '').trim());

    beforeEach(async () => {
        await TestBed.configureTestingModule({ declarations: [AvanceDgDePruebaComponent], imports: [CreacionAvanceDgComponent] }).compileComponents();
        fixture = TestBed.createComponent(AvanceDgDePruebaComponent);
        host = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('un radio por DG en un fieldset con su legend, con sus DG sin avanzar elegidos; al elegir emite los DG', () => {
        const grupo = el().querySelector('fieldset')!;
        expect(grupo.querySelector('legend')?.textContent?.trim()).toBe('DG raciales');
        expect(grupo.classList).toContain('avance-dg--tarjeta');
        expect(radios().length).toBe(9);
        expect(new Set(radios().map((r) => r.name)).size).toBe(1);
        expect(radios()[8].getAttribute('aria-label')).toBe('12 DG · Grande · VD 7');
        expect(radios()[8].closest('label')?.textContent).toContain('Grande · VD 7');
        expect(marcados()).toEqual(['4 DG · Mediano · VD 4']);
        expect(avisos()).toEqual([]);

        radios()[8].click();
        fixture.detectChanges();
        expect(host.elegidos).toBe(12);
        expect(marcados()).toEqual(['12 DG · Grande · VD 7']);
    });

    it('con otro título y sin tarjeta, para el bloque «Avance» del detalle del monstruo', () => {
        host.titulo = 'Avance';
        host.tarjeta = false;
        fixture.detectChanges();
        expect(el().querySelector('legend')?.textContent?.trim()).toBe('Avance');
        expect(el().querySelector('fieldset')?.classList).not.toContain('avance-dg--tarjeta');
    });

    it('con la raza avanzada, los avisos de lo que no se calcula', () => {
        const avance = normalizeRazaApi(razaAvanzadaApi(12)).Avance!;
        host.dgs = 12;
        host.avance = { ...avance, Vd_doblado: true };
        fixture.detectChanges();

        expect(marcados()).toEqual(['12 DG · Grande · VD 7']);
        expect(avisos()).toEqual([AVISO_AVANCE_ATAQUES_ESPECIALES, AVISO_AVANCE_VD_DOBLADO]);
    });
});
