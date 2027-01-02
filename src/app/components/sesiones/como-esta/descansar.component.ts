import { Component, EventEmitter, Input, OnDestroy, OnInit, Output } from '@angular/core';
import { ComoEsta, DescansoDto } from 'src/app/interfaces/como-esta';
import { Personaje } from 'src/app/interfaces/personaje';
import { CuadernoComoEsta } from 'src/app/services/cuaderno-como-esta';
import { leDevuelveElDescanso, LineaDeDescanso } from 'src/app/services/utils/como-esta';
import { clasesQuePreparan } from 'src/app/services/utils/conjuros-que-prepara';
import { mensajeDeError } from 'src/app/services/utils/error-api';
import { AvisoDeApunteComponent } from './aviso-de-apunte.component';
import { ContadorComponent } from './contador.component';
import { PrepararConjurosComponent } from './preparar-conjuros.component';
import { VentanaApuntarComponent } from './ventana-apuntar.component';

const MAXIMO = { noches: 365, horas: 23 } as const;
/** Lo que se espera a que deje de cambiar el descanso antes de preguntar qué recupera. */
const ESPERA = 250;

/** Descansar unas noches o unas horas: antes de apuntarlo, lo que recupera, lo que se le acaba y lo que no se cura. Lo dice la API. */
@Component({
    selector: 'app-descansar',
    templateUrl: './descansar.component.html',
    styleUrls: ['./descansar.component.sass'],
    imports: [AvisoDeApunteComponent, ContadorComponent, PrepararConjurosComponent, VentanaApuntarComponent],
})
export class DescansarComponent implements OnInit, OnDestroy {
    @Input({ required: true }) cuaderno!: CuadernoComoEsta;
    @Input() pj: Personaje | null = null;
    @Output() readonly cerrado = new EventEmitter<void>();

    readonly maximo = MAXIMO;
    en: 'noches' | 'horas' = 'noches';
    cuantas = 1;
    diaEntero = false;
    cuidados = false;
    recuperaConjuros = false;
    /** Los que prepara al levantarse, si no son los mismos. */
    conjuros: Record<string, unknown> | null = null;
    preparando = false;

    /** Lo que trae el descanso elegido; `null`, mientras se calcula o si la API no lo dice. */
    trae: ReturnType<typeof leDevuelveElDescanso> | null = null;
    calculando = false;
    fallo = '';
    /** La API no lo deja descansar. */
    noPuede = false;
    private consulta = 0;
    private reloj: ReturnType<typeof setTimeout> | undefined;

    ngOnInit(): void {
        this.cuaderno.limpiar();
        void this.calcular();
    }

    ngOnDestroy(): void {
        clearTimeout(this.reloj);
        this.consulta++;
    }

    get prepara(): boolean {
        return !!this.pj && clasesQuePreparan(this.cuaderno.como).length > 0 && (this.en === 'noches' || this.recuperaConjuros);
    }

    get sabeLosPreparados(): boolean {
        return !!this.cuaderno.como.conjuros && Object.keys(this.cuaderno.como.conjuros).length > 0;
    }

    /** Si lanza conjuros: con unas horas, puede recuperarlos o no. */
    get lanza(): boolean {
        return (this.cuaderno.como.conjurosAlDia?.length ?? 0) > 0 || this.cuaderno.como.conjurosGastados.length > 0;
    }

    get descanso(): DescansoDto {
        return {
            ...(this.en === 'noches' ? { noches: this.cuantas, diaEntero: this.diaEntero, cuidados: this.cuidados } : { horas: this.cuantas, ...(this.recuperaConjuros ? { recuperaConjuros: true } : {}) }),
            ...(this.prepara && this.conjuros ? { conjuros: this.conjuros } : {}),
        };
    }

    /** Cómo está, con los conjuros ya elegidos para mañana. */
    get conEsosConjuros(): ComoEsta {
        return { ...this.cuaderno.como, conjuros: this.conjuros };
    }

    get grupos(): { titulo: string; lineas: LineaDeDescanso[]; }[] {
        const t = this.trae;
        return t ? [{ titulo: 'Recupera', lineas: t.recupera }, { titulo: 'Pasa el tiempo', lineas: t.pasa }, { titulo: 'No se cura descansando', lineas: t.noSeCura }].filter((g) => g.lineas.length > 0) : [];
    }

    elegir(en: 'noches' | 'horas'): void {
        if (this.en === en)
            return;
        this.en = en;
        this.cuantas = en === 'noches' ? 1 : 8;
        this.cambiado();
    }

    /** Ha cambiado el descanso: lo que trae se vuelve a pedir. */
    cambiado(): void {
        clearTimeout(this.reloj);
        if (this.cuaderno.admiteCambios)
            this.calculando = true;
        this.reloj = setTimeout(() => void this.calcular(), ESPERA);
    }

    async calcular(): Promise<void> {
        if (!this.cuaderno.admiteCambios)
            return;
        const esta = ++this.consulta;
        this.calculando = true;
        this.fallo = '';
        this.noPuede = false;
        try {
            const consulta = await this.cuaderno.consultarDescanso(this.descanso);
            if (esta === this.consulta)
                this.trae = leDevuelveElDescanso(this.cuaderno.como, consulta);
        } catch (error: any) {
            if (esta !== this.consulta)
                return;
            this.trae = null;
            this.noPuede = Number(error?.status) === 409;
            this.fallo = mensajeDeError(error, 'No se ha podido calcular qué recupera.');
        } finally {
            if (esta === this.consulta)
                this.calculando = false;
        }
    }

    preparados(conjuros: Record<string, unknown>): void {
        this.conjuros = conjuros;
        this.preparando = false;
    }

    async descansar(): Promise<void> {
        if (await this.cuaderno.descansar(this.descanso) === 'hecho')
            this.cerrado.emit();
    }

    async reintentar(): Promise<void> {
        if (await this.cuaderno.reintentar() === 'hecho')
            this.cerrado.emit();
    }

    cerrar(): void {
        this.cuaderno.limpiar();
        this.cerrado.emit();
    }
}
