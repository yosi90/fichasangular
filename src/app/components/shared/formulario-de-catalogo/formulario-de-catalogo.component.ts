import { Component, EventEmitter, Input, Output, ViewChild, forwardRef } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { TipoEdicion } from 'src/app/services/utils/catalogos-editables';
import { TipoEquipoEditable } from 'src/app/services/utils/equipo-formulario';
import { TipoObjetoEditable } from 'src/app/services/utils/objeto-formulario';
import { TipoVentaja } from 'src/app/interfaces/ventaja';
import { EDITOR_DE_CATALOGO, EditorDeCatalogo } from '../insercion-marco/editor-de-catalogo';
import { ModoInsercion } from '../insercion-marco/insercion-marco.component';
// Los formularios solo se nombran en `imports` y dentro de los `@defer` de la plantilla: así cada uno sale en su propio
// trozo y se descarga la primera vez que se abre su pestaña. Fuera de ahí, solo como tipo (`import type`).
import { NuevaClaseComponent } from '../nueva-clase/nueva-clase.component';
import { NuevaConjuroComponent } from '../nueva-conjuro/nueva-conjuro.component';
import { NuevaDeidadComponent } from '../nueva-deidad/nueva-deidad.component';
import { NuevaDoteComponent } from '../nueva-dote/nueva-dote.component';
import { NuevaEspecialComponent } from '../nueva-especial/nueva-especial.component';
import { NuevaFusionComponent } from '../nueva-fusion/nueva-fusion.component';
import { NuevaIdiomaComponent } from '../nueva-idioma/nueva-idioma.component';
import { NuevaMonstruoComponent } from '../nueva-monstruo/nueva-monstruo.component';
import { NuevaPlantillaComponent } from '../nueva-plantilla/nueva-plantilla.component';
import { NuevaRacialComponent } from '../nueva-racial/nueva-racial.component';
import { NuevaRazaComponent } from '../nueva-raza/nueva-raza.component';
import type { NuevaRazaComponent as FormularioDeRaza } from '../nueva-raza/nueva-raza.component';
import { NuevaVentajaComponent } from '../nueva-ventaja/nueva-ventaja.component';
import { NuevoChakraComponent } from '../nuevo-chakra/nuevo-chakra.component';
import { NuevoEquipoComponent } from '../nuevo-equipo/nuevo-equipo.component';
import { NuevoManualComponent } from '../nuevo-manual/nuevo-manual.component';
import { NuevoObjetoComponent } from '../nuevo-objeto/nuevo-objeto.component';
import { NuevoRasgoComponent } from '../nuevo-rasgo/nuevo-rasgo.component';
import { NuevoSubtipoComponent } from '../nuevo-subtipo/nuevo-subtipo.component';
import { NuevoTipoCriaturaComponent } from '../nuevo-tipo-criatura/nuevo-tipo-criatura.component';

/** Lo que devuelve un formulario al guardar una modificación: lo que necesitan las pestañas para refrescarse. */
export type EntradaGuardada = { Id?: unknown; Nombre?: unknown; };

/** Los catálogos que comparten formulario: el de equipo, el de objetos y el de ventajas (`tipo` les dice cuál). */
type TipoConFormularioComun = TipoEquipoEditable | TipoObjetoEditable | TipoVentaja;

/** El formulario de cada catálogo: el suyo o el que comparte. */
type Formulario = Exclude<TipoEdicion, TipoConFormularioComun> | 'equipo' | 'objeto' | 'ventaja';

const FORMULARIO_DE: Readonly<Partial<Record<TipoEdicion, Formulario>>> = {
    arma: 'equipo', armadura: 'equipo', municion: 'equipo', material: 'equipo', encantamiento: 'equipo',
    objeto: 'objeto', conjunto: 'objeto',
    ventaja: 'ventaja', desventaja: 'ventaja',
} satisfies Record<TipoConFormularioComun, Formulario>;

/**
 * El formulario de alta o de modificación de un catálogo en su pestaña (`TabControlComponent`), cargado aparte: su código
 * no va en el bundle inicial, se descarga la primera vez que se abre (`@defer`) y, mientras, sale «Cargando…» como en
 * el marco de las inserciones. Recibe lo mismo que cada formulario (`modo`, el id y la clave de la pestaña) y devuelve
 * `cerrar` y, tras guardar una modificación, `guardado`.
 *
 * Las pestañas preguntan por él (`EDITOR_DE_CATALOGO`) si hay cambios sin guardar; él se lo pregunta al formulario que
 * lleva dentro, y si aún no ha llegado, no hay nada que perder.
 */
@Component({
    selector: 'app-formulario-de-catalogo',
    standalone: true,
    imports: [
        NgTemplateOutlet, MatIconModule,
        NuevaClaseComponent, NuevaConjuroComponent, NuevaDeidadComponent, NuevaDoteComponent, NuevaEspecialComponent,
        NuevaFusionComponent, NuevaIdiomaComponent, NuevaMonstruoComponent, NuevaPlantillaComponent, NuevaRacialComponent,
        NuevaRazaComponent, NuevaVentajaComponent, NuevoChakraComponent, NuevoEquipoComponent, NuevoManualComponent,
        NuevoObjetoComponent, NuevoRasgoComponent, NuevoSubtipoComponent, NuevoTipoCriaturaComponent,
    ],
    templateUrl: './formulario-de-catalogo.component.html',
    styleUrls: ['./formulario-de-catalogo.component.sass'],
    providers: [{ provide: EDITOR_DE_CATALOGO, useExisting: forwardRef(() => FormularioDeCatalogoComponent) }],
})
export class FormularioDeCatalogoComponent implements EditorDeCatalogo {
    @Input({ required: true }) tipo!: TipoEdicion;
    @Input() modo: ModoInsercion = 'crear';
    @Input() idEntrada: number | null = null;
    @Input() editorTabKey = '';
    @Output() cerrar = new EventEmitter<void>();
    @Output() guardado = new EventEmitter<EntradaGuardada>();

    /** El formulario de dentro, cuando ya ha llegado su código. */
    @ViewChild(EDITOR_DE_CATALOGO) private editor?: EditorDeCatalogo;

    get formulario(): Formulario {
        return FORMULARIO_DE[this.tipo] ?? this.tipo as Formulario;
    }

    get tipoEquipo(): TipoEquipoEditable {
        return this.tipo as TipoEquipoEditable;
    }

    get tipoObjeto(): TipoObjetoEditable {
        return this.tipo as TipoObjetoEditable;
    }

    get tipoVentaja(): TipoVentaja {
        return this.tipo as TipoVentaja;
    }

    confirmarSalidaSiHayCambios(): Promise<boolean> {
        return this.editor ? this.editor.confirmarSalidaSiHayCambios() : Promise.resolve(true);
    }

    /** La pestaña de «Nueva raza», al cerrarse: los raciales que quedaron a medias (`NuevaRazaComponent`). */
    confirmarSalidaConRacialesPendientes(): Promise<boolean> {
        const raza = this.editor as Partial<Pick<FormularioDeRaza, 'confirmarSalidaConRacialesPendientes'>> | undefined;
        return raza?.confirmarSalidaConRacialesPendientes ? raza.confirmarSalidaConRacialesPendientes() : Promise.resolve(true);
    }
}
