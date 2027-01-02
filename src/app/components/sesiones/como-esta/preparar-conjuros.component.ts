import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ComoEsta, ConjurosDelDia, ConjurosPreparados, ConjurosQuePrepara, NivelDelDia } from 'src/app/interfaces/como-esta';
import { SesionesService } from 'src/app/services/sesiones.service';
import { conLosPreparados, preparadosDeLaClase } from 'src/app/services/utils/como-esta';
import { clasesQuePreparan, nombreDelNivelDeConjuro } from 'src/app/services/utils/conjuros-que-prepara';
import { mensajeDeError } from 'src/app/services/utils/error-api';
import { normalizarTexto } from 'src/app/services/utils/normalizacion';
import { ContadorComponent } from './contador.component';
import { VentanaApuntarComponent } from './ventana-apuntar.component';

/** A partir de cuántos conjuros de un nivel se puede buscar entre ellos, y salen primero los que lleva. */
const MUCHOS = 12;

const mismoNombre = (a: string, b: string): boolean => normalizarTexto(a, true) === normalizarTexto(b, true);

/** Los que puede preparar y los que lleva, sin repetir: de uno que lleva se queda cómo está escrito en lo suyo. */
function conLosQueLleva(puede: readonly string[], lleva: readonly string[]): string[] {
    const suyos = puede.map((c) => lleva.find((l) => mismoNombre(l, c)) ?? c);
    return [...new Set([...suyos, ...lleva])];
}

/** Elegir los conjuros que prepara: de cada nivel, cuántas veces cada uno, sin pasar de los que le caben. No lo apunta. */
@Component({
    selector: 'app-preparar-conjuros',
    template: `
        <app-ventana-apuntar titulo="Conjuros que prepara" [ocupada]="ocupada" (cerrada)="cerrado.emit()">
            <div class="preparar">
                @if (clases.length > 1) {
                    <div class="como-chips" role="group" aria-label="Clase">
                        @for (c of clases; track c.clase) { <button type="button" class="como-chip" [attr.aria-pressed]="c === clase" (click)="elegirClase(c)">{{c.clase}}</button> }
                    </div>
                }
                @if (clase) {
                    <div class="como-chips" role="group" aria-label="Nivel">
                        @for (n of clase.niveles; track n.nivel) {
                            <button type="button" class="como-chip" [attr.aria-pressed]="n === nivel" [attr.aria-label]="nombreDelNivel(n.nivel)" (click)="elegirNivel(n)">{{n.nivel === 0 ? 'Trucos' : n.nivel}}</button>
                        }
                    </div>
                }
                @if (nivel) {
                    <div class="preparar__cabecera">
                        <h3 class="comercio-titulo">{{nombreDelNivel(nivel.nivel)}}</h3>
                        <output>{{cuantosLleva}} de {{nivel.alDia}}</output>
                    </div>
                    @if (candidatos.length > muchos) {
                        <label class="comercio-campo"><span>Buscar un conjuro</span><input type="search" autocomplete="off" name="busca" [(ngModel)]="busca"></label>
                    }
                    <div class="preparar__lista">
                        @for (c of aLaVista; track c) {
                            <div class="preparar__conjuro"><span>{{c}}</span>
                                <app-contador [de]="c" [valor]="veces(c)" [maximo]="veces(c) + quedan" (valorChange)="poner(c, $event)"></app-contador></div>
                        } @empty {
                            @if (busca || !cargando && !error) { <p class="comercio-nota" role="status">{{busca ? 'Ninguno se llama así.' : 'No tiene conjuros de este nivel.'}}</p> }
                        }
                        @if (cargando) { <p class="comercio-nota" role="status">Cargando los conjuros…</p> }
                    </div>
                    @if (error) {
                        <div class="bloque-error comercio-error" role="alert"><span>{{error}}</span>
                            <button type="button" class="como-boton" (click)="leerLosSuyos()">Reintentar</button></div>
                    }
                    @if (nivel.dominio) {
                        <label class="comercio-campo"><span>De dominio</span>
                            <select name="dominio" [ngModel]="preparados.dominio[nivel.nivel] || ''" (ngModelChange)="ponerDominio($event)">
                                <option value="">Ninguno</option>
                                @for (c of deDominio; track c) { <option [value]="c">{{c}}</option> }
                            </select></label>
                    }
                }
            </div>
            <ng-content></ng-content>
            <ng-container ngProjectAs="[pie]">
                <button type="button" class="como-boton" [disabled]="ocupada" (click)="cerrado.emit()">Cancelar</button>
                <button type="button" class="como-boton como-boton--principal" [disabled]="ocupada" (click)="elegidos.emit(resultado)">Hecho</button>
            </ng-container>
        </app-ventana-apuntar>`,
    styleUrls: ['./preparar-conjuros.component.sass'],
    imports: [FormsModule, ContadorComponent, VentanaApuntarComponent],
})
export class PrepararConjurosComponent implements OnInit {
    /** Cómo está, con lo que lleva preparado ahora. */
    @Input({ required: true }) como!: ComoEsta;
    @Input({ required: true }) idPersonaje!: number;
    /** La clase por la que empieza. */
    @Input() deClase = '';
    @Input() ocupada = false;
    /** `conjuros`, con lo que lleva de todas sus clases. */
    @Output() readonly elegidos = new EventEmitter<Record<string, unknown>>();
    @Output() readonly cerrado = new EventEmitter<void>();

