import { EventEmitter, ViewContainerRef } from '@angular/core';
import { HuecoDeSelectores } from './hueco-selectores';

// El hueco de los selectores de la creación: lo que resuelve cada salida y la confirmación antes de cerrarlo (tanda 8t).
describe('HuecoDeSelectores', () => {
    class SelectorFalso {
        confirmar = new EventEmitter<string>();
        omitir = new EventEmitter<void>();
        filtro = new EventEmitter<boolean>();
    }

    const montar = () => {
        const instancia = new SelectorFalso();
        const ref = { instance: instancia, setInput: jasmine.createSpy('setInput'), destroy: jasmine.createSpy('destroy') };
        const host = { createComponent: jasmine.createSpy('createComponent').and.returnValue(ref) } as unknown as ViewContainerRef;
        return { hueco: new HuecoDeSelectores(() => host), instancia, ref };
    };

    const esperar = () => new Promise<void>((r) => setTimeout(r));

    it('abre con sus entradas, resuelve con lo que acepta y lo cierra; «Omitir» con su valor fijo', async () => {
        const { hueco, instancia, ref } = montar();
        const elegido = hueco.abrir<string>(SelectorFalso, { titulo: 'Llamar' }, ['confirmar'], [], { omitir: 'omitir' });
        expect(ref.setInput).toHaveBeenCalledWith('titulo', 'Llamar');
        expect(hueco.hayUnoAbierto).toBeTrue();
        instancia.confirmar.emit('Lobo');
        expect(await elegido).toBe('Lobo');
        expect(ref.destroy).toHaveBeenCalled();
        expect(hueco.hayUnoAbierto).toBeFalse();

        const otro = montar();
        const omitido = otro.hueco.abrir<string>(SelectorFalso, {}, ['confirmar'], [], { omitir: 'omitir' });
        otro.instancia.omitir.emit();
        expect(await omitido).toBe('omitir');
    });

    it('lo que cambia un filtro no lo cierra: pone las entradas nuevas', () => {
        const { hueco, instancia, ref } = montar();
        void hueco.abrir(SelectorFalso, {}, ['confirmar'], [], {}, { filtro: (v: boolean) => ({ incluirHomebrew: v }) });
        instancia.filtro.emit(true);
        expect(ref.setInput).toHaveBeenCalledWith('incluirHomebrew', true);
        expect(hueco.hayUnoAbierto).toBeTrue();
    });

    it('con confirmación previa: si no se confirma, sigue abierto con lo elegido; si se confirma, se cierra con ello', async () => {
        const { hueco, instancia, ref } = montar();
        const confirma = jasmine.createSpy('antes').and.returnValues(Promise.resolve(false), Promise.resolve(true));
        let resuelto: string | null | undefined;
        void hueco.abrir<string>(SelectorFalso, {}, ['confirmar'], [], {}, {}, confirma).then((v) => resuelto = v);

        instancia.confirmar.emit('Tejón homebrew');
        await esperar();
        expect(confirma).toHaveBeenCalledWith('Tejón homebrew');
        expect(resuelto).toBeUndefined();
        expect(ref.destroy).not.toHaveBeenCalled();

        instancia.confirmar.emit('Tejón homebrew');
        await esperar();
        expect(resuelto).toBe('Tejón homebrew');
        expect(ref.destroy).toHaveBeenCalled();
    });

    it('sin hueco, `null`', async () => {
        expect(await new HuecoDeSelectores(() => undefined).abrir(SelectorFalso, {}, ['confirmar'], [])).toBeNull();
    });
});
