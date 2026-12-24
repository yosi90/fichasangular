import { AfterViewInit, ChangeDetectorRef, Component, EventEmitter, OnDestroy, Output, ViewChild } from '@angular/core';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';
import { MatTableDataSource } from '@angular/material/table';
import { Subscription } from 'rxjs';
import { textoManualListado } from 'src/app/components/detalles/ficha';
import { LineaDeSangreCatalogo } from 'src/app/interfaces/linea-de-sangre';
import { LineaDeSangreService } from 'src/app/services/linea-de-sangre.service';
import { porFuerza } from 'src/app/services/utils/lineas-de-sangre';
import { normalizarTexto } from 'src/app/services/utils/normalizacion';
import { ordenarEnEspanol } from 'src/app/services/utils/orden-tabla';
import { mayusculaInicial } from 'src/app/services/utils/formato-registros';
import { textosDistintos } from 'src/app/services/utils/orden-texto';
import { ListadoBuscable } from '../listado-cabecera/listado-cabecera.component';

/** Una fila del catálogo de líneas de sangre. */
export interface FilaLineaDeSangre {
    linea: LineaDeSangreCatalogo;
    Nombre: string;
    Origen: string;
    Fuerza: string;
    Manual: string;
}

const CUALQUIERA = 'Cualquiera';

/** El catálogo de las líneas de sangre: su origen, su fuerza y su manual. Lo que da cada una, en su detalle. */
@Component({
    selector: 'app-listado-lineas-de-sangre',
    templateUrl: './listado-lineas-de-sangre.component.html',
    styleUrls: ['./listado-lineas-de-sangre.component.sass'],
    standalone: false
})
export class ListadoLineasDeSangreComponent implements AfterViewInit, OnDestroy, ListadoBuscable {
    filas: FilaLineaDeSangre[] = [];
    origenes: string[] = [];
    fuerzas: string[] = [];
    manuales: string[] = [];
    defaultOrigen = CUALQUIERA;
    defaultFuerza = CUALQUIERA;
    defaultManual = CUALQUIERA;
    lineasDS = new MatTableDataSource<FilaLineaDeSangre>([]);
    readonly columnas = ['Nombre', 'Origen', 'Fuerza', 'Manual'];
    textoBusqueda = '';
    cargado = false;
    errorCarga = false;

    private mostrarHomebrew = false;
    private catalogoSub?: Subscription;

    @ViewChild(MatSort) orden!: MatSort;
    @ViewChild(MatPaginator) paginador!: MatPaginator;

    constructor(private cdr: ChangeDetectorRef, private lineasSvc: LineaDeSangreService) { }

    ngAfterViewInit(): void {
        this.cargar();
    }

    ngOnDestroy(): void {
        this.catalogoSub?.unsubscribe();
    }

    /** Lee las líneas (otra vez, con «Reintentar»). */
    cargar(): void {
        this.cargado = false;
        this.errorCarga = false;
        this.catalogoSub?.unsubscribe();
        this.catalogoSub = this.lineasSvc.getLineas().subscribe({
            next: (lineas) => {
                this.montar(lineas);
                this.cargado = true;
                this.cdr.detectChanges();
            },
            error: () => {
                this.cargado = true;
                this.errorCarga = true;
                this.cdr.detectChanges();
            },
        });
    }

    buscar(texto: string): void {
        this.textoBusqueda = texto ?? '';
        this.filtrar();
    }

    private montar(lineas: LineaDeSangreCatalogo[]): void {
        this.filas = lineas.map((linea) => ({
            linea,
            Nombre: linea.Nombre,
            Origen: linea.Origen,
            Fuerza: mayusculaInicial(linea.Fuerza),
            Manual: textoManualListado(linea.Manual, linea.Pagina),
        }));
        this.origenes = [CUALQUIERA, ...textosDistintos(lineas, (linea) => linea.Origen)];
        // En su orden (menor, intermedia y mayor), no en el alfabético.
        this.fuerzas = [CUALQUIERA, ...new Set([...lineas].sort(porFuerza).map((linea) => mayusculaInicial(linea.Fuerza)))];
        this.manuales = textosDistintos(lineas, (linea) => linea.Manual?.Nombre);
        this.filtrar();
    }

    /** El manual con su página, como lo pide `app-listado-manual`. */
    manualDe(fila: FilaLineaDeSangre): { Id?: number; Nombre?: string; Pagina: number; } {
        return { ...fila.linea.Manual, Pagina: fila.linea.Pagina };
    }

    get homebrewActivo(): boolean {
        return this.mostrarHomebrew;
    }

    get anuncioHomebrew(): string {
        return this.mostrarHomebrew ? 'Mostrando líneas homebrew' : 'Clic para mostrar líneas homebrew';
    }

    alternarHomebrew(): void {
        this.mostrarHomebrew = !this.mostrarHomebrew;
        this.filtrar();
    }

    get hayFiltros(): boolean {
        return this.textoBusqueda.trim() !== '' || this.mostrarHomebrew
            || [this.defaultOrigen, this.defaultFuerza, this.defaultManual].some((valor) => valor !== CUALQUIERA);
    }

    limpiarFiltros(): void {
        this.textoBusqueda = '';
        this.defaultOrigen = this.defaultFuerza = this.defaultManual = CUALQUIERA;
        this.mostrarHomebrew = false;
        this.filtrar();
    }

    filtrar(): void {
        const texto = normalizarTexto(this.textoBusqueda, true);
        const cumple = (filtro: string, valor: string | null | undefined) =>
            filtro === CUALQUIERA || normalizarTexto(valor) === normalizarTexto(filtro);
        const filtradas = this.filas.filter((fila) => normalizarTexto(fila.Nombre, true).includes(texto)
            && cumple(this.defaultOrigen, fila.Origen)
            && cumple(this.defaultFuerza, fila.Fuerza)
            && cumple(this.defaultManual, fila.linea.Manual?.Nombre)
            && (this.mostrarHomebrew || fila.linea.Oficial));
        this.lineasDS = new MatTableDataSource<FilaLineaDeSangre>(filtradas);
        this.lineasDS.paginator = this.paginador;
        this.lineasDS.sortingDataAccessor = (fila, propiedad) => propiedad === 'Fuerza'
            ? fila.linea.Plazos.length : `${(fila as any)?.[propiedad] ?? ''}`;
        setTimeout(() => {
            this.lineasDS.sort = this.orden;
            ordenarEnEspanol(this.lineasDS);
        }, 50);
    }

    @Output() lineaDetalles = new EventEmitter<LineaDeSangreCatalogo>();
    @Output() lineaSeleccionada = new EventEmitter<LineaDeSangreCatalogo>();
}
