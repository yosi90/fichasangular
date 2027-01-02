import { Component, EventEmitter, Input, OnDestroy, OnInit, Output } from '@angular/core';
import { ConsultaDeDescanso, DescansoDto } from 'src/app/interfaces/como-esta';
import { estaMuerto, resumenDelDescanso, seDesangra } from 'src/app/services/utils/como-esta';
import { textoTotal } from 'src/app/services/utils/dados';
import { mensajeDeError } from 'src/app/services/utils/error-api';
import { CuantoDescansaComponent, UNA_NOCHE } from '../como-esta/cuanto-descansa.component';
import { VentanaApuntarComponent } from '../como-esta/ventana-apuntar.component';
import { AVarios, DelGrupo } from './a-varios';
import { ComoHaQuedadoComponent } from './como-ha-quedado.component';

/** Lo que se espera a que deje de cambiar el descanso antes de preguntar qué recuperan. */
const ESPERA = 250;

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
    imports: [ComoHaQuedadoComponent, CuantoDescansaComponent, VentanaApuntarComponent],
})
export class DescansaGrupoComponent implements OnInit, OnDestroy {
    @Input({ required: true }) grupo: readonly DelGrupo[] = [];
    @Output() readonly cerrado = new EventEmitter<void>();

    cuanto: DescansoDto = UNA_NOCHE;
    readonly elegidos = new Set<number>();
    calculando = false;
    readonly varios = new AVarios((quien) => quien.cuaderno.descansar(this.cuanto));
    private readonly deCadaUno = new Map<number, LoDeUno>();
    private tanda = 0;
    private reloj: ReturnType<typeof setTimeout> | undefined;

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
        clearTimeout(this.reloj);
        this.tanda++;
    }

    get vivos(): DelGrupo[] {
        return this.grupo.filter((p) => !estaMuerto(p.cuaderno.como));
    }

    get lanzan(): boolean {
        return this.vivos.some((p) => p.cuaderno.como.conjurosGastados.length > 0);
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
        return [consulta ? resumenDelDescanso(p.cuaderno.como, consulta) : '', p.cuaderno.haySesion ? '' : `Se abre su sesión ${p.cuaderno.siguiente ?? ''}`.trim()].filter(Boolean).join(' · ');
    }

    puntos(p: DelGrupo): string {
        const ahora = p.cuaderno.como.pg;
        const luego = this.noPuede(p) ? ahora : this.deCadaUno.get(p.id)?.consulta?.comoEsta.pg ?? ahora;
        return luego === ahora ? textoTotal(ahora) : `${textoTotal(ahora)} → ${textoTotal(luego)}`;
    }

    marcar(id: number): void {
        if (!this.elegidos.delete(id))
            this.elegidos.add(id);
    }

    cambiado(cuanto: DescansoDto): void {
        this.cuanto = cuanto;
        clearTimeout(this.reloj);
        this.reloj = setTimeout(() => void this.calcular(), ESPERA);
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
        if (await this.varios.enviar(this.quienes))
            this.cerrado.emit();
    }

    async reintentar(): Promise<void> {
        if (await this.varios.reintentar())
            this.cerrado.emit();
    }
}
