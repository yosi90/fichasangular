import { ViewContainerRef } from '@angular/core';
import { TiendaSesionComponent } from 'src/app/components/sesiones/tienda-sesion/tienda-sesion.component';
import { CatalogoTiendaService } from 'src/app/services/catalogo-tienda.service';
import { POLITICA_TIENDA_LIBRE, PiezaTienda, PoliticaTienda, ReglaDineroInicial } from 'src/app/services/utils/tienda-equipo';

export interface OpcionesElegirPieza {
    titulo: string;
    politica?: PoliticaTienda;
    soloOficial?: boolean;
    epico?: boolean;
}

/**
 * Abre el catálogo de la tienda para elegir una pieza, con su mejora, sus aptitudes y su material (la tienda con `modo`
 * `elegir`). Devuelve la elegida, o `null` si se cierra sin elegir.
 */
export async function elegirPieza(sitio: ViewContainerRef, catalogo: CatalogoTiendaService, opciones: OpcionesElegirPieza): Promise<PiezaTienda | null> {
    const [articulos, conjuros] = await Promise.all([catalogo.articulos(), catalogo.conjuros()]);
    const regla: ReglaDineroInicial = { modo: 'libre', dados: null, multiplicador: 1, maximo: null, sugerido: 0, descripcion: '', epico: opciones.epico ?? true };
    const ref = sitio.createComponent(TiendaSesionComponent);
    ref.setInput('modo', 'elegir');
    ref.setInput('titulo', opciones.titulo);
    ref.setInput('regla', regla);
    ref.setInput('articulos', articulos);
    ref.setInput('conjuros', conjuros);
    ref.setInput('politica', opciones.politica ?? POLITICA_TIENDA_LIBRE);
    ref.setInput('soloOficial', opciones.soloOficial ?? false);
    return new Promise((resolver) => {
        const acabar = (pieza: PiezaTienda | null) => {
            ref.destroy();
            resolver(pieza);
        };
        ref.instance.elegida.subscribe(acabar);
        ref.instance.cancelar.subscribe(() => acabar(null));
    });
}
