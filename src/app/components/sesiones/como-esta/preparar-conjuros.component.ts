import { Component, EventEmitter, Injector, Input, OnInit, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ComoEsta, ConjurosDelDia, ConjurosPreparados, NivelDelDia } from 'src/app/interfaces/como-esta';
import { Personaje } from 'src/app/interfaces/personaje';
import { CatalogoTiendaService } from 'src/app/services/catalogo-tienda.service';
import { conLosPreparados, preparadosDeLaClase } from 'src/app/services/utils/como-esta';
import {
    candidatosDeDominio, candidatosDelNivel, clasesQuePreparan, DeDondePrepara, nombreDelNivelDeConjuro,
} from 'src/app/services/utils/conjuros-que-prepara';
import { mensajeDeError } from 'src/app/services/utils/error-api';
import { normalizarTexto } from 'src/app/services/utils/normalizacion';
import { ContadorComponent } from './contador.component';
import { VentanaApuntarComponent } from './ventana-apuntar.component';

/** A partir de cuántos conjuros de un nivel se puede buscar entre ellos, y salen primero los que lleva. */
const MUCHOS = 12;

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
                            <p class="comercio-nota" role="status">{{busca ? 'Ninguno se llama así.' : cargando ? 'Cargando los conjuros…' : 'No tiene conjuros de este nivel.'}}</p>
                        }
                        @if (cargando && aLaVista.length > 0) { <p class="comercio-nota" role="status">Cargando los conjuros…</p> }
                    </div>
                    @if (error) { <p class="bloque-error" role="alert">{{error}}</p> }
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
    @Input({ required: true }) pj!: Personaje;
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
    private deDonde: DeDondePrepara = { suyos: [], deSuLista: new Map(), dominios: [], catalogo: [] };
    /** Lo elegido de cada clase que se ha mirado. */
    private readonly porClase = new Map<string, ConjurosPreparados>();

    constructor(private catalogo: CatalogoTiendaService, private injector: Injector) { }

    ngOnInit(): void {
        this.deDonde = { ...this.deDonde, suyos: this.pj?.Conjuros ?? [], dominios: this.pj?.Dominios ?? [] };
        this.clases = clasesQuePreparan(this.como);
        const primera = this.clases.find((c) => c.clase === this.deClase) ?? this.clases[0];
        if (primera)
            this.elegirClase(primera);
        // Los de dominio no están en su ficha.
        if (this.clases.some((c) => c.niveles.some((n) => n.dominio)))
            void this.catalogo.conjuros().then((catalogo) => {
                this.deDonde = { ...this.deDonde, catalogo };
                this.verLosDeDominio();
            });
        void this.leerSuLista();
    }

    /** La lista de las clases que preparan de toda ella; el motor de la creación se carga solo aquí. */
    private async leerSuLista(): Promise<void> {
        try {
            const { MotorDesdeFichaService } = await import('src/app/services/motor-desde-ficha.service');
            const deSuLista = await this.injector.get(MotorDesdeFichaService)
                .conjurosDeSuLista(this.pj, this.clases.map((c) => ({ clase: c.clase, niveles: c.niveles.map((n) => n.nivel) })), () => this.catalogo.conjuros());
            this.deDonde = { ...this.deDonde, deSuLista };
            if (this.nivel && deSuLista.has(this.clase!.clase))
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
        this.verLosDeDominio();
    }

    private verCandidatos(): void {
        const lleva = this.losDelNivel;
        const todos = candidatosDelNivel(this.deDonde, this.clase!.clase, this.nivel!.nivel, lleva);
        this.candidatos = todos.length > MUCHOS ? [...todos.filter((c) => lleva.includes(c)), ...todos.filter((c) => !lleva.includes(c))] : todos;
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

    private verLosDeDominio(): void {
        this.deDominio = this.nivel?.dominio ? candidatosDeDominio(this.deDonde, this.nivel.nivel, this.preparados.dominio[`${this.nivel.nivel}`]) : [];
    }
}
