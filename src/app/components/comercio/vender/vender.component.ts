import { Component, Input, OnChanges } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ConsultaVentas, PiezaALaVenta } from 'src/app/interfaces/comercio';
import { nombreDePieza } from 'src/app/services/utils/comercio-texto';
import { textoPrecio } from 'src/app/services/utils/equipo-texto';
import { toInt } from 'src/app/services/utils/normalizacion';
import type { TiendaDeSesion } from '../tienda-de-sesion';

interface PiezaElegida {
    idPersonajeEquipo: number;
    cantidad: number;
}

/** Lo que se espera al escribir una cantidad antes de volver a preguntar, en milisegundos. */
const ESPERA_AL_ESCRIBIR = 300;

/**
 * «Vender» (lienzo «Rol: tiendas por población», «Vender»): lo que lleva, lo que le dan y, si no se lo compran, por qué. Lo
 * dice todo la API (`ventas/consulta`): cada cambio vuelve a preguntar con lo elegido en su orden, porque el dinero que se
 * va en una pieza ya no queda para la siguiente. De un montón se vende lo que le compran.
 */
@Component({
    selector: 'app-vender',
    templateUrl: './vender.component.html',
    styleUrls: ['./vender.component.sass'],
    imports: [FormsModule, MatButtonModule, MatIconModule, MatTooltipModule],
})
export class VenderComponent implements OnChanges {
    @Input({ required: true }) tienda!: TiendaDeSesion;
    @Input() revision = 0;

    readonly textoPrecio = textoPrecio;
    consulta: ConsultaVentas | null = null;
    elegidas: PiezaElegida[] = [];
    cargando = false;
    error = '';
    errorAlVender = '';
    private peticion = 0;
    private espera: ReturnType<typeof setTimeout> | null = null;

    ngOnChanges(): void {
        if (!this.tienda.motivoSinTienda && !this.vendiendo)
            void this.preguntar();
    }

    /** Mientras se apuntan las ventas, una detrás de otra. */
    vendiendo = false;

    /** En el orden de su equipo, para que al elegir una no cambien de sitio. */
    get piezas(): PiezaALaVenta[] {
        const orden = new Map((this.tienda.datos.pj()?.Equipo ?? []).map((pieza, indice) => [pieza.id, indice]));
        return [...this.consulta?.piezas ?? []].sort((a, b) => (orden.get(a.idPersonajeEquipo) ?? 0) - (orden.get(b.idPersonajeEquipo) ?? 0));
    }

    /** Las que se venden: las elegidas de las que le compran algo. */
    get ventas(): PiezaALaVenta[] {
        return this.elegidas.map(({ idPersonajeEquipo }) => this.consulta?.piezas.find((pieza) => pieza.idPersonajeEquipo === idPersonajeEquipo))
            .filter((pieza): pieza is PiezaALaVenta => !!pieza && pieza.elegida && pieza.compran > 0);
    }

    get motivo(): string {
        if (this.ventas.length < 1)
            return 'Elige lo que vende.';
        return this.cargando ? 'Preguntando lo que le dan…' : '';
    }

    nombre(pieza: PiezaALaVenta): string {
        return nombreDePieza(this.deLaFicha(pieza.idPersonajeEquipo), pieza.nombre);
    }

    /** Cuántas tiene, de la ficha (la consulta dice cuántas se piden). */
    tiene(pieza: PiezaALaVenta): number {
        return Math.max(1, toInt(this.deLaFicha(pieza.idPersonajeEquipo)?.cantidad, pieza.cantidad));
    }

    eleccion(pieza: PiezaALaVenta): PiezaElegida | null {
        return this.elegidas.find((elegida) => elegida.idPersonajeEquipo === pieza.idPersonajeEquipo) ?? null;
    }

    elegir(pieza: PiezaALaVenta): void {
        this.elegidas = [...this.elegidas, { idPersonajeEquipo: pieza.idPersonajeEquipo, cantidad: this.tiene(pieza) }];
        void this.preguntar();
    }

    quitar(pieza: PiezaALaVenta): void {
        this.elegidas = this.elegidas.filter((elegida) => elegida.idPersonajeEquipo !== pieza.idPersonajeEquipo);
        void this.preguntar();
    }

    cambiarCantidad(pieza: PiezaALaVenta, valor: number | null): void {
        const elegida = this.eleccion(pieza);
        const cantidad = Math.trunc(Number(valor));
        if (!elegida || !(cantidad >= 1))
            return;
        elegida.cantidad = Math.min(cantidad, this.tiene(pieza));
        if (this.espera !== null)
            clearTimeout(this.espera);
        this.espera = setTimeout(() => void this.preguntar(), ESPERA_AL_ESCRIBIR);
    }

    async preguntar(): Promise<void> {
        const peticion = ++this.peticion;
        this.cargando = true;
        this.error = '';
        try {
            const consulta = await this.tienda.comercio.consultarVentas(this.tienda.idPersonaje, this.tienda.poblacion?.id ?? null, this.elegidas);
            if (peticion !== this.peticion)
                return;
            this.consulta = consulta;
            // Lo que ya no lleva (lo acaba de vender) deja de estar elegido.
            this.elegidas = this.elegidas.filter((elegida) => consulta.piezas.some((pieza) => pieza.idPersonajeEquipo === elegida.idPersonajeEquipo));
        } catch (error: any) {
            if (peticion === this.peticion)
                this.error = `${error?.message ?? ''}` || 'No se ha podido preguntar lo que le dan.';
        } finally {
            if (peticion === this.peticion)
                this.cargando = false;
        }
    }

    /** Un evento por pieza, uno detrás de otro; si uno falla, dice cuántas se vendieron. */
    async vender(): Promise<void> {
        const ventas = this.ventas;
        if (this.motivo || this.tienda.guardando || this.vendiendo)
            return;
        const idPoblacion = this.tienda.poblacion?.id;
        const cobrado = this.consulta?.total ?? 0;
        this.errorAlVender = '';
        this.vendiendo = true;
        for (let i = 0; i < ventas.length; i++) {
            const { idPersonajeEquipo, compran } = ventas[i];
            const resultado = await this.tienda.apuntar({
                tipo: 'venta', idPersonajeEquipo, cantidad: compran, ...(idPoblacion ? { idPoblacion } : {}),
            }, `Vendido por ${textoPrecio(cobrado)}.`);
            if (!resultado.hecho) {
                this.errorAlVender = i > 0 ? `Se han vendido ${i} de ${ventas.length}. ${resultado.error}` : resultado.error;
                break;
            }
            this.elegidas = this.elegidas.filter((elegida) => elegida.idPersonajeEquipo !== idPersonajeEquipo);
        }
        this.vendiendo = false;
        await this.preguntar();
    }

    private deLaFicha(id: number) {
        return (this.tienda.datos.pj()?.Equipo ?? []).find((pieza) => pieza.id === id) ?? null;
    }
}
