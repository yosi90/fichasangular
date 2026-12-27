import { Component, ElementRef, EventEmitter, Input, OnChanges, Output, SimpleChanges, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatTooltipModule } from '@angular/material/tooltip';
import { FilaMercancia, FiltrosMercancia, PaginaMercancia, PoblacionDetalle, TiendaPoblacion, VistaPoblacion } from 'src/app/interfaces/comercio';
import { ComercioService } from 'src/app/services/comercio.service';
import { casosDelDetalle, nombresDeTiendas, textoDetalle } from 'src/app/services/utils/comercio-texto';
import { formatoNumero, textoPrecio } from 'src/app/services/utils/equipo-texto';
import { mensajeDeError } from 'src/app/services/utils/error-api';
import { MARCA_MANUAL_NO_ADMITIDO, ManualesDeLaCampana } from 'src/app/services/utils/manuales-campana';
import { minusculaInicial } from 'src/app/services/utils/formato-registros';
import { redondearCentesimas } from 'src/app/services/utils/normalizacion';
import { AlDejarDeEscribir } from 'src/app/services/utils/teclado';

const FILAS_POR_PAGINA = 25;
/** Lo mágico que ve el jugador antes de «Ver las N», con lo corriente debajo. */
const FILAS_DE_MUESTRA = 4;
/** De lo corriente el jugador solo sabe hasta diez: «10 o más». */
const UNIDADES_A_OJO = 10;
/** Desde aquí la cuenta exacta tampoco le dice nada al máster: de lo barato, una ciudad vende millones. */
const UNIDADES_DE_SOBRA = 1000;

/** Una tabla del mostrador: lo mágico o lo corriente, con su página. */
interface BloqueMostrador {
    magica: boolean;
    limite: number;
    offset: number;
    pagina: PaginaMercancia | null;
    cargando: boolean;
    error: string;
    /** La última petición: la respuesta de una anterior no se pinta. */
    peticion: number;
}

function bloque(magica: boolean, limite = FILAS_POR_PAGINA): BloqueMostrador {
    return { magica, limite, offset: 0, pagina: null, cargando: false, error: '', peticion: 0 };
}

/**
 * Las tiendas de una población y lo que tienen (lienzo «Rol: tiendas por población», «Población» y «Comprar»): las tiendas
 * a la izquierda y la mercancía por páginas. El máster (`vista: 'master'`) ve una tabla con el conmutador Mágico/Corriente,
 * cambia el precio en la fila y quita piezas; el jugador, lo mágico y debajo lo corriente, con «Añadir». Pide ella las
 * páginas; lo que se hace con cada fila lo guarda quien la usa, que sube `revision` para que se vuelva a leer.
 */
@Component({
    selector: 'app-mostrador',
    templateUrl: './mostrador.component.html',
    styleUrls: ['./mostrador.component.sass'],
    imports: [FormsModule, MatButtonModule, MatIconModule, MatMenuModule, MatTooltipModule],
})
export class MostradorComponent implements OnChanges {
    @Input({ required: true }) poblacion!: PoblacionDetalle;
    @Input() vista: VistaPoblacion = 'jugador';
    /** Para comprar: lo mágico y debajo lo corriente, con «Añadir» (el jugador, y el máster por un personaje). */
    @Input() compra = false;
    /** Si se cambia el precio y se quitan piezas (el máster en su población). */
    @Input() gestiona = false;
    /** Sube cuando hay que volver a leer (algo se compró, se cambió o pasaron días). */
    @Input() revision = 0;
    /** «Ver lo nuevo»: sube para enseñar solo lo que llegó en el último paso. */
    @Input() verNuevas = 0;
    /** Los ids de las piezas mágicas que ya van en la compra. */
    @Input() enLaCompra: ReadonlySet<string> = new Set();
    @Input() deshabilitado = false;
    /** Para comprar: los manuales de los que puede salir lo que se lleva; sin ellos, cualquiera. */
    @Input() manuales: ManualesDeLaCampana | null = null;
    @Output() readonly anadir = new EventEmitter<FilaMercancia>();
    /** El precio nuevo de esas piezas; `null`, vuelve el suyo. */
    @Output() readonly cambiarPrecio = new EventEmitter<{ fila: FilaMercancia; precio: number | null; }>();
    @Output() readonly quitar = new EventEmitter<FilaMercancia>();

    @ViewChild('cuerpo') cuerpo?: ElementRef<HTMLElement>;