    readonly muchos = MUCHOS;
    readonly nombreDelNivel = nombreDelNivelDeConjuro;
    clases: ConjurosDelDia[] = [];
    clase: ConjurosDelDia | null = null;
    nivel: NivelDelDia | null = null;
    candidatos: string[] = [];
    deDominio: string[] = [];
    busca = '';
    cargando = true;
    error = '';
    /** Los que puede preparar; hasta que llegan, solo están los que lleva. */
    private puede: ConjurosQuePrepara[] = [];
    /** Lo elegido de cada clase que se ha mirado. */
    private readonly porClase = new Map<string, ConjurosPreparados>();

    constructor(private sesiones: SesionesService) { }

    ngOnInit(): void {
        this.clases = clasesQuePreparan(this.como);
        const primera = this.clases.find((c) => c.clase === this.deClase) ?? this.clases[0];
        if (primera)
            this.elegirClase(primera);
        void this.leerLosSuyos();
    }

    async leerLosSuyos(): Promise<void> {
        this.cargando = true;
        this.error = '';
        try {
            this.puede = await this.sesiones.conjurosQuePrepara(this.idPersonaje);
            if (this.nivel)
                this.verCandidatos();
        } catch (e) {
            this.error = mensajeDeError(e, 'No se han podido cargar los conjuros.');
        } finally {
            this.cargando = false;
        }
    }

    get preparados(): ConjurosPreparados {
        return this.porClase.get(this.clase!.clase)!;
    }

    private get losDelNivel(): string[] {
        return this.preparados.niveles[`${this.nivel!.nivel}`] ?? [];
    }

    get cuantosLleva(): number {
        return this.losDelNivel.length;
    }

    get quedan(): number {
        return Math.max(0, this.nivel!.alDia - this.cuantosLleva);
    }

    get aLaVista(): string[] {
        const busca = normalizarTexto(this.busca, true);
        return busca ? this.candidatos.filter((c) => normalizarTexto(c, true).includes(busca)) : this.candidatos;
    }

    get resultado(): Record<string, unknown> {
        return [...this.porClase].reduce<ComoEsta>((como, [clase, suyos]) => ({ ...como, conjuros: conLosPreparados(como, clase, suyos) }), this.como).conjuros ?? {};
    }

    elegirClase(clase: ConjurosDelDia): void {
        this.clase = clase;
        if (!this.porClase.has(clase.clase))
            this.porClase.set(clase.clase, preparadosDeLaClase(this.como, clase.clase) ?? { niveles: {}, dominio: {} });
        this.elegirNivel(clase.niveles.find((n) => n.nivel > 0) ?? clase.niveles[0]);
    }

    elegirNivel(nivel: NivelDelDia): void {
        this.nivel = nivel;
        this.busca = '';
        this.verCandidatos();
    }

    /** Los que puede preparar de este nivel, con los que lleva; si son muchos, estos primero. */
    private verCandidatos(): void {
        const clave = `${this.nivel!.nivel}`;
        const suyos = this.puede.find((c) => mismoNombre(c.clase, this.clase!.clase))?.niveles.find((n) => n.nivel === this.nivel!.nivel);
        const lleva = this.losDelNivel;
        const todos = conLosQueLleva(suyos?.conjuros ?? [], lleva);
        this.candidatos = todos.length > MUCHOS ? [...todos.filter((c) => lleva.includes(c)), ...todos.filter((c) => !lleva.includes(c))] : todos;
        const deDominio = this.preparados.dominio[clave];
        this.deDominio = this.nivel!.dominio ? conLosQueLleva(suyos?.dominio ?? [], deDominio ? [deDominio] : []) : [];
    }

    veces(conjuro: string): number {
        return this.losDelNivel.filter((c) => c === conjuro).length;
    }

    poner(conjuro: string, veces: number): void {
        const clave = `${this.nivel!.nivel}`;
        const lista = this.losDelNivel;
        // Los que lleva se quedan en su sitio; los de más, detrás.
        if (veces > this.veces(conjuro))
            this.preparados.niveles[clave] = [...lista, conjuro];
        else
            this.preparados.niveles[clave] = lista.filter((_, i) => i !== lista.lastIndexOf(conjuro));
    }

    ponerDominio(conjuro: string): void {
        if (conjuro)
            this.preparados.dominio[`${this.nivel!.nivel}`] = conjuro;
        else
            delete this.preparados.dominio[`${this.nivel!.nivel}`];
    }
}
