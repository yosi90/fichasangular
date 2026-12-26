import { AfterViewInit, Component, ElementRef, EventEmitter, Input, OnDestroy, OnInit, Output, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { Subject, Subscription, catchError, debounceTime, map, of, switchMap } from 'rxjs';
import { AnadirPiezaDto, TiendaPoblacion } from 'src/app/interfaces/comercio';
import { EquipoService } from 'src/app/services/equipo.service';
import { abrirDialogo, cerrarDialogo } from 'src/app/services/utils/dialogo';
import { mensajeDeError } from 'src/app/services/utils/error-api';
import { redondearCentesimas, toNumberOrNull } from 'src/app/services/utils/normalizacion';
import { ESPERA_AL_ESCRIBIR_MS } from 'src/app/services/utils/teclado';
import { PiezaTienda, construirCompra, esAMedida } from 'src/app/services/utils/tienda-equipo';

interface ObjetoMaldito {
    id: number;
    nombre: string;
}

/**
 * Poner algo en una tienda (el máster): dónde, a cuánto, cuántas y, si es mágico, lo que es de verdad. La pieza llega ya
 * elegida del catálogo; sin ella, es algo sin ficha, con su nombre y su precio. Un `<dialog>` con controles nativos.
 */
@Component({
    selector: 'app-pieza-nueva',
    templateUrl: './pieza-nueva.component.html',
    styleUrls: ['../poblacion-formulario/poblacion-formulario.component.sass'],
    imports: [FormsModule, MatButtonModule],
})
export class PiezaNuevaComponent implements OnInit, AfterViewInit, OnDestroy {
    @Input() pieza: PiezaTienda | null = null;
    @Input() tiendas: TiendaPoblacion[] = [];
    /** La guarda en la población; si falla, el error se enseña aquí. */
    @Input() guardar: (pieza: AnadirPiezaDto) => Promise<void> = async () => undefined;
    @Output() readonly cerrada = new EventEmitter<void>();
    @ViewChild('dialogo', { static: true }) dialogo!: ElementRef<HTMLDialogElement>;

    nombre = '';
    precio: number | null = null;
    tienda = '';
    cantidad = 1;
    siempre = false;
    guardando = false;
    error = '';
    busquedaMaldita = '';
    malditas: ObjetoMaldito[] = [];
    maldita: number | null = null;
    private readonly buscar$ = new Subject<string>();
    private suscripcion?: Subscription;

    constructor(private equipo: EquipoService) { }

    ngOnInit(): void {
        this.cantidad = this.pieza?.cantidad ?? 1;
        this.suscripcion = this.buscar$.pipe(
            debounceTime(ESPERA_AL_ESCRIBIR_MS),
            switchMap((q) => this.equipo.getObjetos({ q, maldito: true, limit: 100 }).pipe(
                map((pagina) => pagina.items.map((objeto) => ({ id: objeto.Id, nombre: objeto.Nombre }))),
                catchError(() => of([])),
            )),
        ).subscribe((malditas) => {
            this.malditas = malditas;
            if (!malditas.some((objeto) => objeto.id === this.maldita))
                this.maldita = null;
        });
    }

    ngAfterViewInit(): void {
        abrirDialogo(this.dialogo.nativeElement);
    }

    ngOnDestroy(): void {
        this.suscripcion?.unsubscribe();
    }

    get titulo(): string {
        return this.pieza ? this.pieza.articulo.nombre + (this.pieza.bonificadorMejora > 0 ? ` +${this.pieza.bonificadorMejora}` : '') : 'Algo que no está en el catálogo';
    }

    /** Lo que hay siempre es lo corriente del catálogo tal cual: ni mágico ni a medida. */
    get puedeSerSiempre(): boolean {
        return !!this.pieza && !this.esMagica && !esAMedida(this.pieza);
    }

    get esMagica(): boolean {
        return !!this.pieza && (this.pieza.articulo.magico || this.pieza.bonificadorMejora > 0 || this.pieza.aptitudes.length > 0);
    }

    get motivo(): string | null {
        const precio = this.precioPuesto;
        if (!this.pieza) {
            if (this.nombre.trim().length < 1)
                return 'Pon qué es.';
            if (precio === null)
                return 'Pon cuánto cuesta.';
            if (!this.tienda)
                return 'Elige la tienda.';
        }
        if (precio !== null && !(precio >= 0))
            return 'El precio no puede ser negativo.';
        return Number.isInteger(Number(this.cantidad)) && Number(this.cantidad) >= 1 ? null : 'Pon cuántas hay.';
    }

    /** Al abrirlo, los primeros malditos del catálogo, sin tener que buscar. */
    verMalditas(): void {
        if (this.malditas.length < 1)
            this.buscar$.next(this.busquedaMaldita.trim());
    }

    escribirMaldita(texto: string): void {
        this.busquedaMaldita = texto;
        this.buscar$.next(texto.trim());
    }

    async confirmar(): Promise<void> {
        if (this.guardando || this.motivo)
            return;
        this.guardando = true;
        this.error = '';
        try {
            const precio = this.precioPuesto;
            const pieza = this.pieza ? construirCompra(0, [this.pieza]).piezas[0] : null;
            if (pieza) {
                // En una tienda no la lleva nadie puesta, y las que hay las dice su `cantidad`.
                delete pieza.equipado;
                pieza.cantidad = 1;
            }
            await this.guardar({
                ...(pieza ? { pieza } : { nombre: this.nombre.trim() }),
                ...(precio !== null ? { precio } : {}),
                ...(this.tienda ? { tienda: this.tienda } : {}),
                // Lo que no tiene ficha se encuentra siempre: no se cuenta.
                ...(!pieza ? {} : this.siempre && this.puedeSerSiempre ? { siempre: true } : { cantidad: Number(this.cantidad) }),
                ...(this.maldita && this.esMagica ? { maldita: this.maldita } : {}),
            });
            this.cerrar();
        } catch (error) {
            this.error = mensajeDeError(error, 'No se ha podido poner en la tienda.');
        } finally {
            this.guardando = false;
        }
    }

    cerrar(): void {
        cerrarDialogo(this.dialogo.nativeElement, () => this.cerrada.emit());
    }

    alCancelar(evento: Event): void {
        if (this.guardando)
            evento.preventDefault();
    }

    private get precioPuesto(): number | null {
        const precio = toNumberOrNull(this.precio);
        return precio === null ? null : redondearCentesimas(precio);
    }
}
