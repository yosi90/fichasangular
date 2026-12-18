import { Component, EventEmitter, Input, OnDestroy, OnInit, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Subscription } from 'rxjs';
import { EquipoService } from 'src/app/services/equipo.service';
import { energiasDeLosTiposDeDano } from 'src/app/services/utils/equipo-mapper';
import { EfectosEnergiaDelFormulario, problemaDeEfectosEnergia } from 'src/app/services/utils/efectos-energia-formulario';
import { OpcionCatalogo, opcionesDeCatalogo } from '../catalogo-buscador/catalogo-buscador.component';
import { FilaDeLista, ListaDeCatalogoComponent, anadirALista } from '../lista-de-catalogo/lista-de-catalogo.component';

type Clave = 'vulnerabilidades' | 'inmunidades';

/**
 * Las vulnerabilidades y las inmunidades a la energía como dato de un rasgo (de un tipo o un subtipo de criatura) o de un
 * rasgo racial, en su alta y su edición (`vulnerabilidades_energia` e `inmunidades_energia` del cuerpo; reglas épicas,
 * tanda 9): dos listas de catálogo comunes, de dos en dos, con las energías de los tipos de daño (`Energia` de `GET
 * /equipo/catalogos`). Una energía no puede estar en las dos (lo dice debajo, como la API). No guarda nada: avisa con
 * `efectosChange` y la pantalla cambia sus filas.
 */
@Component({
    selector: 'app-efectos-energia-editor',
    templateUrl: './efectos-energia-editor.component.html',
    styleUrls: ['./efectos-energia-editor.component.sass'],
    standalone: true,
    imports: [CommonModule, ListaDeCatalogoComponent],
})
export class EfectosEnergiaEditorComponent implements OnInit, OnDestroy {
    @Input() efectos: EfectosEnergiaDelFormulario = { vulnerabilidades: [], inmunidades: [] };
    @Input() deshabilitado = false;
    /** El error de la API sobre una de las dos listas (`vulnerabilidades_energia…` o `inmunidades_energia…`). */
    @Input() errorVulnerabilidades: string | null = null;
    @Input() errorInmunidades: string | null = null;
    @Output() efectosChange = new EventEmitter<EfectosEnergiaDelFormulario>();

    opciones: OpcionCatalogo[] = [];
    private suscripcion: Subscription | null = null;

    constructor(private equipoSvc: EquipoService) { }

    ngOnInit(): void {
        this.suscripcion = this.equipoSvc.getCatalogos().subscribe({
            next: (catalogos) => this.opciones = opcionesDeCatalogo(energiasDeLosTiposDeDano(catalogos?.Tipos_dano)),
            error: () => this.opciones = [],
        });
    }

    ngOnDestroy(): void {
        this.suscripcion?.unsubscribe();
    }

    get problema(): string | null {
        return problemaDeEfectosEnergia(this.efectos);
    }

    anadir(clave: Clave, id: number): void {
        this.efectosChange.emit({ ...this.efectos, [clave]: anadirALista(this.efectos[clave], this.opciones, id,
            (opcion) => ({ id: opcion.id, nombre: opcion.nombre })) });
    }

    quitar(clave: Clave, fila: FilaDeLista): void {
        this.efectosChange.emit({ ...this.efectos, [clave]: this.efectos[clave].filter((otra) => otra.id !== fila.id) });
    }
}
