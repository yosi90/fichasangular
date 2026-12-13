import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CosteAlAdquirirComponent, CosteDelResumen, faltanPo, saldoEnPo, textoLeFaltanPo } from './coste-al-adquirir.component';

/** «Lo que cuesta» (tanda 8p, C1 y T1 del lienzo «dominios raciales y coste en po»), en cada uno de sus estados. */
describe('CosteAlAdquirirComponent', () => {
    let fixture: ComponentFixture<CosteAlAdquirirComponent>;
    let component: CosteAlAdquirirComponent;

    const elemento = (): HTMLElement => fixture.nativeElement as HTMLElement;
    const limpio = (nodo: Element | null | undefined): string => (nodo?.textContent ?? '').replace(/\s+/g, ' ').trim();
    /** Las filas de la cuenta, como pares [etiqueta, valor]. */
    const filas = (): string[][] => Array.from(elemento().querySelectorAll('table.coste tr'))
        .map((tr) => [limpio(tr.querySelector('th')), limpio(tr.querySelector('td'))]);
    const casilla = (): HTMLInputElement | null => elemento().querySelector('.coste__casilla input');

    const pintar = (coste: CosteDelResumen | null, po = 350, cambios: Partial<CosteAlAdquirirComponent> = {}): void => {
        component.coste = coste;
        component.personaje = { Dinero: { po } };
        Object.assign(component, cambios);
        fixture.detectChanges();
    };

    beforeEach(() => {
        TestBed.configureTestingModule({ imports: [CosteAlAdquirirComponent] });
        fixture = TestBed.createComponent(CosteAlAdquirirComponent);
        component = fixture.componentInstance;
    });

    it('hay saldo: el oro, el saldo y lo que le queda, y la casilla «Las paga otro» sin marcar', () => {
        pintar({ px: 0, po: 100 });

        expect(limpio(elemento().querySelector('h2'))).toBe('Lo que cuesta');
        expect(filas()).toEqual([['Oro', '100 po'], ['Saldo', '350 po'], ['Le quedan', '250 po']]);
        expect(limpio(elemento().querySelector('.coste__casilla'))).toBe('Las paga otro');
        expect(casilla()!.checked).toBeFalse();
        expect(casilla()!.getAttribute('aria-describedby')).toBeNull();
        expect(elemento().querySelector('[role="alert"]')).toBeNull();
    });

    it('falta oro: «Le faltan» en rojo con su icono, avisado, y la casilla lo describe', () => {
        pintar({ px: 0, po: 410 });

        expect(filas()).toEqual([['Oro', '410 po'], ['Saldo', '350 po'], ['Le faltan', 'error_outline60 po']]);
        const falta = elemento().querySelector('.coste__falta')!;
        expect(falta.getAttribute('role')).toBe('alert');
        expect(falta.querySelector('mat-icon')?.getAttribute('aria-hidden')).toBe('true');
        expect(casilla()!.getAttribute('aria-describedby')).toBe(falta.id);
        expect(textoLeFaltanPo({ po: 410 }, { Dinero: { po: 350 } }, false)).toBe('Le faltan 60 po.');
        expect(faltanPo({ po: 410 }, 350, false)).toBeTrue();
    });

    it('lo paga otro: la casilla marcada, el saldo «no cambia» y nada que falte', () => {
        pintar({ px: 0, po: 410 }, 350, { poPagadasPorOtro: true });

        expect(casilla()!.checked).toBeTrue();
        expect(filas()).toEqual([['Oro', '410 po'], ['Saldo', '350 po · no cambia']]);
        expect(faltanPo({ po: 410 }, 350, true)).toBeFalse();
        expect(textoLeFaltanPo({ po: 410 }, { Dinero: { po: 350 } }, true)).toBe('');
    });

    it('marcar la casilla avisa a quien lo usa (enlace en los dos sentidos)', () => {
        const cambios: boolean[] = [];
        component.poPagadasPorOtroChange.subscribe((v) => cambios.push(v));
        pintar({ px: 0, po: 410 });

        casilla()!.click();
        fixture.detectChanges();
        expect(cambios).toEqual([true]);
        expect(filas().map(([etiqueta]) => etiqueta)).not.toContain('Le faltan');
    });

    it('solo PX: los PX con que no le pueden bajar de nivel, sin oro ni casilla', () => {
        pintar({ px: 3000, po: 0 });

        expect(filas()).toEqual([['PX', '3.000 PXno le pueden bajar de nivel']]);
        expect(limpio(elemento().querySelector('.coste__detalle'))).toBe('no le pueden bajar de nivel');
        expect(casilla()).toBeNull();
    });

    it('no cuesta nada: el bloque no se pinta', () => {
        pintar({ px: 0, po: 0 });
        expect(elemento().querySelector('h2')).toBeNull();
        pintar(null);
        expect(elemento().querySelector('table')).toBeNull();
    });

    it('la plantilla: «Niveles», «Pierde 1 antes», con «Perder un nivel» en esta sesión', () => {
        pintar({ px: 1000, po: 0, niveles: 1 });

        expect(filas()[0]).toEqual(['Niveles', 'Pierde 1 antescon «Perder un nivel», en esta sesión']);
        expect(filas()[1][0]).toBe('PX');
    });

    it('«Corregir la ficha»: el porqué del oro bajo su cifra', () => {
        pintar({ px: 0, po: 100 }, 350, { detalleOro: 'lo ganó en una subida' });

        expect(limpio(elemento().querySelector('.coste__detalle'))).toBe('lo ganó en una subida');
        expect(saldoEnPo({ Dinero: { po: '350' } })).toBe(350);
    });
});
