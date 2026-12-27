import { NgComponentOutlet, NgIf } from '@angular/common';
import { Component, Input, NO_ERRORS_SCHEMA } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TiendaSesionComponent } from './tienda-sesion.component';

@Component({ selector: 'app-de-prueba', template: '<p>{{lleva}} {{revision}}</p>' })
class PestanaDePruebaComponent {
    @Input() revision = 0;
    lleva = 'nada';
}

@Component({ selector: 'app-otra-de-prueba', template: 'otra {{revision}}' })
class OtraDePruebaComponent {
    @Input() revision = 0;
}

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

    it('al ir a otra pestaña y volver, sigue lo que llevaba, al día; solo se ve la elegida', () => {
        TestBed.configureTestingModule({ declarations: [TiendaSesionComponent], imports: [NgIf, NgComponentOutlet], schemas: [NO_ERRORS_SCHEMA] });
        const f = TestBed.createComponent(TiendaSesionComponent);
        const el: HTMLElement = f.nativeElement;
        const ir = (contenido: unknown, revision: number) => {
            f.componentRef.setInput('contenido', contenido);
            f.componentRef.setInput('entradas', contenido ? { revision } : {});
            f.detectChanges();
            return Array.from(el.querySelectorAll<HTMLElement>('.tienda-sesion__panel')).filter((panel) => !panel.hidden);
        };
        ir(PestanaDePruebaComponent, 1);
        const suya = f.debugElement.query((d) => d.componentInstance instanceof PestanaDePruebaComponent).componentInstance as PestanaDePruebaComponent;
        suya.lleva = 'una espada';
        expect(ir(OtraDePruebaComponent, 2).map((panel) => panel.textContent?.trim())).toEqual(['otra 2']);
        const vuelta = ir(PestanaDePruebaComponent, 2);
        expect(vuelta.map((panel) => panel.textContent?.trim())).toEqual(['una espada 2']);
        expect(vuelta[0].id).toBe('tienda-sesion-panel');
        // El catálogo entero, igual.
        expect(ir(null, 0)[0].querySelector('app-tienda-equipo')).not.toBeNull();
        ir(OtraDePruebaComponent, 2);
        expect(el.querySelectorAll('app-tienda-equipo').length).toBe(1);
        f.destroy();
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
