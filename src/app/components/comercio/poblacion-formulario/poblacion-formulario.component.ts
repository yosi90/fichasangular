import { NgTemplateOutlet } from '@angular/common';
import { AfterViewInit, Component, ElementRef, EventEmitter, Input, OnInit, Output, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { firstValueFrom, take } from 'rxjs';
import { OpcionesPoblacion, PedidoPoblacion, PoblacionDetalle, TamanoPoblacionOpcion } from 'src/app/interfaces/comercio';
import { ComercioService } from 'src/app/services/comercio.service';
import { ManualService } from 'src/app/services/manual.service';
import { textoMezcla } from 'src/app/services/utils/comercio-texto';
import { formatoNumero, textoPrecio } from 'src/app/services/utils/equipo-texto';
import { compararTexto } from 'src/app/services/utils/orden-texto';

interface OpcionTexto {
    clave: string;
    nombre: string;
}

/**
 * «Nueva población» y «Cambiar» (lienzo «Rol: tiendas por población», «Nueva»): lo que se elige de ella; lo que no se
 * toca sale al azar. Un `<dialog>` modal nativo; dentro solo hay controles nativos, porque los paneles de Material se
 * abrirían por detrás. Con `poblacion`, la hace de nuevo con sus datos de ahora. Guarda ella y devuelve la población.
 */
@Component({
    selector: 'app-poblacion-formulario',
    templateUrl: './poblacion-formulario.component.html',
    styleUrls: ['./poblacion-formulario.component.sass'],
    imports: [FormsModule, MatButtonModule, MatIconModule, NgTemplateOutlet],
})
export class PoblacionFormularioComponent implements OnInit, AfterViewInit {
    @Input({ required: true }) idCampana!: number;
    /** La que se hace de nuevo; sin ella, una nueva. */
    @Input() poblacion: PoblacionDetalle | null = null;
    @Output() readonly hecha = new EventEmitter<PoblacionDetalle>();
    @Output() readonly cerrada = new EventEmitter<void>();
    @ViewChild('dialogo', { static: true }) dialogo!: ElementRef<HTMLDialogElement>;

    readonly textoPrecio = textoPrecio;
    readonly textoMezcla = textoMezcla;
    opciones: OpcionesPoblacion | null = null;
    errorOpciones = '';
    manuales: OpcionTexto[] = [];
    guardando = false;
    error = '';

    tamano: string | null = null;
    nombre = '';
    habitantes: number | null = null;
    puerto: boolean | null = null;
    raza: string | null = null;
    mezcla: string | null = null;
    sobra: string[] = [];
    falta: string[] = [];
    malditos: number | null = null;
    manualesElegidos: string[] = [];
    semilla = '';

    constructor(private comercio: ComercioService, private manualSvc: ManualService) { }

    ngOnInit(): void {
        const master = this.poblacion?.master;
        if (this.poblacion && master) {
            const { tamano, habitantes, puerto } = this.poblacion.datos;
            Object.assign(this, {
                tamano, habitantes, puerto, raza: master.razas[0]?.raza ?? null, mezcla: master.mezcla || null, sobra: [...master.sobra],
                falta: [...master.falta], malditos: master.malditos, manualesElegidos: master.manuales.map(String), semilla: master.semilla,
            });
        }
        void this.cargarOpciones();
        void this.cargarManuales();
    }

    ngAfterViewInit(): void {
        const dialogo = this.dialogo.nativeElement;
        if (!dialogo.open && typeof dialogo.showModal === 'function')
            dialogo.showModal();
    }

    get titulo(): string {
        return this.poblacion ? 'Cambiar cómo es' : 'Nueva población';
    }

    get tamanoElegido(): TamanoPoblacionOpcion | null {
        return this.opciones?.tamanos.find((t) => t.nombre === this.tamano) ?? null;
    }

    get pistaHabitantes(): string {
        const tamano = this.tamanoElegido;
        if (!tamano)
            return 'Al azar';
        return tamano.habitantesMaximo === null
            ? `Al azar, más de ${formatoNumero(tamano.habitantesMinimo - 1)}`
            : `Al azar, de ${formatoNumero(tamano.habitantesMinimo)} a ${formatoNumero(tamano.habitantesMaximo)}`;
    }

    get mercancias(): OpcionTexto[] {
        return this.opciones?.mercancias ?? [];
    }

    nombreDe(opciones: OpcionTexto[], clave: string): string {
        return opciones.find((opcion) => opcion.clave === clave)?.nombre ?? clave;
    }

    /** Lo que aún se puede añadir a «Sobra» o a «Falta»: lo que no está en ninguna de las dos. */
    get mercanciasLibres(): OpcionTexto[] {
        return this.mercancias.filter((m) => !this.sobra.includes(m.clave) && !this.falta.includes(m.clave));
    }

    get manualesLibres(): OpcionTexto[] {
        return this.manuales.filter((m) => !this.manualesElegidos.includes(m.clave));
    }

    elegirTamano(nombre: string): void {
        if (nombre !== this.tamano)
            this.habitantes = null;
        this.tamano = nombre;
    }

    /** Añade lo elegido en el desplegable «Añadir» y lo deja como estaba. */
    anadir(lista: string[], desplegable: HTMLSelectElement): void {
        if (desplegable.value && !lista.includes(desplegable.value))
            lista.push(desplegable.value);
        desplegable.value = '';
    }

    quitar(lista: string[], clave: string): void {
        const indice = lista.indexOf(clave);
        if (indice >= 0)
            lista.splice(indice, 1);
    }

    async guardar(): Promise<void> {
        if (this.guardando)
            return;
        this.guardando = true;
        this.error = '';
        try {
            const pedido = this.pedido();
            const poblacion = this.poblacion
                ? await this.comercio.cambiar(this.idCampana, this.poblacion.id, { revision: this.poblacion.revision, rehacer: pedido })
                : await this.comercio.crear(this.idCampana, this.sinVacios({ ...pedido, nombre: this.nombre.trim() || null }));
            this.hecha.emit(poblacion);
            this.cerrar();
        } catch (error: any) {
            this.error = `${error?.message ?? ''}` || 'No se ha podido guardar.';
        } finally {
            this.guardando = false;
        }
    }

    cerrar(): void {
        const dialogo = this.dialogo.nativeElement;
        if (dialogo.open)
            dialogo.close();
        else
            this.cerrada.emit();
    }

    /** Esc no la cierra mientras guarda. */
    alCancelar(evento: Event): void {
        if (this.guardando)
            evento.preventDefault();
    }

    async cargarOpciones(): Promise<void> {
        this.errorOpciones = '';
        try {
            this.opciones = await this.comercio.opciones();
        } catch (error: any) {
            this.errorOpciones = `${error?.message ?? ''}` || 'No se ha podido leer lo que se puede pedir.';
        }
    }

    /** Los manuales de más para lo corriente; si no llegan, el resto del formulario sirve igual. */
    private async cargarManuales(): Promise<void> {
        try {
            const manuales = await firstValueFrom(this.manualSvc.getManuales().pipe(take(1)));
            this.manuales = (manuales ?? []).map((m) => ({ clave: `${m.Id}`, nombre: m.Nombre })).sort((a, b) => compararTexto(a.nombre, b.nombre));
        } catch {
            this.manuales = [];
        }
    }

    private pedido(): Omit<PedidoPoblacion, 'nombre'> {
        return {
            tamano: this.tamano, habitantes: this.entero(this.habitantes), puerto: this.puerto, raza: this.raza || null, mezcla: this.mezcla || null,
            sobra: this.sobra.length > 0 ? this.sobra : null, falta: this.falta.length > 0 ? this.falta : null, malditos: this.entero(this.malditos),
            manuales: this.manualesElegidos.length > 0 ? this.manualesElegidos.map(Number) : null, semilla: this.semilla.trim() || null,
        };
    }

    private entero(valor: number | null): number | null {
        return valor === null || `${valor}`.trim() === '' || !Number.isFinite(Number(valor)) ? null : Math.trunc(Number(valor));
    }

    /** Al crearla, lo que no se ha tocado no se manda: sale al azar. */
    private sinVacios<T extends object>(pedido: T): T {
        return Object.fromEntries(Object.entries(pedido).filter(([, valor]) => valor !== null)) as T;
    }
}
