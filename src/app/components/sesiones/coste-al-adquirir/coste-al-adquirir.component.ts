import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { toNumber } from 'src/app/services/utils/normalizacion';
import { formatoPx } from 'src/app/services/utils/sesiones-texto';

/** Lo que cuesta adquirir algo con el personaje ya creado: los PX, las po y, en una plantilla, los niveles que pierde antes. */
export interface CosteDelResumen {
    px: number;
    po: number;
    niveles?: number;
}

/** Lo que el bloque lee del personaje: su saldo (`Dinero.po`). */
export type ConSaldo = { Dinero?: { po?: unknown; } | null; } | null | undefined;

/** Las po que tiene el personaje (su saldo). */
export function saldoEnPo(personaje: ConSaldo): number {
    return toNumber(personaje?.Dinero?.po);
}

/**
 * Si no le llegan las po del coste y no las paga otro: no se puede guardar (la API respondería el `409` del saldo; dictamen
 * de la fase 1, B13 (6)).
 */
export function faltanPo(coste: Pick<CosteDelResumen, 'po'> | null | undefined, saldo: number, poPagadasPorOtro: boolean): boolean {
    return poQueLeFaltan(coste, saldo, poPagadasPorOtro) > 0;
}

/** Las po que le faltan para pagar el coste de su saldo (0 si le llegan, si no cuesta po o si las paga otro). */
export function poQueLeFaltan(coste: Pick<CosteDelResumen, 'po'> | null | undefined, saldo: number, poPagadasPorOtro: boolean): number {
    return !!coste && coste.po > 0 && !poPagadasPorOtro ? Math.max(0, coste.po - saldo) : 0;
}

/** «Le faltan 60 po.», junto al botón desactivado del pie; vacío si le llegan. */
export function textoLeFaltanPo(coste: Pick<CosteDelResumen, 'po'> | null | undefined, personaje: ConSaldo, poPagadasPorOtro: boolean): string {
    const faltan = poQueLeFaltan(coste, saldoEnPo(personaje), poPagadasPorOtro);
    return faltan > 0 ? `Le faltan ${formatoPx(faltan)} po.` : '';
}

let siguienteId = 0;

/**
 * «Lo que cuesta» (tanda 8p, C1 y T1 del lienzo «dominios raciales y coste en po»; propuesta 1 de la revisión de duplicados
 * de la 8m): una cuenta en pares, la misma en sus cuatro sitios («Obtener un familiar», el familiar que añade «Corregir la
 * ficha» y la plantilla y la raza mutada adquiridas). Los niveles que pierde antes (solo si los hay), los PX (que no le pueden
 * bajar de nivel) y el oro, con su saldo y lo que le queda o le falta (en rojo, con su icono, y avisado); con la casilla «Las
 * paga otro» marcada, el saldo «no cambia». `detalleOro`, el porqué del oro («lo ganó en una subida»). Sin coste, nada. Su
 * host no ocupa sitio (`display: contents`): el bloque queda en la tarjeta del resumen.
 */
@Component({
    selector: 'app-coste-al-adquirir',
    standalone: true,
    imports: [CommonModule, MatIconModule],
    templateUrl: './coste-al-adquirir.component.html',
    styleUrls: ['../subir-nivel/subir-nivel.component.sass', './coste-al-adquirir.component.sass'],
    host: { style: 'display: contents' },
})
export class CosteAlAdquirirComponent {
    @Input() coste: CosteDelResumen | null = null;
    /** El personaje, por su saldo (`Dinero.po`). */
    @Input() personaje: ConSaldo = null;
    /** El porqué del oro, bajo su cifra («lo ganó en una subida»); `null`, sin él. */
    @Input() detalleOro: string | null = null;
    /** Las po las paga otro (un mecenas, o ya se apuntaron): no salen de su saldo. */
    @Input() poPagadasPorOtro = false;
    @Output() poPagadasPorOtroChange = new EventEmitter<boolean>();

    private readonly id = ++siguienteId;
    readonly idTitulo = `coste-al-adquirir-${this.id}`;
    readonly idFalta = `coste-al-adquirir-${this.id}-falta`;

    /** Si cuesta algo: sin nada que pagar, el bloque no se pinta. */
    get cuesta(): boolean {
        const c = this.coste;
        return !!c && (c.px > 0 || c.po > 0 || (c.niveles ?? 0) > 0);
    }

    get saldo(): number {
        return saldoEnPo(this.personaje);
    }

    /** Las po que le faltan (0 si le llegan o las paga otro). */
    get faltan(): number {
        return poQueLeFaltan(this.coste, this.saldo, this.poPagadasPorOtro);
    }

    /** Las po que le quedan tras pagar de su saldo. */
    get leQuedan(): number {
        return Math.max(0, this.saldo - toNumber(this.coste?.po));
    }

    px(valor: number): string {
        return formatoPx(valor);
    }

    cambiarPagadasPorOtro(valor: boolean): void {
        this.poPagadasPorOtro = valor;
        this.poPagadasPorOtroChange.emit(valor);
    }
}
