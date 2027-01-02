import { Component, Input, OnDestroy, OnInit } from '@angular/core';
import { ComoEsta, DescansoDto } from 'src/app/interfaces/como-esta';
import { Personaje } from 'src/app/interfaces/personaje';
import { lanzaConjuros, leDevuelveElDescanso, LineaDeDescanso, sabeLosPreparados } from 'src/app/services/utils/como-esta';
import { clasesQuePreparan } from 'src/app/services/utils/conjuros-que-prepara';
import { mensajeDeError } from 'src/app/services/utils/error-api';
import { AlDejarDeEscribir } from 'src/app/services/utils/teclado';
import { AvisoDeApunteComponent } from './aviso-de-apunte.component';
import { CuantoDescansaComponent, UNA_NOCHE } from './cuanto-descansa.component';
import { FormularioDeApunte } from './formulario-de-apunte';
import { PrepararConjurosComponent } from './preparar-conjuros.component';
import { VentanaApuntarComponent } from './ventana-apuntar.component';

/** Descansar unas noches o unas horas: antes de apuntarlo, lo que recupera, lo que se le acaba y lo que no se cura. Lo dice la API. */
@Component({
    selector: 'app-descansar',
    templateUrl: './descansar.component.html',
    styleUrls: ['./descansar.component.sass'],
    imports: [AvisoDeApunteComponent, CuantoDescansaComponent, PrepararConjurosComponent, VentanaApuntarComponent],
})
export class DescansarComponent extends FormularioDeApunte implements OnInit, OnDestroy {
    @Input() pj: Personaje | null = null;

    /** Cuánto descansa. */
    cuanto: DescansoDto = UNA_NOCHE;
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
    private readonly alDejarDeCambiar = new AlDejarDeEscribir();

    ngOnInit(): void {
        this.cuaderno.limpiar();
        void this.calcular();
    }

    ngOnDestroy(): void {
        this.alDejarDeCambiar.cancelar();
        this.consulta++;
    }

    get prepara(): boolean {
        return !!this.pj && clasesQuePreparan(this.cuaderno.como).length > 0 && (!!this.cuanto.noches || !!this.cuanto.recuperaConjuros);
    }

    get sabeLosPreparados(): boolean {
        return sabeLosPreparados(this.cuaderno.como);
    }

    /** Si lanza conjuros: con unas horas, puede recuperarlos o no. */
    get lanza(): boolean {
        return lanzaConjuros(this.cuaderno.como);
    }

    get descanso(): DescansoDto {
        return { ...this.cuanto, ...(this.prepara && this.conjuros ? { conjuros: this.conjuros } : {}) };
    }

    /** Cómo está, con los conjuros ya elegidos para mañana. */
    get conEsosConjuros(): ComoEsta {
        return { ...this.cuaderno.como, conjuros: this.conjuros };
    }

    get grupos(): { titulo: string; lineas: LineaDeDescanso[]; }[] {
        const t = this.trae;
        return t ? [{ titulo: 'Recupera', lineas: t.recupera }, { titulo: 'Pasa el tiempo', lineas: t.pasa }, { titulo: 'No se cura descansando', lineas: t.noSeCura }].filter((g) => g.lineas.length > 0) : [];
    }

    /** Ha cambiado el descanso: lo que trae se vuelve a pedir. */
    cambiado(cuanto: DescansoDto): void {
        this.cuanto = cuanto;
        if (this.cuaderno.admiteCambios)
            this.calculando = true;
        this.alDejarDeCambiar.esperar(() => void this.calcular());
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
}
