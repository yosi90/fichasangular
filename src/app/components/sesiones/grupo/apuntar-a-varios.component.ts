import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CambioDePuntos } from 'src/app/interfaces/como-esta';
import { MAXIMO_CONCEPTO_EVENTO } from 'src/app/interfaces/sesiones';
import { deUnoAOtro, enCuantosQueda } from 'src/app/services/utils/como-esta';
import { textoTotal } from 'src/app/services/utils/dados';
import { enteroEscrito } from 'src/app/services/utils/normalizacion';
import { CAMBIOS_DE_PUNTOS } from '../como-esta/apuntar-puntos.component';
import { VentanaApuntarComponent } from '../como-esta/ventana-apuntar.component';
import { AVarios, DelGrupo, sesionQueSeAbre, VentanaAVarios } from './a-varios';
import { ComoHaQuedadoComponent } from './como-ha-quedado.component';
import { PieAVariosComponent } from './pie-a-varios.component';

/** El mismo daño, o la misma curación, a varios: a quiénes, cuánto y en cuánto se queda cada uno. */
@Component({
    selector: 'app-apuntar-a-varios',
    templateUrl: './apuntar-a-varios.component.html',
    styleUrls: ['./apuntar-a-varios.component.sass'],
    imports: [FormsModule, ComoHaQuedadoComponent, PieAVariosComponent, VentanaApuntarComponent],
})
export class ApuntarAVariosComponent extends VentanaAVarios implements OnInit {
    readonly cambios = CAMBIOS_DE_PUNTOS.filter((c) => c.clave !== 'temporales');
    readonly maximoConcepto = MAXIMO_CONCEPTO_EVENTO;
    readonly sesionQueSeAbre = sesionQueSeAbre;
    que: keyof CambioDePuntos = 'dano';
    valor = '';
    concepto = '';
    readonly varios = new AVarios((quien) => quien.cuaderno.apuntar(() => ({ cambio: { [this.que]: this.cuantos } }), this.concepto));

    ngOnInit(): void {
        this.vivos.forEach((p) => void p.cuaderno.prepararSesion());
    }

    get aQuienes(): DelGrupo[] {
        return this.vivos.filter((p) => this.elegidos.has(p.id));
    }

    get nombre(): string {
        return this.cambios.find((c) => c.clave === this.que)!.nombre;
    }

    get cuantos(): number {
        return enteroEscrito(this.valor);
    }

    /** «115 → 101»; sin flecha, cuando la cuenta depende de una regla. */
    queda(p: DelGrupo): string {
        const { como } = p.cuaderno;
        const queda = this.cuantos > 0 ? enCuantosQueda(como, { [this.que]: this.cuantos }) : null;
        return queda === null ? textoTotal(como.pg) : deUnoAOtro(como.pg, queda);
    }

    async apuntar(): Promise<void> {
        if (this.aQuienes.length > 0 && this.cuantos > 0 && !this.varios.enviando)
            await this.enviar(this.aQuienes);
    }
}
