import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { Personaje } from 'src/app/interfaces/personaje';
import { NuevoPersonajeService } from 'src/app/services/nuevo-personaje.service';
import { ClaveHabilidad, claveHabilidad } from 'src/app/services/utils/habilidad-clave';
import { extraHabilidadElegido } from 'src/app/services/utils/habilidad-extra-visible';
import { idFilaHabilidad } from 'src/app/services/utils/falta-habilidades';
import { toInt } from 'src/app/services/utils/normalizacion';

type Habilidad = Personaje['Habilidades'][number];

/**
 * El reparto de los rangos de un nivel con el motor de la creación (su sesión de habilidades abierta): la tabla con − / +,
 * los rangos de este nivel y su tope. La usan la subida de nivel y la corrección de la ficha (cada nivel otra vez), con su
 * propia instancia del motor; el botón para cerrarlo es de cada pantalla.
 */
@Component({
    selector: 'app-reparto-rangos',
    standalone: true,
    imports: [CommonModule, MatButtonModule, MatIconModule],
    templateUrl: './reparto-rangos.component.html',
    styleUrls: ['../subir-nivel/subir-nivel.component.sass'],
})
export class RepartoRangosComponent {
    @Input({ required: true }) motor!: NuevoPersonajeService;
    /** El título de la tarjeta (por defecto, los puntos que quedan). */
    @Input() titulo = '';

    readonly idFila = idFilaHabilidad;

    /** Las que pedían su especialidad en este reparto: se puede cambiar de idea hasta cerrarlo. */
    private readonly porElegir = new Set<ClaveHabilidad>();

    get habilidades(): Habilidad[] {
        return this.motor.getHabilidadesSesion();
    }

    get puntosRestantes(): number {
        return toInt(this.motor.EstadoFlujo.habilidades.puntosRestantes);
    }

    esDeClase(habilidad: Habilidad): boolean {
        return this.motor.esHabilidadClaseaEfectiva(claveHabilidad(habilidad));
    }

    limite(habilidad: Habilidad): number {
        return this.motor.obtenerLimiteRangoHabilidad(claveHabilidad(habilidad));
    }

    puedeSubir(habilidad: Habilidad): boolean {
        return this.motor.puedeSubirRangoHabilidad(claveHabilidad(habilidad));
    }

    rangosDelNivel(habilidad: Habilidad): number {
        return Math.max(0, Math.trunc(Number(habilidad?.Rangos ?? 0))
            - Math.trunc(Number(this.motor.EstadoFlujo.habilidades.rangosIniciales?.[claveHabilidad(habilidad)] ?? 0)));
    }

    /**
     * Las especialidades de una habilidad que este nivel hace de clase (los Saberes del mago) o en la que se compran rangos
     * y aún no dice cuál. La que ya tenía elegida al entrar no se cambia aquí.
     */
    especialidades(habilidad: Habilidad): string[] {
        const clave = claveHabilidad(habilidad);
        if (this.motor.esExtraHabilidadPendienteParaSesion(habilidad))
            this.porElegir.add(clave);
        return this.porElegir.has(clave) ? this.motor.getOpcionesExtraHabilidad(habilidad).map((o) => o.Extra) : [];
    }

    especialidad(habilidad: Habilidad): string {
        return extraHabilidadElegido(habilidad.Extra) ? `${habilidad.Extra}` : '';
    }

    get faltanEspecialidades(): boolean {
        return this.habilidades.some((h) => this.motor.esExtraHabilidadPendienteParaSesion(h));
    }

    elegirEspecialidad(habilidad: Habilidad, extra: string): void {
        this.motor.setExtraHabilidad(claveHabilidad(habilidad), extra);
    }

    ajustar(habilidad: Habilidad, delta: number): void {
        this.motor.ajustarRangoHabilidad(claveHabilidad(habilidad), delta);
    }
}
