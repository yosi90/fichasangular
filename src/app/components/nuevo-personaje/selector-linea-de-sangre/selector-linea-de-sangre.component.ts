import { Component, EventEmitter, Input, OnChanges, OnDestroy, Output } from '@angular/core';
import { Subscription } from 'rxjs';
import { LineaDeSangreCatalogo } from 'src/app/interfaces/linea-de-sangre';
import { RacialDetalle } from 'src/app/interfaces/racial';
import { LineaDeSangreService } from 'src/app/services/linea-de-sangre.service';
import { RacialService } from 'src/app/services/racial.service';
import { ManualesDeLaCampana } from 'src/app/services/utils/manuales-campana';
import { nombreCortoDeLinea, porOrigenYFuerza, rasgosPorNivelDeLinea, textoPlazos } from 'src/app/services/utils/lineas-de-sangre';

/**
 * La línea de sangre del personaje que se crea: elegirla o quitarla, con su descripción, sus plazos y lo que da por nivel.
 * El catálogo se pide al abrir la lista; al elegir una se lee su rasgo entero, con su progresión.
 */
@Component({
    selector: 'app-selector-linea-de-sangre',
    templateUrl: './selector-linea-de-sangre.component.html',
    styleUrls: ['./selector-linea-de-sangre.component.sass'],
    standalone: false
})
export class SelectorLineaDeSangreComponent implements OnChanges, OnDestroy {
    @Input() linea: RacialDetalle | null = null;
    /** Si puede elegir una; si no (su campaña no las admite), solo quitar la que tenga. */
    @Input() permitida = true;
    /** Con niveles de clase ya no se cambia. */
    @Input() cerrada = false;
    /** Los manuales que admite la campaña; `null`, cualquiera. */
    @Input() manuales: ManualesDeLaCampana | null = null;
    @Output() elegida = new EventEmitter<RacialDetalle | null>();
    @Output() racialDetalles = new EventEmitter<number>();

    private catalogo: LineaDeSangreCatalogo[] = [];
    seleccion = 0;
    cargando = false;
    error = '';
    plazos = '';
    rasgos: LineaDeSangreCatalogo['Rasgos'] = [];
    readonly nombreCorto = nombreCortoDeLinea;

    private catalogoSub?: Subscription;
    private rasgoSub?: Subscription;

    constructor(private lineasSvc: LineaDeSangreService, private racialSvc: RacialService) { }

    ngOnChanges(): void {
        this.seleccion = Number(this.linea?.Id ?? 0);
        this.plazos = textoPlazos(this.linea?.Linea_de_sangre?.Plazos);
        this.rasgos = rasgosPorNivelDeLinea(this.linea);
    }

    ngOnDestroy(): void {
        this.catalogoSub?.unsubscribe();
        this.rasgoSub?.unsubscribe();
    }

    /** La que tiene, mientras la lista no la traiga (la creación recuperada). */
    get fueraDeLaLista(): RacialDetalle | null {
        return this.linea && !(this.permitida && this.lineas.some((linea) => linea.Id === Number(this.linea?.Id))) ? this.linea : null;
    }

    get lineas(): LineaDeSangreCatalogo[] {
        return this.manuales?.ofrecidos(this.catalogo) ?? this.catalogo;
    }

    cargarCatalogo(abierto: boolean): void {
        if (!abierto || !this.permitida || this.cargando || this.catalogo.length > 0)
            return;
        this.cargando = true;
        this.error = '';
        this.catalogoSub = this.lineasSvc.getLineas().subscribe({
            next: (lineas) => {
                this.catalogo = [...lineas].sort(porOrigenYFuerza);
                this.cargando = false;
            },
            error: () => {
                this.cargando = false;
                this.error = 'No se pudieron cargar las líneas de sangre.';
            },
        });
    }

    elegir(id: number): void {
        this.rasgoSub?.unsubscribe();
        this.error = '';
        this.seleccion = id;
        if (id <= 0) {
            this.elegida.emit(null);
            return;
        }
        this.rasgoSub = this.racialSvc.getRacial(id).subscribe({
            next: (racial) => this.elegida.emit(racial),
            error: () => {
                this.seleccion = Number(this.linea?.Id ?? 0);
                this.error = 'No se pudo cargar esa línea de sangre.';
            },
        });
    }
}
