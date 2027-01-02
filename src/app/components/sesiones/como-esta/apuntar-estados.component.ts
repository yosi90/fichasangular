import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ComoEsta, ComoEstaDto, EstadoDelCatalogo } from 'src/app/interfaces/como-esta';
import { CuadernoComoEsta } from 'src/app/services/cuaderno-como-esta';
import { SesionesService } from 'src/app/services/sesiones.service';
import { CARACTERISTICAS_QUE_SE_PIERDEN } from 'src/app/services/utils/como-esta';
import { mensajeDeError } from 'src/app/services/utils/error-api';
import { normalizarTexto } from 'src/app/services/utils/normalizacion';
import { AvisoDeApunteComponent } from './aviso-de-apunte.component';
import { ContadorComponent } from './contador.component';
import { CuantoDuraComponent } from './cuanto-dura.component';

/** Los que se enseñan sin pedirlos todos. */
const A_LA_VISTA = 12;

/** Añadir lo que le pasa: estados del catálogo, niveles negativos, características dañadas o consumidas y otra cosa a mano. */
@Component({
    selector: 'app-apuntar-estados',
    templateUrl: './apuntar-estados.component.html',
    styleUrls: ['./apuntar-estados.component.sass'],
    imports: [FormsModule, AvisoDeApunteComponent, ContadorComponent, CuantoDuraComponent],
})
export class ApuntarEstadosComponent implements OnInit {
    @Input({ required: true }) cuaderno!: CuadernoComoEsta;
    @Output() readonly cerrado = new EventEmitter<void>();

    readonly caracteristicas = CARACTERISTICAS_QUE_SE_PIERDEN;
    estados: EstadoDelCatalogo[] | null = null;
    fallo = '';
    busca = '';
    todos = false;
    readonly elegidos = new Set<string>();
    segundos: number | null | undefined = null;
    nivelesNegativos = 0;
    danada = '';
    cuantoDanada = 1;
    consumida = '';
    cuantoConsumida = 1;
    otra = '';

    constructor(private sesiones: SesionesService) { }

    ngOnInit(): void {
        this.cuaderno.limpiar();
        this.nivelesNegativos = this.cuaderno.como.nivelesNegativos;
        void this.cargar();
    }

    async cargar(): Promise<void> {
        this.fallo = '';
        try {
            this.estados = (await this.sesiones.estados()).filter((e) => e.seApunta);
        } catch (error) {
            this.fallo = mensajeDeError(error, 'No se han podido cargar los estados.');
        }
    }

    get encontrados(): EstadoDelCatalogo[] {
        const busca = normalizarTexto(this.busca);
        return (this.estados ?? []).filter((e) => normalizarTexto(e.nombre).includes(busca));
    }

    get aLaVista(): EstadoDelCatalogo[] {
        return this.todos || this.busca.trim() ? this.encontrados : this.encontrados.filter((e, i) => i < A_LA_VISTA || this.elegidos.has(e.clave));
    }

    get hayMas(): boolean {
        return this.aLaVista.length < this.encontrados.length;
    }

    marcar(clave: string): void {
        if (!this.elegidos.delete(clave))
            this.elegidos.add(clave);
    }

    get puede(): boolean {
        return this.segundos !== undefined && !this.cuaderno.guardando && (this.elegidos.size > 0 || !!this.danada || !!this.consumida || !!this.otra.trim()
            || this.nivelesNegativos !== this.cuaderno.como.nivelesNegativos);
    }

    async apuntar(): Promise<void> {
        if (!this.puede)
            return;
        const negativos = this.nivelesNegativos - this.cuaderno.como.nivelesNegativos;
        if (await this.cuaderno.apuntar((como) => this.loQueAnade(como, negativos)) === 'hecho')
            this.cerrado.emit();
    }

    private loQueAnade(como: ComoEsta, negativos: number): ComoEstaDto {
        const quedanSegundos = this.segundos ?? null;
        const mas = (mapa: Record<string, number>, clave: string, n: number) => ({ ...mapa, [clave]: (mapa[clave] ?? 0) + n });
        return {
            ...(this.elegidos.size > 0 ? {
                estados: [
                    ...como.estados.filter((e) => !this.elegidos.has(e.estado)).map(({ estado, quedanSegundos: q, de }) => ({ estado, quedanSegundos: q, de })),
                    ...[...this.elegidos].map((estado) => ({ estado, quedanSegundos })),
                ],
            } : {}),
            ...(negativos ? { nivelesNegativos: Math.max(0, como.nivelesNegativos + negativos) } : {}),
            ...(this.danada ? { caracteristicasDanadas: mas(como.caracteristicasDanadas, this.danada, this.cuantoDanada) } : {}),
            ...(this.consumida ? { caracteristicasConsumidas: mas(como.caracteristicasConsumidas, this.consumida, this.cuantoConsumida) } : {}),
            ...(this.otra.trim() ? { otros: [...como.otros, { nombre: this.otra.trim(), quedanSegundos }] } : {}),
        };
    }

    async reintentar(): Promise<void> {
        if (await this.cuaderno.reintentar() === 'hecho')
            this.cerrado.emit();
    }

    cancelar(): void {
        this.cuaderno.limpiar();
        this.cerrado.emit();
    }
}