    readonly textoPrecio = textoPrecio;
    readonly marcaManual = MARCA_MANUAL_NO_ADMITIDO;
    readonly textoDetalle = textoDetalle;
    readonly casosDelDetalle = casosDelDetalle;
    readonly minusculaInicial = minusculaInicial;
    tienda: string | null = null;
    busqueda = '';
    filtrosAbiertos = false;
    orden: NonNullable<FiltrosMercancia['orden']> = 'tienda';
    precioMaximo: number | null = null;
    soloNuevas = false;
    bloques: BloqueMostrador[] = [];
    /** La fila cuyo precio se está cambiando (su primer id) y lo que se ha escrito. */
    editando: string | null = null;
    precioNuevo: number | null = null;
    private readonly alParar = new AlDejarDeEscribir();

    constructor(private comercio: ComercioService) { }

    ngOnChanges(cambios: SimpleChanges): void {
        const otra = cambios['poblacion'] && cambios['poblacion'].previousValue?.id !== this.poblacion?.id;
        if (otra || cambios['vista']) {
            this.tienda = null;
            this.bloques = this.bloquesDeInicio();
            this.cargar();
            return;
        }
        if (cambios['verNuevas'] && this.verNuevas > 0) {
            this.soloNuevas = true;
            this.filtrosAbiertos = true;
            this.tienda = null;
            this.ponerMagica(true);
            return;
        }
        if (cambios['revision']) {
            this.editando = null;
            this.cargar();
        }
    }

    // Lo que se ve

    /** Las tiendas, con las cuentas de lo que se busca (si ya ha llegado una página). */
    get tiendas(): TiendaPoblacion[] {
        const cuentas = this.bloques.find((b) => b.pagina)?.pagina?.tiendas;
        return this.poblacion.tiendas.map((tienda) => {
            const cuenta = cuentas?.find((otra) => otra.clave === tienda.clave);
            return cuentas ? { ...tienda, magicas: cuenta?.magicas ?? 0, corrientes: cuenta?.corrientes ?? 0 } : tienda;
        });
    }

    get tiendasConMagia(): TiendaPoblacion[] {
        return this.tiendas.filter((tienda) => this.vendeMagia(tienda.clave));
    }

    get tiendasCorrientes(): TiendaPoblacion[] {
        return this.tiendas.filter((tienda) => !this.vendeMagia(tienda.clave));
    }

    get totalMagicas(): number {
        return this.bloques.find((b) => b.magica && b.pagina && this.tienda === null)?.pagina?.total
            ?? this.poblacion.tiendas.reduce((total, tienda) => total + tienda.magicas, 0);
    }

    get nombreTienda(): string {
        return this.poblacion.tiendas.find((tienda) => tienda.clave === this.tienda)?.nombre ?? 'Todas las tiendas';
    }

    /** Con una sola tabla se elige entre lo mágico y lo corriente; el jugador empieza viendo las dos. */
    get conConmutador(): boolean {
        return this.bloques.length === 1;
    }

    get magica(): boolean {
        return this.bloques[0]?.magica ?? true;
    }

    /** Las tablas con algo que enseñar: sin nada en las dos, se dice una sola vez. */
    get bloquesVisibles(): BloqueMostrador[] {
        const conAlgo = this.bloques.filter((b) => !b.pagina || b.pagina.total > 0 || b.error);
        return conAlgo.length > 0 ? conAlgo : this.bloques.slice(0, 1);
    }

    get hayFiltros(): boolean {
        return this.soloNuevas || this.precioMaximo !== null || this.orden !== 'tienda';
    }

    /** Si puede volver a ver las dos tablas. */
    get puedeVerTodo(): boolean {
        return this.conConmutador && (this.vista === 'jugador' || this.compra);
    }

    get verTienda(): boolean {
        return this.tienda === null;
    }

    nombresTiendas(fila: FilaMercancia): string {
        return nombresDeTiendas(fila.tiendas, this.poblacion.tiendas);
    }

    textoUnidades(fila: FilaMercancia): string {
        if (fila.unidades === null)
            return 'Las que haga falta';
        if (this.vista === 'jugador' && fila.unidades >= UNIDADES_A_OJO)
            return '10 o más';
        if (fila.unidades > UNIDADES_DE_SOBRA)
            return `Más de ${formatoNumero(UNIDADES_DE_SOBRA)}`;
        return formatoNumero(fila.unidades);
    }

    /** «1-25 de 118». */
    textoPagina(b: BloqueMostrador): string {
        const total = b.pagina?.total ?? 0;
        const hasta = Math.min(b.offset + (b.pagina?.mercancia.length ?? 0), total);
        return `${b.offset + 1}-${hasta} de ${formatoNumero(total)}`;
    }

    /** Una pieza de un manual que no admite su campaña: el jugador la ve en la tienda, pero no se la puede llevar. */
    noAdmitida(fila: FilaMercancia): boolean {
        return this.manuales?.admiteTodos(fila.manuales) === false;
    }

