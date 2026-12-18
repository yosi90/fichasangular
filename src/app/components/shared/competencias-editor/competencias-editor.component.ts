import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { CatalogoBuscadorComponent, OpcionCatalogo, nombreDeOpcion, opcionesDeCatalogo } from '../catalogo-buscador/catalogo-buscador.component';

/** Lo elegido en cada lista de las competencias, por id (el cuerpo de la raza y de la aptitud, y la clase con sus nombres). */
export interface CompetenciasElegidas {
    armas: number[];
    armaduras: number[];
    gruposArma: number[];
    gruposArmadura: number[];
}

export type TipoCompetencia = keyof CompetenciasElegidas;

/** Las opciones de cada lista (`opcionesDeCatalogo` de cada catálogo). */
export type OpcionesDeCompetencias = Record<TipoCompetencia, readonly OpcionCatalogo[]>;

/**
 * Las opciones de cada lista con su catálogo (`opcionesDeCatalogo`, sin las de id 0: no se pueden elegir); sin catálogo,
 * ninguna. Las pantallas las rehacen al llegar cada uno.
 */
export function opcionesDeCompetencias(catalogos: Partial<Record<TipoCompetencia, readonly { Id?: unknown; Nombre?: unknown; }[] | null>> = {}): OpcionesDeCompetencias {
    const opciones = (items: readonly { Id?: unknown; Nombre?: unknown; }[] | null | undefined) => opcionesDeCatalogo(items).filter((opcion) => opcion.id > 0);
    return {
        armas: opciones(catalogos.armas), armaduras: opciones(catalogos.armaduras),
        gruposArma: opciones(catalogos.gruposArma), gruposArmadura: opciones(catalogos.gruposArmadura),
    };
}

/** Ninguna elegida. */
export function competenciasVacias(): CompetenciasElegidas {
    return { armas: [], armaduras: [], gruposArma: [], gruposArmadura: [] };
}

/** Las competencias de la lectura (`Competencias`: `{ Armas, Armaduras, Grupos_arma, Grupos_armadura }`), por id. */
export function competenciasElegidasDe(raw: any): CompetenciasElegidas {
    const ids = (lista: any) => [...new Set((Array.isArray(lista) ? lista : [])
        .map((item: any) => Number(item?.Id ?? item?.id ?? item)).filter((id: number) => Number.isInteger(id) && id > 0))];
    return { armas: ids(raw?.Armas), armaduras: ids(raw?.Armaduras), gruposArma: ids(raw?.Grupos_arma), gruposArmadura: ids(raw?.Grupos_armadura) };
}

/** Con más grupos que estos, los grupos pasan a ser los elegidos y su buscador («Con muchos grupos», lienzo de 2026-12). */
export const MAXIMO_GRUPOS_A_LA_VISTA = 12;

let siguienteEditor = 0;

interface MitadDeCompetencias {
    titulo: string;
    grupo: TipoCompetencia;
    pieza: TipoCompetencia;
    sueltas: string;
    anadirPieza: string;
    anadirGrupo: string;
}

const MITADES: readonly MitadDeCompetencias[] = [
    { titulo: 'Armas', grupo: 'gruposArma', pieza: 'armas', sueltas: 'Sueltas', anadirPieza: 'Añadir arma', anadirGrupo: 'Añadir grupo de armas' },
    {
        titulo: 'Armaduras y escudos', grupo: 'gruposArmadura', pieza: 'armaduras', sueltas: 'Sueltos',
        anadirPieza: 'Añadir armadura o escudo', anadirGrupo: 'Añadir grupo de armaduras',
    },
];

/**
 * Las competencias con armas y armaduras de una clase, una raza o una aptitud en su alta y su edición (lienzo «Rol:
 * competencias comunes», A1, aprobado el 2026-12-17): una tarjeta «Competencias» con dos mitades, «Armas» y «Armaduras y
 * escudos». Los grupos, pocos y fijos, a la vista como chips que se pulsan (`aria-pressed`, con su marca); con más de
 * `MAXIMO_GRUPOS_A_LA_VISTA`, los elegidos y su buscador. Las piezas sueltas, cientos, con el buscador de siempre y como
 * chips que se quitan. Lo que va bajo «Armas» en la raza (la familiaridad, `<app-armas-como-tipo-editor>`) lo pone quien
 * la usa con el atributo `competenciasFamiliaridad`. No guarda nada: avisa con `elegidasChange` y la pantalla cambia lo suyo.
 */
@Component({
    selector: 'app-competencias-editor',
    templateUrl: './competencias-editor.component.html',
    styleUrls: ['./competencias-editor.component.sass'],
    standalone: true,
    imports: [CommonModule, MatIconModule, CatalogoBuscadorComponent],
})
export class CompetenciasEditorComponent {
    @Input() elegidas: CompetenciasElegidas = competenciasVacias();
    @Input() opciones: OpcionesDeCompetencias = opcionesDeCompetencias();
    /** Mientras carga o guarda: todo desactivado. */
    @Input() deshabilitado = false;
    /** El error de la API sobre las competencias. */
    @Input() error: string | null = null;
    @Output() elegidasChange = new EventEmitter<CompetenciasElegidas>();

    readonly mitades = MITADES;
    /** El id del título: puede haber varias inserciones abiertas a la vez, cada una en su pestaña. */
    readonly idTitulo = `competencias-${++siguienteEditor}`;

    gruposALaVista(mitad: MitadDeCompetencias): boolean {
        return this.opcionesDe(mitad.grupo).length <= MAXIMO_GRUPOS_A_LA_VISTA;
    }

    opcionesDe(tipo: TipoCompetencia): readonly OpcionCatalogo[] {
        return this.opciones?.[tipo] ?? [];
    }

    idsDe(tipo: TipoCompetencia): number[] {
        return this.elegidas?.[tipo] ?? [];
    }

    elegida(tipo: TipoCompetencia, id: number): boolean {
        return this.idsDe(tipo).includes(id);
    }

    nombre(tipo: TipoCompetencia, id: number): string {
        return nombreDeOpcion(this.opcionesDe(tipo), id);
    }

    /** Las elegidas por nombre, como se leen. */
    elegidasPorNombre(tipo: TipoCompetencia): number[] {
        return [...this.idsDe(tipo)].sort((a, b) => this.nombre(tipo, a).localeCompare(this.nombre(tipo, b), 'es'));
    }

    alternar(tipo: TipoCompetencia, id: number): void {
        this.cambiar(tipo, this.elegida(tipo, id) ? this.idsDe(tipo).filter((actual) => actual !== id) : [...this.idsDe(tipo), id]);
    }

    anadir(tipo: TipoCompetencia, id: number): void {
        if (id > 0 && !this.elegida(tipo, id))
            this.cambiar(tipo, [...this.idsDe(tipo), id]);
    }

    quitar(tipo: TipoCompetencia, id: number): void {
        this.cambiar(tipo, this.idsDe(tipo).filter((actual) => actual !== id));
    }

    private cambiar(tipo: TipoCompetencia, ids: number[]): void {
        if (this.deshabilitado)
            return;
        this.elegidasChange.emit({ ...competenciasVacias(), ...this.elegidas, [tipo]: ids });
    }
}
