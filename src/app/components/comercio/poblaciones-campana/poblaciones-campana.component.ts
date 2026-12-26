import { NgTemplateOutlet } from '@angular/common';
import { Component, Input, OnChanges, OnDestroy, SimpleChanges } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { Subscription } from 'rxjs';
import Swal from 'sweetalert2';
import { CambiosPoblacionDto, PoblacionDetalle, PoblacionResumen, PoblacionesCampana } from 'src/app/interfaces/comercio';
import { AppToastService } from 'src/app/services/app-toast.service';
import { ComercioService } from 'src/app/services/comercio.service';
import { NavegacionRolService } from 'src/app/services/navegacion-rol.service';
import { UserService } from 'src/app/services/user.service';
import { lineaPoblacion, nombrePoblacion } from 'src/app/services/utils/comercio-texto';
import { normasDeCreacionAceptadas } from 'src/app/services/utils/normas-creacion';
import { PoblacionFormularioComponent } from '../poblacion-formulario/poblacion-formulario.component';

/**
 * «Poblaciones» de la gestión de una campaña (lienzo «Rol: tiendas por población», pantalla principal): las del máster, con
 * una al azar de un clic, dónde está el grupo y cuáles ven los jugadores. Cada una se abre en su pestaña.
 */
@Component({
    selector: 'app-poblaciones-campana',
    templateUrl: './poblaciones-campana.component.html',
    styleUrls: ['./poblaciones-campana.component.sass'],
    imports: [MatButtonModule, MatIconModule, MatMenuModule, NgTemplateOutlet, PoblacionFormularioComponent],
})
export class PoblacionesCampanaComponent implements OnChanges, OnDestroy {
    @Input({ required: true }) idCampana!: number;
    /** El nombre de la campaña, para la cabecera de cada población. */
    @Input() campana = '';

    readonly lineaPoblacion = lineaPoblacion;
    readonly nombrePoblacion = nombrePoblacion;
    datos: PoblacionesCampana | null = null;
    error = '';
    ocupada = false;
    creandoAlAzar = false;
    formularioAbierto = false;
    private enVivo?: Subscription;

    constructor(private comercio: ComercioService, private navegacion: NavegacionRolService, private usuario: UserService, private avisos: AppToastService) { }

    ngOnChanges(cambios: SimpleChanges): void {
        if (!cambios['idCampana'])
            return;
        this.datos = null;
        this.enVivo?.unsubscribe();
        this.enVivo = this.comercio.cambios$(this.idCampana).subscribe(() => void this.cargar());
        void this.cargar();
    }

    ngOnDestroy(): void {
        this.enVivo?.unsubscribe();
    }

    async cargar(): Promise<void> {
        const idCampana = this.idCampana;
        this.error = '';
        try {
            const datos = await this.comercio.poblaciones(idCampana);
            if (idCampana === this.idCampana)
                this.datos = datos;
        } catch (error: any) {
            if (idCampana === this.idCampana)
                this.error = `${error?.message ?? ''}` || 'No se han podido leer las poblaciones.';
        }
    }

    abrir(poblacion: { id: number; nombre: string | null; }): void {
        this.navegacion.abrir({ clase: 'poblacion', idCampana: this.idCampana, idPoblacion: poblacion.id, nombre: nombrePoblacion(poblacion), campana: this.campana });
    }

    async crearAlAzar(): Promise<void> {
        if (this.ocupada || !await normasDeCreacionAceptadas(this.usuario))
            return;
        this.creandoAlAzar = true;
        await this.hacer(async () => {
            const poblacion = await this.comercio.crear(this.idCampana, {});
            this.alCrear(poblacion);
        });
        this.creandoAlAzar = false;
    }

    async abrirFormulario(): Promise<void> {
        if (await normasDeCreacionAceptadas(this.usuario))
            this.formularioAbierto = true;
    }

    alCrear(poblacion: PoblacionDetalle): void {
        void this.cargar();
        this.abrir(poblacion);
    }

    async cambiar(poblacion: PoblacionResumen, cambios: CambiosPoblacionDto): Promise<void> {
        if (!this.ocupada && await normasDeCreacionAceptadas(this.usuario))
            await this.hacer(() => this.comercio.cambiar(this.idCampana, poblacion.id, cambios));
    }

    async cambiarNombre(poblacion: PoblacionResumen): Promise<void> {
        const respuesta = await Swal.fire({
            title: 'Cambiar el nombre',
            input: 'text',
            inputLabel: 'Nombre de la población',
            inputValue: poblacion.nombre ?? '',
            inputAttributes: { maxlength: '100' },
            showCancelButton: true,
            confirmButtonText: 'Guardar',
        });
        const nombre = `${respuesta.value ?? ''}`.trim();
        if (respuesta.isConfirmed && nombre !== (poblacion.nombre ?? ''))
            await this.cambiar(poblacion, { nombre: nombre || null });
    }

    async borrar(poblacion: PoblacionResumen): Promise<void> {
        const respuesta = await Swal.fire({
            icon: 'warning',
            title: `¿Borrar ${nombrePoblacion(poblacion)}?`,
            text: 'Se van sus tiendas y su gente. Lo que ya se compró o se encargó allí sigue.',
            showCancelButton: true,
            confirmButtonText: 'Borrar',
            focusCancel: true,
        });
        if (respuesta.isConfirmed)
            await this.hacer(() => this.comercio.borrar(this.idCampana, poblacion.id));
    }

    private async hacer(accion: () => Promise<unknown>): Promise<void> {
        if (this.ocupada)
            return;
        this.ocupada = true;
        try {
            await accion();
            await this.cargar();
        } catch (error: any) {
            this.avisos.showError(`${error?.message ?? ''}` || 'No se ha podido guardar.');
        } finally {
            this.ocupada = false;
        }
    }
}
