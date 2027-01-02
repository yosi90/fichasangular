import { Component, OnDestroy, OnInit } from '@angular/core';
import { ConsultaDeDescanso, DescansoDto } from 'src/app/interfaces/como-esta';
import { deUnoAOtro, lanzaConjuros, resumenDelDescanso, seDesangra } from 'src/app/services/utils/como-esta';
import { textoTotal } from 'src/app/services/utils/dados';
import { mensajeDeError } from 'src/app/services/utils/error-api';
import { AlDejarDeEscribir } from 'src/app/services/utils/teclado';
import { CuantoDescansaComponent, UNA_NOCHE } from '../como-esta/cuanto-descansa.component';
import { VentanaApuntarComponent } from '../como-esta/ventana-apuntar.component';
import { AVarios, DelGrupo, sesionQueSeAbre, VentanaAVarios } from './a-varios';
import { ComoHaQuedadoComponent } from './como-ha-quedado.component';
import { PieAVariosComponent } from './pie-a-varios.component';

/** Lo que trae el descanso a uno: lo que recupera o por qué no puede. */
interface LoDeUno {
    consulta: ConsultaDeDescanso | null;
    noPuede: string;
}

/** Descansa el grupo, los que se elijan: antes, lo que recupera cada uno. */
@Component({
    selector: 'app-descansa-grupo',
    templateUrl: './descansa-grupo.component.html',
    styleUrls: ['./descansa-grupo.component.sass'],
    imports: [ComoHaQuedadoComponent, CuantoDescansaComponent, PieAVariosComponent, VentanaApuntarComponent],
})
export class DescansaGrupoComponent extends VentanaAVarios implements OnInit, OnDestroy {
    cuanto: DescansoDto = UNA_NOCHE;
    calculando = false;
    readonly varios = new AVarios((quien) => quien.cuaderno.descansar(this.cuanto));
    private readonly deCadaUno = new Map<number, LoDeUno>();
    private tanda = 0;
    private readonly alDejarDeCambiar = new AlDejarDeEscribir();

    ngOnInit(): void {
        for (const p of this.vivos) {
            // Los PNJ se quedan sin marcar: no van siempre con el grupo.
            if (!p.pnj && !seDesangra(p.cuaderno.como))
                this.elegidos.add(p.id);
            void p.cuaderno.prepararSesion();
        }
        void this.calcular();
    }

    ngOnDestroy(): void {
        this.alDejarDeCambiar.cancelar();
        this.tanda++;
    }

    get lanzan(): boolean {
        return this.vivos.some((p) => lanzaConjuros(p.cuaderno.como));
    }

    get quienes(): DelGrupo[] {
        return this.vivos.filter((p) => this.elegidos.has(p.id) && !this.noPuede(p));
    }

    noPuede(p: DelGrupo): string {
        return seDesangra(p.cuaderno.como) ? 'Se desangra: no puede descansar' : this.deCadaUno.get(p.id)?.noPuede ?? '';
    }

    /** «Recupera 7 conjuros · Se abre su sesión 4». */
    queTrae(p: DelGrupo): string {
        const consulta = this.deCadaUno.get(p.id)?.consulta;
        return [consulta ? resumenDelDescanso(p.cuaderno.como, consulta) : '', sesionQueSeAbre(p)].filter(Boolean).join(' · ');
    }

    puntos(p: DelGrupo): string {
        const ahora = p.cuaderno.como.pg;
        const luego = this.noPuede(p) ? ahora : this.deCadaUno.get(p.id)?.consulta?.comoEsta.pg ?? ahora;
        return luego === ahora ? textoTotal(ahora) : deUnoAOtro(ahora, luego);
    }

    cambiado(cuanto: DescansoDto): void {
        this.cuanto = cuanto;
        this.alDejarDeCambiar.esperar(() => void this.calcular());
    }

    private async calcular(): Promise<void> {
        const esta = ++this.tanda;
        this.calculando = true;
        await Promise.all(this.vivos.filter((p) => p.cuaderno.admiteCambios && !seDesangra(p.cuaderno.como)).map(async (p) => {
            const suyo = await p.cuaderno.consultarDescanso(this.cuanto).then((consulta): LoDeUno => ({ consulta, noPuede: '' }),
                (error): LoDeUno => ({ consulta: null, noPuede: Number(error?.status) === 409 ? mensajeDeError(error, 'No puede descansar.') : '' }));
            if (esta === this.tanda)
                this.deCadaUno.set(p.id, suyo);
        }));
        if (esta === this.tanda)
            this.calculando = false;
    }

    async descansar(): Promise<void> {
        await this.enviar(this.quienes);
    }
}
