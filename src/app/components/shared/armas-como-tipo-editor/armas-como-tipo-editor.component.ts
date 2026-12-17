import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnDestroy, OnInit, Output } from '@angular/core';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { Subscription } from 'rxjs';
import { EquipoService } from 'src/app/services/equipo.service';
import { FilaArmaComoTipo, filaArmaComoTipo, problemaDeArmaComoTipo, tiposConGrupo } from 'src/app/services/utils/armas-como-tipo-formulario';
import { idNombres, toInt } from 'src/app/services/utils/normalizacion';
import { OpcionCatalogo, opcionesDeCatalogo } from '../catalogo-buscador/catalogo-buscador.component';
import { FilaDeLista, ListaDeCatalogoComponent } from '../lista-de-catalogo/lista-de-catalogo.component';

/** Un arma del catálogo con su tipo (`Tipo_arma` de `ArmaDetalle`). */
export interface ArmaConSuTipo {
    Id: number;
    Nombre: string;
    Tipo_arma?: { Id?: number | null; } | null;
}

/**
 * La familiaridad con armas de una raza en su alta y su edición (`armas_como_tipo` del cuerpo; tanda 8v): la lista de
 * catálogo común (`<app-lista-de-catalogo>`) con las armas y, en cada fila, el tipo con el que cuenta (los de
 * `Tipos_arma` de `GET /equipo/catalogos`). Solo los tipos con un grupo «Todas las armas…» (`grupos`: sencilla, marcial y
 * exótica) y las armas de esos tipos (E4 de la revisión del máster de la 8v). Cada arma, una vez. No guarda nada: avisa con `filasChange` y la pantalla
 * cambia sus filas.
 */
@Component({
    selector: 'app-armas-como-tipo-editor',
    templateUrl: './armas-como-tipo-editor.component.html',
    styleUrls: ['./armas-como-tipo-editor.component.sass'],
    standalone: true,
    imports: [CommonModule, MatFormFieldModule, MatSelectModule, ListaDeCatalogoComponent],
})
export class ArmasComoTipoEditorComponent implements OnInit, OnDestroy {
    @Input() filas: readonly FilaArmaComoTipo[] = [];
    @Input() deshabilitado = false;
    /** El error de la API sobre la lista (`armas_como_tipo…`). */
    @Input() error: string | null = null;
    @Output() filasChange = new EventEmitter<FilaArmaComoTipo[]>();

    opciones: OpcionCatalogo[] = [];
    private todosLosTipos: { Id: number; Nombre: string; }[] = [];
    private catalogo: readonly ArmaConSuTipo[] = [];
    private conGrupo: ReadonlySet<number> = new Set();
    private tipoDeArma = new Map<number, number>();
    private suscripcion: Subscription | null = null;

    constructor(private equipoSvc: EquipoService) { }

    /** Las armas del catálogo (las que ya carga la pantalla). */
    @Input() set armas(armas: readonly ArmaConSuTipo[] | null | undefined) {
        this.catalogo = armas ?? [];
        this.tipoDeArma = new Map(this.catalogo
            .filter((arma) => toInt(arma?.Tipo_arma?.Id) > 0)
            .map((arma) => [toInt(arma.Id), toInt(arma.Tipo_arma?.Id)]));
        this.recalcularOpciones();
    }

    /** Los grupos de armas (las que ya carga la pantalla): sus tipos son los que se ofrecen. */
    @Input() set grupos(grupos: readonly { Tipo_arma?: { Id?: number | null; } | null; }[] | null | undefined) {
        this.conGrupo = tiposConGrupo(grupos);
        this.recalcularOpciones();
    }

    /** Los tipos que se ofrecen: los que tienen grupo (todos mientras no lleguen los grupos). */
    get tipos(): { Id: number; Nombre: string; }[] {
        return this.conGrupo.size > 0 ? this.todosLosTipos.filter((tipo) => this.conGrupo.has(tipo.Id)) : this.todosLosTipos;
    }

    private recalcularOpciones(): void {
        const armas = this.conGrupo.size > 0
            ? this.catalogo.filter((arma) => this.conGrupo.has(toInt(arma?.Tipo_arma?.Id)))
            : this.catalogo;
        this.opciones = opcionesDeCatalogo(armas).filter((opcion) => opcion.id > 0);
    }

    ngOnInit(): void {
        this.suscripcion = this.equipoSvc.getCatalogos().subscribe({
            next: (catalogos) => this.todosLosTipos = idNombres(catalogos?.Tipos_arma).filter((tipo) => tipo.Id > 0 && tipo.Nombre.length > 0),
            error: () => this.todosLosTipos = [],
        });
    }

    ngOnDestroy(): void {
        this.suscripcion?.unsubscribe();
    }

    get filasDeLista(): readonly FilaDeLista[] {
        return this.filas;
    }

    comoFila(fila: FilaDeLista): FilaArmaComoTipo {
        return fila as FilaArmaComoTipo;
    }

    /** El tipo del arma en el catálogo, o `null` si no se sabe. */
    tipoPropio(idArma: number): number | null {
        return this.tipoDeArma.get(toInt(idArma)) ?? null;
    }

    /** Los tipos que puede elegir en la fila: los que se ofrecen menos el que ya es el del arma. */
    tiposDe(fila: FilaDeLista): { Id: number; Nombre: string; }[] {
        const propio = this.tipoPropio(fila.id);
        return this.tipos.filter((tipo) => tipo.Id !== propio);
    }

    problemaDe(fila: FilaDeLista): string | null {
        return problemaDeArmaComoTipo(fila as FilaArmaComoTipo, this.filas, this.tipoPropio(fila.id), this.conGrupo);
    }

    anadir(id: number): void {
        const opcion = this.opciones.find((item) => item.id === id);
        if (opcion)
            this.filasChange.emit([...this.filas, filaArmaComoTipo(opcion)]);
    }

    quitar(fila: FilaDeLista): void {
        this.filasChange.emit(this.filas.filter((otra) => otra.uid !== fila.uid));
    }

    cambiarTipo(fila: FilaDeLista, idTipo: unknown): void {
        const valor = toInt(idTipo) > 0 ? toInt(idTipo) : null;
        this.filasChange.emit(this.filas.map((otra) => otra.uid === fila.uid ? { ...otra, idTipo: valor } : otra));
    }
}
