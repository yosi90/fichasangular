import { TiendaSesionComponent } from './tienda-sesion.component';

describe('TiendaSesionComponent', () => {
    it('Esc cierra solo la de encima, y ninguna mientras se guarda', () => {
        const abajo = new TiendaSesionComponent();
        const arriba = new TiendaSesionComponent();
        const cerradas: string[] = [];
        abajo.cancelar.subscribe(() => cerradas.push('abajo'));
        arriba.cancelar.subscribe(() => cerradas.push('arriba'));
        const pulsar = () => [abajo, arriba].forEach((tienda) => tienda.alPulsarEscape());

        arriba.guardando = true;
        pulsar();
        arriba.guardando = false;
        pulsar();
        expect(cerradas).toEqual(['arriba']);
        arriba.ngOnDestroy();
        pulsar();
        expect(cerradas).toEqual(['arriba', 'abajo']);
        abajo.ngOnDestroy();
    });

    it('con una pieza a medio configurar, Esc deja la pieza y no la tienda', () => {
        const tienda = new TiendaSesionComponent();
        const cancelar = spyOn(tienda.cancelar, 'emit');
        tienda.tiendaEquipo = { configurando: {}, cancelarConfiguracion() { this.configurando = null; } } as any;
        tienda.alPulsarEscape();
        expect(tienda.tiendaEquipo!.configurando).toBeNull();
        expect(cancelar).not.toHaveBeenCalled();
        tienda.alPulsarEscape();
        expect(cancelar).toHaveBeenCalledTimes(1);
        tienda.ngOnDestroy();
    });

    it('las flechas mueven entre las pestañas', () => {
        const tienda = new TiendaSesionComponent();
        tienda.pestanas = [{ id: 'comprar', nombre: 'Comprar' }, { id: 'vender', nombre: 'Vender' }];
        tienda.pestana = 'comprar';
        const elegidas: string[] = [];
        tienda.elegirPestana.subscribe((id) => elegidas.push(id));
        tienda.moverPestana(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
        expect(elegidas).toEqual(['vender']);
        tienda.ngOnDestroy();
    });
});
