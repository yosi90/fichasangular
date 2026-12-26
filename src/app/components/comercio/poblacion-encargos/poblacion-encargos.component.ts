import { Component, EventEmitter, Input, Output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { Encargo, EncargosCampana, PiezaMaldita } from 'src/app/interfaces/comercio';
import { textoCuandoSeRecoge, textoQuienLoHace } from 'src/app/services/utils/comercio-texto';
import { textoPrecio } from 'src/app/services/utils/equipo-texto';

/** Los encargos sin recoger de la campaña y las piezas malditas que llevan los personajes sin saberlo, para el máster. */
@Component({
    selector: 'app-poblacion-encargos',
    templateUrl: './poblacion-encargos.component.html',
    styleUrls: ['./poblacion-encargos.component.sass'],
    imports: [MatButtonModule],
})
export class PoblacionEncargosComponent {
    /** `null` si no se han podido leer. */
    @Input() datos: EncargosCampana | null = null;
    @Input() malditos: PiezaMaldita[] = [];
    @Input() ocupada = false;
    @Input() reintentar: () => void = () => undefined;
    @Output() readonly descubrir = new EventEmitter<PiezaMaldita>();

    readonly textoPrecio = textoPrecio;
    readonly quien = (encargo: Encargo): string => textoQuienLoHace(encargo);
    readonly cuando = textoCuandoSeRecoge;
}
