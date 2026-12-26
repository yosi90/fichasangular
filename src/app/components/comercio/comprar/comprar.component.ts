import { Component, Input, OnChanges, SimpleChanges } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { FilaMercancia } from 'src/app/interfaces/comercio';
import { PersonajeCompraPiezaDto } from 'src/app/interfaces/personajes-api';
import { CompraSesionDto } from 'src/app/interfaces/sesiones';
import { nombresDeTiendas } from 'src/app/services/utils/comercio-texto';
import { textoPrecio, textoTamano } from 'src/app/services/utils/equipo-texto';
import { redondearCentesimas } from 'src/app/services/utils/normalizacion';
import { MostradorComponent } from '../mostrador/mostrador.component';
import type { TiendaDeSesion } from '../tienda-de-sesion';

/** Una línea de la compra: qué y cuántas. */
export interface LineaCompra {
    fila: FilaMercancia;
    cantidad: number;
}

/** Las piezas concretas que se lleva de lo que se compra una a una (lo mágico y lo que ha puesto el máster). */
function idsDe({ fila, cantidad }: LineaCompra): string[] {
    return fila.seCompraCon === 'mercancia' ? fila.ids.slice(0, Math.max(0, Number(cantidad) || 0)) : [];
}

/** Lo que se manda de cada línea y a qué línea corresponde cada índice de las tres listas (para señalar el error de la API). */
export function cuerpoDeLaCompra(lineas: readonly LineaCompra[]): { compra: CompraSesionDto; campos: Map<string, number>; } {
    const compra: CompraSesionDto = {};
    const campos = new Map<string, number>();
    lineas.forEach((suya, linea) => {
        const { fila, cantidad } = suya;
        if (fila.seCompraCon === 'mercancia') {
            idsDe(suya).forEach((id) => campos.set(`mercancia[${(compra.mercancia ??= []).push(id) - 1}]`, linea));
        } else if (fila.seCompraCon === 'piezas') {
            // Un lote (las flechas van de veinte en veinte) se compra entero.
            const pieza = { ...fila.pieza, cantidad: Math.max(1, Number(fila.pieza?.cantidad) || 1) * cantidad } as PersonajeCompraPiezaDto;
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
        return redondearCentesimas(this.lineas.reduce((total, linea) => total + this.precio(linea), 0));
    }

    get queda(): number {
        return redondearCentesimas(this.tienda.saldo - this.total);
    }

    get cuantas(): number {
        return this.lineas.reduce((total, linea) => total + this.unidades(linea), 0);
    }

    get motivo(): string {
        if (this.lineas.length < 1)
            return 'Todavía nada.';
        if (this.lineas.some((linea) => !(Number.isInteger(linea.cantidad) && linea.cantidad >= 1)))
            return 'Pon cuántas quiere de cada cosa.';
        const deMas = this.lineas.find((linea) => linea.cantidad > this.maximo(linea));
        if (deMas)
            return `De ${deMas.fila.nombre} solo quedan ${this.maximo(deMas)}.`;
        return this.queda < 0 ? 'No le llega el saldo para todo.' : '';
    }

    unidades(linea: LineaCompra): number {
        return Number(linea.cantidad) || 0;
    }

    /** Las que hay de lo que se compra una a una; de lo demás, lo que quede lo dice la API al comprar. */
    maximo(linea: LineaCompra): number {
        return linea.fila.seCompraCon === 'mercancia' ? linea.fila.ids.length : Infinity;
    }

    precio(linea: LineaCompra): number {
        return redondearCentesimas(linea.fila.precio * this.unidades(linea));
    }

    /** Dónde la compra y, si no es de tamaño Mediano, el suyo: dos piezas pueden llamarse igual. */
    lugares(linea: LineaCompra): string {
        return [textoTamano(linea.fila.detalle?.tamano), nombresDeTiendas(linea.fila.tiendas, this.tienda.poblacion?.tiendas ?? [])].filter(Boolean).join(' · ');
    }

    anadir(fila: FilaMercancia): void {
        const indice = this.lineas.findIndex((linea) => linea.fila.ids.some((id) => fila.ids.includes(id)));
        if (indice < 0)
            this.poner([...this.lineas, { fila, cantidad: 1 }]);
        else
            this.poner(this.lineas.map((linea, i) => i === indice ? { fila, cantidad: Math.min(this.unidades(linea) + 1, this.maximo({ fila, cantidad: 1 })) } : linea));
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
        this.poner(this.lineas);
    }

    private poner(lineas: LineaCompra[]): void {
        this.lineas = lineas;
        this.enLaCompra = new Set(lineas.flatMap(idsDe));
        this.error = '';
        this.lineaConError = null;
    }
}
