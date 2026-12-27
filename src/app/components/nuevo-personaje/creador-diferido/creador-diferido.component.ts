import { Component, Input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import type { TabControlComponent } from 'src/app/components/base/tab-control/tab-control.component';
// Solo se nombra en `imports` y dentro del `@defer`: así el creador, sus ventanas y su motor salen en su propio trozo.
import { CreadorComponent } from '../creador/creador.component';

/** La pestaña «Nuevo personaje»: el creador se descarga la primera vez que se abre y, mientras, sale «Cargando…». */
@Component({
    selector: 'app-creador-diferido',
    standalone: true,
    imports: [MatIconModule, CreadorComponent],
    templateUrl: './creador-diferido.component.html',
    styleUrls: ['./creador-diferido.component.sass'],
})
export class CreadorDiferidoComponent {
    @Input({ required: true }) pestanas!: TabControlComponent;
}
