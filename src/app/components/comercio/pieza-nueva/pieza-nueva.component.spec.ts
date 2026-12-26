import { fakeAsync, tick } from '@angular/core/testing';
import { of } from 'rxjs';
import { normalizeArma } from 'src/app/services/arma.service';
import { articuloDeArma, nuevaPieza } from 'src/app/services/utils/tienda-equipo';
import { crearArmaApi } from 'src/testing/equipo-api';
import { PiezaNuevaComponent } from './pieza-nueva.component';

describe('PiezaNuevaComponent', () => {
    const espada = nuevaPieza(articuloDeArma(normalizeArma(crearArmaApi({ Id: 30, Nombre: 'Espada larga', Precio: 15 }))));
    let guardar: jasmine.Spy;
    let equipo: any;

    function crear(pieza: typeof espada | null): PiezaNuevaComponent {
        const component = new PiezaNuevaComponent(equipo);
        component.pieza = pieza;
        component.guardar = guardar;
        component.dialogo = { nativeElement: { open: false } } as any;
        component.ngOnInit();
        return component;
    }

    beforeEach(() => {
        guardar = jasmine.createSpy('guardar').and.resolveTo(undefined);
        equipo = { getObjetos: jasmine.createSpy('getObjetos').and.returnValue(of({ items: [{ Id: 2, Nombre: 'Anillo de torpeza' }] })) };
    });

    it('algo sin ficha pide qué es, a cuánto y dónde', async () => {
        const component = crear(null);
        expect(component.motivo).toBe('Pon qué es.');
        component.nombre = ' Un poni ';
        expect(component.motivo).toBe('Pon cuánto cuesta.');
        component.precio = 30;
        expect(component.motivo).toBe('Elige la tienda.');
        component.tienda = 'establo';
        await component.confirmar();
        expect(guardar).toHaveBeenCalledOnceWith({ nombre: 'Un poni', precio: 30, tienda: 'establo' });
    });

    it('lo corriente del catálogo puede haberlo siempre; lo mágico, no', async () => {
        const corriente = crear(espada);
        expect([corriente.puedeSerSiempre, corriente.esMagica]).toEqual([true, false]);
        corriente.siempre = true;
        await corriente.confirmar();
        expect(guardar).toHaveBeenCalledOnceWith({ pieza: { tipo: 'arma', id: 30, cantidad: 1 }, siempre: true });

        const magica = crear({ ...espada, granCalidad: true, bonificadorMejora: 1 });
        expect([magica.titulo, magica.puedeSerSiempre, magica.esMagica]).toEqual(['Espada larga +1', false, true]);
    });

    it('lo de gran calidad o con una aptitud mundana no es mágico, pero tampoco lo hay siempre', () => {
        const con = (cambios: object) => {
            const { puedeSerSiempre, esMagica } = crear({ ...espada, ...cambios });
            return [puedeSerSiempre, esMagica];
        };
        expect(con({ granCalidad: true })).toEqual([false, false]);
        expect(con({ aptitudes: [{ Id: 5, Nombre: 'Púas', Mundana: true, Modificador: 0 }] })).toEqual([false, false]);
        expect(con({ aptitudes: [{ Id: 6, Nombre: 'Flamígera', Mundana: false, Modificador: 1 }] })).toEqual([false, true]);
    });

    it('una maldita: al abrirlo ofrece los objetos que lo son, y se buscan por su nombre', fakeAsync(() => {
        const component = crear({ ...espada, granCalidad: true, bonificadorMejora: 1 });
        component.verMalditas();
        tick(300);
        expect(equipo.getObjetos).toHaveBeenCalledOnceWith({ q: '', maldito: true, limit: 100 });
        component.escribirMaldita(' anillo ');
        tick(300);
        expect(equipo.getObjetos.calls.mostRecent().args[0].q).toBe('anillo');
        expect(component.malditas).toEqual([{ id: 2, nombre: 'Anillo de torpeza' }]);
        component.maldita = 2;
        void component.confirmar();
        tick();
        expect(guardar.calls.mostRecent().args[0].maldita).toBe(2);
        component.ngOnDestroy();
    }));

    it('si no se puede poner, lo dice', async () => {
        guardar.and.rejectWith(new Error('No cabe.'));
        const component = crear(espada);
        await component.confirmar();
        expect([component.error, component.guardando]).toEqual(['No cabe.', false]);
    });
});
