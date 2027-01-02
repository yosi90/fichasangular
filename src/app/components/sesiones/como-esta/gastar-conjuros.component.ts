import { Component, Input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { ConjurosDelDia, NivelDelDia, UsoDelDia } from 'src/app/interfaces/como-esta';
import { Personaje } from 'src/app/interfaces/personaje';
import { CuadernoComoEsta } from 'src/app/services/cuaderno-como-esta';
import { conConjuroGastado, ConjuroPreparado, conjurosDelNivel, conUsoGastado, preparadosDeLaClase } from 'src/app/services/utils/como-esta';
import { nombreDelNivelDeConjuro } from 'src/app/services/utils/conjuros-que-prepara';
import { AvisoDeApunteComponent } from './aviso-de-apunte.component';
import { FilaDeUsoComponent } from './fila-de-uso.component';
import { PrepararConjurosComponent } from './preparar-conjuros.component';

interface NivelPreparado {
    nivel: number;
    nombre: string;
    conjuros: ConjuroPreparado[];
    quedan: number;
}

/**
 * Lo que le queda de su magia, donde se lee: los conjuros que lleva preparados, uno por uno, los espacios de quien no prepara
 * y los puntos de poder. Pulsar un preparado lo gasta, y otra vez lo recupera.
 */
@Component({
    selector: 'app-gastar-conjuros',
    templateUrl: './gastar-conjuros.component.html',
    styleUrls: ['./gastar-conjuros.component.sass'],
    imports: [MatIconModule, AvisoDeApunteComponent, FilaDeUsoComponent, PrepararConjurosComponent],
})
export class GastarConjurosComponent {
    @Input({ required: true }) cuaderno!: CuadernoComoEsta;
    @Input() puede = false;
    /** De quién son: de su ficha salen los que puede preparar. */
    @Input() pj: Personaje | null = null;

    /** En lo estrecho, los niveles que se han abierto. */
    readonly abiertos = new Set<string>();
    /** La clase de la que se eligen los preparados. */
    preparando = '';
    /** La clase de lo último que se ha tocado aquí: su aviso va en su tarjeta. */
    tocada = '';

    get clases(): ConjurosDelDia[] {
        return (this.cuaderno.como.conjurosAlDia ?? []).filter((c) => c.niveles.some((n) => n.alDia > 0 || n.dominio));
    }

    /** Los puntos de poder: el uso que no sale de nada suyo. */
    get reservas(): UsoDelDia[] {
        return (this.cuaderno.como.usos ?? []).filter((u) => !u.de);
    }

    readonly nombreDelNivel = nombreDelNivelDeConjuro;

    sabeLosPreparados(clase: ConjurosDelDia): boolean {
        return preparadosDeLaClase(this.cuaderno.como, clase.clase) !== null;
    }

    niveles(clase: ConjurosDelDia): NivelPreparado[] {
        return clase.niveles.map(({ nivel }) => {
            const conjuros = conjurosDelNivel(this.cuaderno.como, clase.clase, nivel);
            return { nivel, nombre: this.nombreDelNivel(nivel), conjuros, quedan: conjuros.filter((c) => !c.gastado).length };
        }).filter((n) => n.conjuros.length > 0);
    }

    /** Un nivel de quien no prepara, como algo que se gasta. */
    espacios(nivel: NivelDelDia): UsoDelDia {
        return { nombre: this.nombreDelNivel(nivel.nivel), de: null, alDia: nivel.alDia, porSemana: false, gastados: nivel.gastados, quedan: Math.max(0, nivel.alDia - nivel.gastados) };
    }

    desplegar(clave: string): void {
        if (!this.abiertos.delete(clave))
            this.abiertos.add(clave);
    }

    async pulsar(clase: ConjurosDelDia, nivel: number, conjuro: ConjuroPreparado): Promise<void> {
        this.tocada = clase.clase;
        await this.cuaderno.apuntar((como) => ({ conjurosGastados: conConjuroGastado(como, clase, nivel, !conjuro.gastado, conjuro) }));
    }

    preparar(clase: ConjurosDelDia): void {
        this.cuaderno.limpiar();
        this.preparando = clase.clase;
    }

    async preparados(conjuros: Record<string, unknown>): Promise<void> {
        this.tocada = this.preparando;
        if (await this.cuaderno.apuntar(() => ({ conjuros })) === 'hecho')
            this.preparando = '';
    }

    async repetirPreparados(): Promise<void> {
        if (await this.cuaderno.reintentar() === 'hecho')
            this.preparando = '';
    }

    async gastarEspacio(clase: ConjurosDelDia, nivel: number, cuantos: number): Promise<void> {
        this.tocada = clase.clase;
        await this.cuaderno.apuntar((como) => ({ conjurosGastados: conConjuroGastado(como, clase, nivel, cuantos > 0, null) }));
    }

    async gastarReserva(reserva: UsoDelDia, cuantos: number): Promise<void> {
        this.tocada = reserva.nombre;
        await this.cuaderno.apuntar((como) => ({ usosGastados: conUsoGastado(como, reserva, cuantos) }));
    }

    conAviso(clase: string): boolean {
        return this.puede && (this.tocada === clase && !!(this.cuaderno.error || this.cuaderno.aviso) || !this.cuaderno.haySesion);
    }
}
