import { Injectable } from '@angular/core';
import { Observable, catchError, firstValueFrom, of, take } from 'rxjs';
import { Conjuro } from 'src/app/interfaces/conjuro';
import { ArmaService } from './arma.service';
import { ArmaduraService } from './armadura.service';
import { ConjuroService } from './conjuro.service';
import { EquipoService } from './equipo.service';
import { ArticuloTienda, articulosDeCatalogo } from './utils/tienda-equipo';

/**
 * Lo que la tienda necesita del catálogo antes de abrirse: las armas, las armaduras, la munición y los conjuros de los
 * genéricos (los objetos los busca ella en la API). Lo comparten la compra de una sesión y las poblaciones.
 */
@Injectable({ providedIn: 'root' })
export class CatalogoTiendaService {
    private articulosPedidos: ArticuloTienda[] | null = null;
    private conjurosPedidos: Promise<Conjuro[]> | null = null;

    constructor(private armas: ArmaService, private armaduras: ArmaduraService, private equipo: EquipoService, private conjuroSvc: ConjuroService) { }

    async articulos(): Promise<ArticuloTienda[]> {
        if (!this.articulosPedidos) {
            const [armas, armaduras, municiones] = await Promise.all([
                this.lista(this.armas.getArmas()), this.lista(this.armaduras.getArmaduras()), this.lista(this.equipo.getMuniciones()),
            ]);
            const articulos = articulosDeCatalogo(armas, armaduras, municiones);
            // Si algo falló, la próxima vez se vuelve a pedir.
            if (armas.length < 1 || armaduras.length < 1)
                return articulos;
            this.articulosPedidos = articulos;
        }
        return this.articulosPedidos;
    }

    async conjuros(): Promise<Conjuro[]> {
        // Quien los pide mientras se leen espera a la misma lectura; una que no trae nada no se guarda.
        const pedidos = this.conjurosPedidos ??= this.lista(this.conjuroSvc.getConjuros());
        const conjuros = await pedidos;
        if (conjuros.length < 1 && this.conjurosPedidos === pedidos)
            this.conjurosPedidos = null;
        return conjuros;
    }

    private lista<T>(fuente: Observable<T[]>): Promise<T[]> {
        return firstValueFrom(fuente.pipe(take(1), catchError(() => of([] as T[]))));
    }
}