    /** Cuántas piezas iguales le quedan por meter en la compra; de lo que no se compra una a una no se lleva la cuenta aquí. */
    quedan(fila: FilaMercancia): number {
        return fila.seCompraCon === 'mercancia' ? fila.ids.filter((id) => !this.enLaCompra.has(id)).length : 1;
    }

    // Acciones

    elegirTienda(clave: string | null): void {
        this.tienda = clave || null;
        const elegida = this.poblacion.tiendas.find((tienda) => tienda.clave === this.tienda);
        // Una tienda sin nada mágico enseña lo corriente (y al revés), sin tener que cambiarlo a mano.
        if (this.conConmutador && elegida && (this.magica ? elegida.magicas : elegida.corrientes) < 1)
            this.bloques = [bloque(!this.magica)];
        this.desdeElPrincipio();
    }

    ponerMagica(magica: boolean): void {
        this.bloques = [bloque(magica)];
        this.cargar();
    }

    /** «Ver también lo corriente»: el jugador vuelve a ver las dos tablas. */
    verTodo(): void {
        this.bloques = this.bloquesDeInicio();
        this.cargar();
    }

    buscar(texto: string): void {
        this.busqueda = texto;
        this.filtrar();
    }

    filtrar(): void {
        this.alPrincipio();
        this.alParar.esperar(() => this.cargar());
    }

    quitarFiltros(): void {
        this.soloNuevas = false;
        this.precioMaximo = null;
        this.orden = 'tienda';
        this.desdeElPrincipio();
    }

    pasarPagina(b: BloqueMostrador, sentido: 1 | -1): void {
        b.offset = Math.max(0, b.offset + sentido * b.limite);
        void this.cargarBloque(b);
        this.cuerpo?.nativeElement.scrollIntoView?.({ block: 'nearest' });
    }

    reintentar(b: BloqueMostrador): void {
        void this.cargarBloque(b);
    }

    editarPrecio(fila: FilaMercancia): void {
        this.editando = fila.ids[0];
        this.precioNuevo = fila.precio;
        setTimeout(() => this.cuerpo?.nativeElement.querySelector<HTMLInputElement>('[data-precio]')?.select());
    }

    guardarPrecio(fila: FilaMercancia): void {
        const vacio = this.precioNuevo === null || `${this.precioNuevo}`.trim() === '';
        const precio = Number(this.precioNuevo);
        if (!vacio && !(Number.isFinite(precio) && precio >= 0))
            return;
        if (!vacio && precio === fila.precio) {
            this.editando = null;
            return;
        }
        this.cambiarPrecio.emit({ fila, precio: vacio ? null : redondearCentesimas(precio) });
    }

    cancelarPrecio(evento: Event): void {
        evento.stopPropagation();
        this.editando = null;
    }

    private vendeMagia(clave: string): boolean {
        return (this.poblacion.tiendas.find((tienda) => tienda.clave === clave)?.magicas ?? 0) > 0;
    }

    private bloquesDeInicio(): BloqueMostrador[] {
        return this.vista === 'master' && !this.compra ? [bloque(true)] : [bloque(true, FILAS_DE_MUESTRA), bloque(false)];
    }

    private alPrincipio(): void {
        this.bloques.forEach((b) => b.offset = 0);
    }

    private desdeElPrincipio(): void {
        this.alPrincipio();
        this.alParar.cancelar();
        this.cargar();
    }

    private cargar(): void {
        this.bloques.forEach((b) => void this.cargarBloque(b));
    }

    private async cargarBloque(b: BloqueMostrador): Promise<void> {
        const peticion = ++b.peticion;
        b.cargando = true;
        b.error = '';
        try {
            const pagina = await this.comercio.mercancia(this.poblacion.idCampana, this.poblacion.id, {
                limit: b.limite, offset: b.offset, orden: this.orden, buscar: this.busqueda.trim(), tienda: this.tienda, magica: b.magica,
                nuevas: this.soloNuevas, precioMaximo: Number(this.precioMaximo) > 0 ? Number(this.precioMaximo) : null, vista: this.vista,
            });
            if (peticion !== b.peticion)
                return;
            // Al quitar la última fila de una página, se enseña la anterior.
            if (pagina.mercancia.length < 1 && b.offset > 0) {
                b.offset = Math.max(0, b.offset - b.limite);
                void this.cargarBloque(b);
                return;
            }
            b.pagina = pagina;
        } catch (error) {
            if (peticion === b.peticion)
                b.error = mensajeDeError(error, 'No se ha podido leer lo que hay en las tiendas.');
        } finally {
            if (peticion === b.peticion)
                b.cargando = false;
        }
    }
}
