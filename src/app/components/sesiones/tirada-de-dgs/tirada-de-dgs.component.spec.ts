import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SIN_TIRADAS, TiradaDeDgsComponent, TiradasDeDgs, tiradaElegidaDe } from './tirada-de-dgs.component';

describe('TiradaDeDgsComponent (la tirada de los DG nuevos de la plantilla y del nivel de dragón)', () => {
    let fixture: ComponentFixture<TiradaDeDgsComponent>;
    let emitidos: TiradasDeDgs[];

    async function crear(dgs: number, caras: number, permitidas: number): Promise<TiradaDeDgsComponent> {
        await TestBed.configureTestingModule({ imports: [TiradaDeDgsComponent] }).compileComponents();
        fixture = TestBed.createComponent(TiradaDeDgsComponent);
        fixture.componentRef.setInput('dgs', dgs);
        fixture.componentRef.setInput('caras', caras);
        fixture.componentRef.setInput('permitidas', permitidas);
        emitidos = [];
        fixture.componentInstance.estadoChange.subscribe((e) => emitidos.push(e));
        fixture.detectChanges();
        return fixture.componentInstance;
    }

    const boton = (): HTMLButtonElement => fixture.nativeElement.querySelector('button');

    it('tira todos los DG a la vez con el dado sin sesgo de la web (`tirarDado`), no con `Math.random`', async () => {
        await crear(2, 8, 1);
        const azar = spyOn(Math, 'random').and.returnValue(0);
        spyOn(crypto, 'getRandomValues').and.callFake(<T extends ArrayBufferView | null>(destino: T): T => {
            (destino as unknown as Uint32Array)[0] = 2;
            return destino;
        });
        expect(boton().textContent).toContain('Tirar 2d8');
        boton().click();
        expect(emitidos).toEqual([{ tiradas: [[3, 3]], elegida: 0 }]);
        expect(azar).not.toHaveBeenCalled();
    });

    it('no pasa de las tiradas permitidas, se queda de entrada con la mayor y deja elegir otra', async () => {
        const componente = await crear(1, 12, 2);
        const valores = [8, 2];
        spyOn(crypto, 'getRandomValues').and.callFake(<T extends ArrayBufferView | null>(destino: T): T => {
            (destino as unknown as Uint32Array)[0] = valores.shift() ?? 0;
            return destino;
        });
        componente.tirar();
        componente.tirar();
        componente.tirar();
        expect(componente.estado).toEqual({ tiradas: [[9], [3]], elegida: 0 });
        fixture.detectChanges();
        expect(boton().disabled).toBeTrue();
        const radios: HTMLInputElement[] = Array.from(fixture.nativeElement.querySelectorAll('input[type="radio"]'));
        expect(radios.map((r) => r.parentElement?.textContent?.trim())).toEqual(['9 = 9', '3 = 3']);
        radios[1].dispatchEvent(new Event('change'));
        expect(emitidos.at(-1)).toEqual({ tiradas: [[9], [3]], elegida: 1 });
        expect(tiradaElegidaDe(componente.estado)).toEqual([3]);
    });

    it('sin elegir, la tirada que se queda está vacía', () => {
        expect(tiradaElegidaDe(SIN_TIRADAS)).toEqual([]);
    });
});
