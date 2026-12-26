import { AfterViewInit, Component, ElementRef, EventEmitter, Input, OnInit, Output, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { ConjuroQueIdentifica } from 'src/app/interfaces/botin';
import { NavegacionRolService, abrirReferencia } from 'src/app/services/navegacion-rol.service';
import { textoDescubreLaMaldicion } from 'src/app/services/utils/botin-texto';
import { abrirDialogo } from 'src/app/services/utils/dialogo';
import { formatoNumero, textoPrecio } from 'src/app/services/utils/equipo-texto';
import { mensajeDeError } from 'src/app/services/utils/error-api';
import { redondearCentesimas } from 'src/app/services/utils/normalizacion';

/** Un campo de la pregunta: un texto, un número entero o un dinero en po (con céntimos). */
export interface CampoDePregunta {
    clave: string;
    etiqueta: string;
    tipo: 'texto' | 'entero' | 'po';
    valor: string | number | null;
    /** El texto puede quedar vacío, o el número en 0. */
    opcional?: boolean;
    /** El número, como mucho; con `deCuantas`, se dice al lado («de 2»). El texto, sus letras. */
    maximo?: number;
    deCuantas?: boolean;
}

export interface OpcionDePregunta {
    valor: string | number;
    nombre: string;
    nota?: string;
}

export interface RespuestaDePregunta {
    opcion: string | number | null;
    textos: Record<string, string>;
    numeros: Record<string, number>;
}

/** Una pregunta corta sobre algo del botín: a quién, cuánto, cómo se llama o si de verdad se quita. */
export interface PreguntaBotin {
    titulo: string;
    texto?: string;
    maldita?: boolean;
    opciones?: { leyenda: string; aLaVista?: boolean; lista: OpcionDePregunta[]; elegida: string | number; };
    campos?: CampoDePregunta[];
    /** Lo que se lleva cada uno en las partes iguales. */
    partes?: { nombre: string; po: number; nota: string; }[];
    /** Los conjuros que descubren la maldición. */
    conjuros?: ConjuroQueIdentifica[];
    boton: string;
    /** Si falla, el error se enseña en la pregunta, que sigue abierta. */
    hacer: (respuesta: RespuestaDePregunta) => Promise<void>;
}

/** La ventana de esas preguntas: un `<dialog>` con controles nativos, uno para todas. */
@Component({
    selector: 'app-pregunta-botin',
    templateUrl: './pregunta-botin.component.html',
    styleUrls: ['../../comercio/poblacion-formulario/poblacion-formulario.component.sass', './pregunta-botin.component.sass'],
    imports: [FormsModule, MatButtonModule, MatIconModule],
})
export class PreguntaBotinComponent implements OnInit, AfterViewInit {
    @Input({ required: true }) pregunta!: PreguntaBotin;
    @Output() readonly cerrada = new EventEmitter<void>();
    @ViewChild('dialogo', { static: true }) dialogo!: ElementRef<HTMLDialogElement>;

    readonly formatoNumero = formatoNumero;
    readonly textoPrecio = textoPrecio;
    readonly textoDescubreLaMaldicion = textoDescubreLaMaldicion;
    opcion: string | number | null = null;
    valores: Record<string, string | number | null> = {};
    guardando = false;
    error = '';

    constructor(private navegacion: NavegacionRolService) { }

    ngOnInit(): void {
        this.opcion = this.pregunta.opciones?.elegida ?? null;
        this.valores = Object.fromEntries((this.pregunta.campos ?? []).map((campo) => [campo.clave, campo.valor]));
    }

    ngAfterViewInit(): void {
        abrirDialogo(this.dialogo.nativeElement);
    }

    /** Lo que falta por rellenar; `null` si ya se puede. */
    get motivo(): string | null {
        for (const campo of this.pregunta.campos ?? []) {
            const { etiqueta, tipo, opcional = false, maximo = Infinity } = campo;
            const valor = this.valores[campo.clave];
            const nombre = etiqueta.replace(/ \(.*\)$/, '');
            if (tipo === 'texto') {
                if (!opcional && `${valor ?? ''}`.trim().length < 1)
                    return `Rellena «${nombre}».`;
                continue;
            }
            const numero = Number(valor ?? 0);
            if (!Number.isFinite(numero) || numero < 0 || (tipo === 'entero' ? !Number.isInteger(numero) : redondearCentesimas(numero) !== numero))
                return tipo === 'entero' ? 'Pon un número entero.' : 'Pon la cantidad en po, con dos decimales como mucho.';
            if (!opcional && numero === 0)
                return 'Pon una cantidad.';
            if (numero > maximo)
                return `Como mucho, ${formatoNumero(maximo)}.`;
        }
        return null;
    }

    async confirmar(): Promise<void> {
        if (this.guardando || this.motivo)
            return;
        this.guardando = true;
        this.error = '';
        const de = <T>(numericos: boolean, leer: (valor: string | number | null) => T): Record<string, T> => Object.fromEntries((this.pregunta.campos ?? [])
            .filter(({ tipo }) => (tipo !== 'texto') === numericos).map(({ clave }) => [clave, leer(this.valores[clave])]));
        try {
            await this.pregunta.hacer({
                opcion: this.opcion, textos: de(false, (valor) => `${valor ?? ''}`.trim()), numeros: de(true, (valor) => Number(valor ?? 0)),
            });
            this.cerrar();
        } catch (error) {
            this.error = mensajeDeError(error, 'No se ha podido guardar.');
        } finally {
            this.guardando = false;
        }
    }

    verConjuro(conjuro: ConjuroQueIdentifica): void {
        this.cerrar();
        abrirReferencia(this.navegacion, 'conjuro', { Id: conjuro.idConjuro, Nombre: conjuro.nombre });
    }

    /** Avisa ya, sin esperar al `close` del diálogo: si llega tarde, cerraría la pregunta siguiente. */
    cerrar(): void {
        this.dialogo.nativeElement.close();
        this.cerrada.emit();
    }

    alCancelar(evento: Event): void {
        if (this.guardando)
            evento.preventDefault();
    }
}
