import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { HabilidadElegidaDto, HabilidadesElegidasDto } from 'src/app/interfaces/personajes-api';
import { textoConSigno, textoTipoBonificador } from 'src/app/services/utils/equipo-texto';

/** Lo que se manda a guardar: todas las de esa regla, las de antes y las nuevas. */
export interface EleccionDeHabilidades {
    idRegla: number;
    habilidades: HabilidadElegidaDto[];
}

/**
 * Las habilidades que elige el personaje con sus aptitudes, dotes y rasgos (*Maestría en habilidades*, *Educación*…; API
 * 1.97.0): las elegidas, las que faltan y, para quien apunta en sus sesiones, elegirlas. Las ya elegidas solo las cambia el
 * máster de su campaña o, sin campaña, su dueño.
 */
@Component({
    selector: 'app-habilidades-elegidas',
    standalone: true,
    imports: [CommonModule, MatCheckboxModule],
    templateUrl: './habilidades-elegidas.component.html',
    styleUrls: ['./habilidades-elegidas.component.sass'],
})
export class HabilidadesElegidasComponent {
    @Input() reglas: HabilidadesElegidasDto[] = [];
    @Input() puedeElegir = false;
    @Input() puedeCambiar = false;
    @Input() guardando = false;
    @Output() elegir = new EventEmitter<EleccionDeHabilidades>();

    /** La regla que se está eligiendo, con sus habilidades en orden y las marcadas. */
    abierta: { idRegla: number; habilidades: HabilidadElegidaDto[]; marcadas: Set<string>; } | null = null;

    efecto(regla: HabilidadesElegidasDto): string {
        const partes = [
            regla.bonificador ? `${textoConSigno(regla.bonificador)}${this.tipo(regla)}` : '',
            regla.elegir10 ? 'elige 10 aunque lo amenacen o lo distraigan' : '',
        ].filter(Boolean).join(' y ');
        return regla.condicion ? `${partes}, ${regla.condicion}` : partes;
    }

    nombres(regla: HabilidadesElegidasDto): string {
        return regla.elegidas.map((h) => h.nombre).join(', ');
    }

    /** Por qué no puede elegir las que le faltan. */
    sinOpciones(regla: HabilidadesElegidasDto): string {
        return regla.rangosMinimos
            ? `hace falta una con ${regla.rangosMinimos} ${regla.rangosMinimos === 1 ? 'rango' : 'rangos'}`
            : 'no tiene ninguna que valga';
    }

    /** Si se abre para elegir: le faltan y tiene entre cuáles, o las cambia quien puede. */
    seElige(regla: HabilidadesElegidasDto): boolean {
        return this.puedeElegir && regla.cupo !== null && regla.cupo > 0
            && ((regla.faltan > 0 && regla.opciones.length > 0) || (this.puedeCambiar && regla.elegidas.length > 0));
    }

    abrir(regla: HabilidadesElegidasDto): void {
        this.abierta = {
            idRegla: regla.idRegla,
            habilidades: [...regla.elegidas, ...regla.opciones].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')),
            marcadas: new Set(regla.elegidas.map(this.clave)),
        };
    }

    marcada(habilidad: HabilidadElegidaDto): boolean {
        return this.abierta?.marcadas.has(this.clave(habilidad)) === true;
    }

    bloqueada(regla: HabilidadesElegidasDto, habilidad: HabilidadElegidaDto): boolean {
        if (this.guardando)
            return true;
        if (this.marcada(habilidad))
            return !this.puedeCambiar && regla.elegidas.some((h) => this.clave(h) === this.clave(habilidad));
        return (this.abierta?.marcadas.size ?? 0) >= (regla.cupo ?? 0);
    }

    marcar(habilidad: HabilidadElegidaDto, si: boolean): void {
        if (si)
            this.abierta?.marcadas.add(this.clave(habilidad));
        else
            this.abierta?.marcadas.delete(this.clave(habilidad));
    }

    guardar(regla: HabilidadesElegidasDto): void {
        if (!this.abierta || this.guardando)
            return;
        // Las de antes, primero y en su orden: si el cupo baja, cuentan las primeras.
        const antes = regla.elegidas.filter((h) => this.marcada(h));
        const nuevas = this.abierta.habilidades.filter((h) => this.marcada(h) && !antes.includes(h));
        this.elegir.emit({ idRegla: regla.idRegla, habilidades: [...antes, ...nuevas] });
        this.abierta = null;
    }

    porRegla = (_indice: number, regla: HabilidadesElegidasDto): number => regla.idRegla;

    private clave = (h: HabilidadElegidaDto): string => `${h.custom ? 'c' : ''}${h.id}|${h.idExtra ?? ''}`;

    private tipo(regla: HabilidadesElegidasDto): string {
        const nombre = textoTipoBonificador(regla.tipoBonificador?.nombre);
        return nombre ? ` de ${nombre}` : '';
    }
}
