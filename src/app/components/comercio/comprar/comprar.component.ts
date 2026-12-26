import { Component, Input, OnChanges, SimpleChanges } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { FilaMercancia } from 'src/app/interfaces/comercio';
import { CompraSesionDto } from 'src/app/interfaces/sesiones';
import { textoPrecio } from 'src/app/services/utils/equipo-texto';
import { MostradorComponent } from '../mostrador/mostrador.component';
import type { TiendaDeSesion } from '../tienda-de-sesion';

/** Una línea de la compra: de lo mágico, las piezas concretas (`ids`); de lo corriente, cuántas. */
export interface LineaCompra {
    fila: FilaMercancia;
    ids: string[];
    cantidad: number;
}

/** Los centésimos que se arrastran al sumar precios. */
const redondear = (po: number): number => Math.round(po * 100) / 100;

/** Lo que se manda de cada línea y a qué línea corresponde cada índice de las tres listas (para señalar el error de la API). */
export function cuerpoDeLaCompra(lineas: readonly LineaCompra[]): { compra: CompraSesionDto; campos: Map<string, number>; } {
    const compra: CompraSesionDto = {};
    const campos = new Map<string, number>();
    lineas.forEach(({ fila, ids, cantidad }, linea) => {
        if (fila.magica) {
            ids.forEach((id) => campos.set(`mercancia[${(compra.mercancia ??= []).push(id) - 1}]`, linea));
        } else if (fila.pieza) {
            // Un lote (las flechas van de veinte en veinte) se compra entero.
            const pieza = { ...fila.pieza, cantidad: Math.max(1, Number(fila.pieza.cantidad) || 1) * cantidad };
            campos.set(`piezas[${(compra.piezas ??= []).push(pieza) - 1}]`, linea);
        } else {
            campos.set(`sinFicha[${(compra.sinFicha ??= []).push({ nombre: fila.nombre, cantidad }) - 1}]`, linea);
        }
    });
    return { compra, campos };
}

/**
 * «Comprar» en la población del grupo (lienzo «Rol: tiendas por población», «Comprar»): sus tiendas y, a la derecha, lo que
 * se lleva. Los precios y lo que queda son de la API; una pieza que se llevó otro se quita de la compra y se dice.
 */
@Component({
    selector: 'app-comprar-en-poblacion',
    templateUrl: './comprar.component.html',
    styleUrls: ['./comprar.component.sass'],
    imports: [FormsModule, MatButtonModule, MatIconModule, MatTooltipModule, MostradorComponent],
})
export class ComprarComponent implements OnChanges {
    @Input({ required: true }) tienda!: TiendaDeSesion;
    @Input() revision = 0;

    readonly textoPrecio = textoPrecio;
    lineas: LineaCompra[] = [];
    enLaCompra: ReadonlySet<string> = new Set();
    error = '';
    lineaConError: number | null = null;
    private idPoblacion: number | null = null;

    ngOnChanges(cambios: SimpleChanges): void {
        // En otra población, lo que llevaba no vale.
        const id = this.tienda.poblacion?.id ?? null;
        if (cambios['tienda'] || id !== this.idPoblacion) {
            this.idPoblacion = id;
            this.poner([]);
        }
    }

    get total(): number {
        return redondear(this.lineas.reduce((total, linea) => total + this.precio(linea), 0));
    }

    get queda(): number {
        return redondear(this.tienda.saldo - this.total);
    }

    get cuantas(): number {
        return this.lineas.reduce((total, linea) => total + this.unidades(linea), 0);
    }

    get motivo(): string {
        if (this.lineas.length < 1)
            return 'Todavía nada.';
        if (this.lineas.some((linea) => !linea.fila.magica && !(Number.isInteger(linea.cantidad) && linea.cantidad >= 1)))
            return 'Pon cuántas quiere de cada cosa.';
        return this.queda < 0 ? 'No le llega el saldo para todo.' : '';
    }

    unidades(linea: LineaCompra): number {
        return linea.fila.magica ? linea.ids.length : Number(linea.cantidad) || 0;
    }

    precio(linea: LineaCompra): number {
        return redondear(linea.fila.precio * this.unidades(linea));
    }

    lugares(linea: LineaCompra): string {
        const tiendas = this.tienda.poblacion?.tiendas ?? [];
        return linea.fila.tiendas.map((clave) => tiendas.find((tienda) => tienda.clave === clave)?.nombre ?? '').filter(Boolean).join(', ');
    }

    anadir(fila: FilaMercancia): void {
        const nueva = fila.ids.find((id) => !this.enLaCompra.has(id));
        if (fila.magica && !nueva)
            return;
        const indice = this.lineas.findIndex((linea) => linea.fila.ids.some((id) => fila.ids.includes(id)));
        if (indice < 0)
            this.poner([...this.lineas, { fila, ids: fila.magica ? [nueva!] : [], cantidad: 1 }]);
        else
            this.poner(this.lineas.map((linea, i) => i !== indice ? linea
                : fila.magica ? { fila, ids: [...linea.ids, nueva!], cantidad: 1 } : { ...linea, fila, cantidad: this.unidades(linea) + 1 }));
    }

    quitar(indice: number): void {
        this.poner(this.lineas.filter((_, i) => i !== indice));
    }

    async comprar(): Promise<void> {
        const poblacion = this.tienda.poblacion;
        if (!poblacion || this.motivo || this.tienda.guardando)
            return;
        const { compra, campos } = cuerpoDeLaCompra(this.lineas);
        const total = this.total;
        this.error = '';
        this.lineaConError = null;
        const resultado = await this.tienda.comprar({ idPoblacion: poblacion.id, ...compra }, `Comprado por ${textoPrecio(total)}.`);
        if (resultado.hecho) {
            this.poner([]);
            return;
        }
        const linea = campos.get(resultado.campo?.match(/^\w+\[\d+\]/)?.[0] ?? '') ?? null;
        if (linea !== null && resultado.campo?.startsWith('mercancia[')) {
            // Se la llevó otro (o ya no está): fuera de la compra, que no se ha cobrado.
            const nombre = this.lineas[linea].fila.nombre;
            this.poner(this.lineas.filter((_, i) => i !== linea));
            this.error = `${nombre} ya no está a la venta. No se ha cobrado nada: revisa lo demás.`;
            return;
        }
        this.lineaConError = linea;
        this.error = resultado.error;
    }

    cambiarCantidad(): void {
        this.error = '';
        this.lineaConError = null;
    }

    private poner(lineas: LineaCompra[]): void {
        this.lineas = lineas;
        this.enLaCompra = new Set(lineas.flatMap((linea) => linea.ids));
        this.error = '';
        this.lineaConError = null;
    }
}
