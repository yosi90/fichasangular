import { Component, Input } from '@angular/core';
import { Personaje } from 'src/app/interfaces/personaje';
import { PiezasComunesModule } from '../../piezas-comunes.module';
import { ImagenesPersonajeComponent } from './imagenes-personaje.component';
import { VozPersonajeComponent } from './voz-personaje.component';

/**
 * Las tarjetas «Imágenes» y «Voces» de la ficha del personaje, cargadas aparte (`@defer`): su código no va en el bundle
 * inicial. Cada tarjeta sale solo si tiene algo que enseñar (`visible`), y hasta que llega su código no hay nada.
 */
@Component({
    selector: 'app-multimedia-personaje',
    standalone: true,
    imports: [PiezasComunesModule, ImagenesPersonajeComponent, VozPersonajeComponent],
    template: `
        @defer (on immediate) {
            <app-ficha-lateral titulo="Imágenes" [class.ficha-oculta]="!imagenes.visible">
                <app-imagenes-personaje #imagenes [pj]="pj"></app-imagenes-personaje>
            </app-ficha-lateral>
            <app-ficha-lateral titulo="Voces" [class.ficha-oculta]="!voz.visible">
                <app-voz-personaje #voz [pj]="pj"></app-voz-personaje>
            </app-ficha-lateral>
        }`,
    // Sin caja propia: lo de dentro sigue en su sitio, como antes.
    host: { style: 'display: contents' },
})
export class MultimediaPersonajeComponent {
    @Input() pj: Personaje | null = null;
}
