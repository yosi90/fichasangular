import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { ConsultaConjuro, DatosDelMaster, PoblacionDetalle } from 'src/app/interfaces/comercio';
import { CatalogoBuscadorComponent, OpcionCatalogo, opcionesDeCatalogo } from 'src/app/components/shared/catalogo-buscador/catalogo-buscador.component';
import { CatalogoTiendaService } from 'src/app/services/catalogo-tienda.service';
import { ComercioService } from 'src/app/services/comercio.service';
import { ManualService } from 'src/app/services/manual.service';
import { firstValueFrom, take } from 'rxjs';
import { textoMezcla, textoMotivos } from 'src/app/services/utils/comercio-texto';
import { formatoNumero, textoPrecio } from 'src/app/services/utils/equipo-texto';
import { mensajeDeError } from 'src/app/services/utils/error-api';

/**
 * «La población» del máster (lienzo «Rol: tiendas por población», «Gente»): quién encanta, quién lanza conjuros y lo que
 * cobra por uno, quién vive y cómo se hizo.
 */
@Component({
    selector: 'app-poblacion-gente',
    templateUrl: './poblacion-gente.component.html',
    styleUrls: ['./poblacion-gente.component.sass'],
    imports: [CatalogoBuscadorComponent],
})
export class PoblacionGenteComponent implements OnInit {
    @Input({ required: true }) poblacion!: PoblacionDetalle;
    /** «Cambiar» cómo es: la abre quien la enseña. */
    @Output() readonly cambiar = new EventEmitter<void>();

    readonly formatoNumero = formatoNumero;
    readonly textoPrecio = textoPrecio;
    readonly textoMezcla = textoMezcla;
    readonly textoMotivos = textoMotivos;
    conjuros: OpcionCatalogo[] = [];
    idConjuro: number | null = null;
    consulta: ConsultaConjuro | null = null;
    preguntando = false;
    error = '';
    private mercancias = new Map<string, string>();
    private manuales = new Map<number, string>();

    constructor(private comercio: ComercioService, private catalogo: CatalogoTiendaService, private manualSvc: ManualService) { }

    ngOnInit(): void {
        void this.catalogo.conjuros().then((conjuros) => this.conjuros = opcionesDeCatalogo(conjuros)).catch(() => this.error = 'No se han podido leer los conjuros.');
        // Los nombres de lo que sobra y falta y de los manuales; si no llegan, se ven sus claves.
        void this.comercio.opciones().then((opciones) => this.mercancias = new Map(opciones.mercancias.map((m) => [m.clave, m.nombre])), () => undefined);
        void firstValueFrom(this.manualSvc.getManuales().pipe(take(1)))
            .then((manuales) => this.manuales = new Map((manuales ?? []).map((m) => [Number(m.Id), m.Nombre])), () => undefined);
    }

    get master(): DatosDelMaster {
        return this.poblacion.master!;
    }

    get cuantasClases(): number {
        return this.master.gente.length;
    }

    nombresMercancias(claves: string[]): string {
        return claves.map((clave) => this.mercancias.get(clave) ?? clave).join(', ') || 'Nada';
    }

    get nombresManuales(): string {
        return this.master.manuales.map((id) => this.manuales.get(id)).filter(Boolean).join(', ') || 'Los de siempre';
    }

    get textoMalditos(): string {
        return this.master.malditos > 0 ? `${formatoNumero(this.master.malditos)} de cada 100` : 'Ninguno';
    }

    niveles(clase: DatosDelMaster['gente'][number]): string {
        return clase.niveles.map(({ nivel, cuantos }) => cuantos > 1 ? `${formatoNumero(cuantos)} de nivel ${nivel}` : `uno de nivel ${nivel}`).join(', ');
    }

    async preguntar(idConjuro: number): Promise<void> {
        this.idConjuro = idConjuro;
        this.consulta = null;
        this.error = '';
        this.preguntando = true;
        try {
            const consulta = await this.comercio.conjuro(this.poblacion.idCampana, this.poblacion.id, idConjuro);
            if (this.idConjuro === idConjuro)
                this.consulta = consulta;
        } catch (error) {
            if (this.idConjuro === idConjuro)
                this.error = mensajeDeError(error, 'No se ha podido preguntar por el conjuro.');
        } finally {
            if (this.idConjuro === idConjuro)
                this.preguntando = false;
        }
    }
}
