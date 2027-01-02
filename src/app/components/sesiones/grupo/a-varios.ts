import { Directive, EventEmitter, Input, Output } from '@angular/core';
import { CuadernoComoEsta, ResultadoDeApunte } from 'src/app/services/cuaderno-como-esta';
import { estaMuerto } from 'src/app/services/utils/como-esta';

/** Un personaje de la campaña, con lo que se apunta de él. */
export interface DelGrupo {
    id: number;
    nombre: string;
    /** «Guerrero 13»; vacío, con una API que no lo dice. */
    clases: string;
    pnj: boolean;
    cuaderno: CuadernoComoEsta;
}

/** Cómo va lo de cada uno. */
export interface Envio {
    quien: DelGrupo;
    estado: 'pendiente' | 'hecho' | 'sin_guardar';
}

/**
 * Lo mismo apuntado a varios: una llamada por personaje, de uno en uno. Si alguna falla, las demás se quedan, y se repite
 * solo con quien falta; lo que se mandó y no contestó va con su misma escena, para no apuntarlo dos veces.
 */
export class AVarios {
    envios: Envio[] = [];
    enviando = false;

    constructor(private hacer: (quien: DelGrupo) => Promise<ResultadoDeApunte>) { }

    get faltan(): Envio[] {
        return this.envios.filter((e) => e.estado === 'sin_guardar');
    }

    /** Ha acabado y falta alguno: se enseña cómo ha quedado cada uno. */
    get aMedias(): boolean {
        return !this.enviando && this.faltan.length > 0;
    }

    /** Si todos han quedado apuntados. */
    async enviar(a: readonly DelGrupo[]): Promise<boolean> {
        this.envios = a.map((quien) => ({ quien, estado: 'pendiente' }));
        return this.mandar(this.envios);
    }

    async reintentar(): Promise<boolean> {
        return this.mandar(this.faltan);
    }

    private async mandar(envios: Envio[]): Promise<boolean> {
        this.enviando = true;
        for (const envio of envios) {
            const { cuaderno } = envio.quien;
            const resultado = await (cuaderno.reintentable && envio.estado === 'sin_guardar' ? cuaderno.reintentar() : this.hacer(envio.quien)).catch(() => 'error' as const);
            envio.estado = resultado === 'hecho' ? 'hecho' : 'sin_guardar';
        }
        this.enviando = false;
        return this.faltan.length < 1;
    }
}

/** «Se abre su sesión 4»; vacío, si tiene una abierta. */
export const sesionQueSeAbre = ({ cuaderno }: DelGrupo): string => cuaderno.haySesion ? '' : `Se abre su sesión ${cuaderno.siguiente ?? ''}`.trim();

/** Lo común de una ventana que apunta lo mismo a varios: a quiénes, y se cierra cuando todos han quedado apuntados. */
@Directive()
export abstract class VentanaAVarios {
    @Input({ required: true }) grupo: readonly DelGrupo[] = [];
    @Output() readonly cerrado = new EventEmitter<void>();

    readonly elegidos = new Set<number>();
    abstract readonly varios: AVarios;

    get vivos(): DelGrupo[] {
        return this.grupo.filter((p) => !estaMuerto(p.cuaderno.como));
    }

    marcar(id: number): void {
        if (!this.elegidos.delete(id))
            this.elegidos.add(id);
    }

    async reintentar(): Promise<void> {
        if (await this.varios.reintentar())
            this.cerrado.emit();
    }

    protected async enviar(a: readonly DelGrupo[]): Promise<void> {
        if (await this.varios.enviar(a))
            this.cerrado.emit();
    }
}
