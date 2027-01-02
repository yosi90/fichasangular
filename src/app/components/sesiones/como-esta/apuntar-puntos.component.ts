import { AfterViewInit, Component, ElementRef, EventEmitter, Input, OnInit, Output, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CambioDePuntos } from 'src/app/interfaces/como-esta';
import { MAXIMO_CONCEPTO_EVENTO } from 'src/app/interfaces/sesiones';
import { CuadernoComoEsta } from 'src/app/services/cuaderno-como-esta';
import { cifra, enCuantosQueda } from 'src/app/services/utils/como-esta';
import { AvisoDeApunteComponent } from './aviso-de-apunte.component';

/** Lo que se apunta de sus puntos de golpe, con el campo de `cambio` de la API. */
export const CAMBIOS_DE_PUNTOS = [
    { clave: 'dano', nombre: 'Daño' }, { clave: 'noLetal', nombre: 'No letal' }, { clave: 'cura', nombre: 'Curación' }, { clave: 'temporales', nombre: 'Temporales' },
] as const satisfies readonly { clave: keyof CambioDePuntos; nombre: string; }[];

/** Apuntar daño, daño no letal, curación o puntos temporales: la cifra, de qué y en cuánto se queda. Intro lo apunta. */
@Component({
    selector: 'app-apuntar-puntos',
    templateUrl: './apuntar-puntos.component.html',
    styleUrls: ['./apuntar-puntos.component.sass'],
    imports: [FormsModule, AvisoDeApunteComponent],
})
export class ApuntarPuntosComponent implements OnInit, AfterViewInit {
    @Input({ required: true }) cuaderno!: CuadernoComoEsta;
    @Input() empiezaEn: keyof CambioDePuntos = 'dano';
    @Output() readonly cerrado = new EventEmitter<void>();
    @ViewChild('cantidad') private campo?: ElementRef<HTMLInputElement>;

    readonly cambios = CAMBIOS_DE_PUNTOS;
    readonly maximoConcepto = MAXIMO_CONCEPTO_EVENTO;
    readonly cifra = cifra;
    que: keyof CambioDePuntos = 'dano';
    valor = '';
    concepto = '';

    ngOnInit(): void {
        this.que = this.empiezaEn;
        this.cuaderno.limpiar();
    }

    ngAfterViewInit(): void {
        this.campo?.nativeElement.focus();
    }

    get nombre(): string {
        return this.cambios.find((c) => c.clave === this.que)!.nombre;
    }

    /** La cifra escrita; 0, sin una que valga. */
    get cuantos(): number {
        return /^\d{1,5}$/.test(this.valor.trim()) ? Number(this.valor.trim()) : 0;
    }

    get queda(): number | null {
        return this.cuantos > 0 ? enCuantosQueda(this.cuaderno.como, { [this.que]: this.cuantos }) : null;
    }

    elegir(que: keyof CambioDePuntos): void {
        this.que = que;
        this.campo?.nativeElement.focus();
    }

    async apuntar(): Promise<void> {
        if (this.cuantos < 1 || this.cuaderno.guardando)
            return;
        const cambio = { [this.que]: this.cuantos };
        if (await this.cuaderno.apuntar(() => ({ cambio }), this.concepto) === 'hecho')
            this.cerrado.emit();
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
