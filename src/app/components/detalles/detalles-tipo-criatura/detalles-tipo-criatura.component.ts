import { Component, EventEmitter, Input, Output } from '@angular/core';
import { DatoFicha } from 'src/app/components/detalles/ficha';
import { ClaseProgressionCatalogItem } from 'src/app/interfaces/clase';
import { Rasgo } from 'src/app/interfaces/rasgo';
import { TipoCriatura } from 'src/app/interfaces/tipo_criatura';
import { ManualDetalleNavigationService } from 'src/app/services/manual-detalle-navigation.service';
import { UserService } from 'src/app/services/user.service';
import { puedeModificarDesdeDetalle } from 'src/app/services/utils/permisos-catalogo';
import { mayusculaInicial } from 'src/app/services/utils/formato-registros';
import { toNumber } from 'src/app/services/utils/normalizacion';
import { tieneTextoVisible } from 'src/app/services/utils/texto-visible';

@Component({
    selector: 'app-detalles-tipo-criatura',
    templateUrl: './detalles-tipo-criatura.component.html',
    standalone: false
})
export class DetallesTipoCriaturaComponent {
    constructor(private manualDetalleNavSvc: ManualDetalleNavigationService, private userSvc: UserService) { }

    /** El lápiz «Modificar»: abre la pestaña de modificar el tipo de criatura. Sin quien lo escuche, no sale. */
    @Output() modificar = new EventEmitter<TipoCriatura>();

    get puedeModificar(): boolean {
        return puedeModificarDesdeDetalle(this.modificar, this.userSvc, 'tipos de criatura');
    }

    private tipoData!: TipoCriatura;

    // Lo que pinta la ficha, calculado una vez al recibir el tipo.
    /** Dados de golpe, progresiones de ataque base y salvaciones, puntos de habilidad, tesoro e Inteligencia máxima. */
    datos: DatoFicha[] = [];
    /** Lo que necesita la criatura y cómo le afecta el combate (comer, respirar, críticos…). */
    naturaleza: DatoFicha[] = [];
    rasgos: Rasgo[] = [];

    @Input()
    set tipo(value: TipoCriatura) {
        this.tipoData = value;
        // Los puntos por DG del tipo, de la API; una caché anterior a la versión 3 solo trae su id (1 → 2, 2 → 4…).
        const puntos = toNumber(value?.Puntos_habilidad) || toNumber(value?.Id_puntos_habilidad) * 2;
        this.datos = [
            { etiqueta: 'Dados de golpe', valor: this.textoDado(value?.Tipo_dado) },
            { etiqueta: 'Ataque base', valor: this.textoProgresion(value?.Progresion_ataque) },
            { etiqueta: 'Fortaleza', valor: this.textoProgresion(value?.Progresion_fortaleza) },
            { etiqueta: 'Reflejos', valor: this.textoProgresion(value?.Progresion_reflejos) },
            { etiqueta: 'Voluntad', valor: this.textoProgresion(value?.Progresion_voluntad) },
            { etiqueta: 'Puntos de habilidad por DG', valor: value ? puntos : null, detalle: '+ mod. de Int' },
            // Las habilidades a las que el tipo cambia la característica (el muerto viviente, Carisma en Concentración).
            ...(value?.Habilidades_caracteristica ?? []).map((h) => ({
                etiqueta: `Característica de ${h.Habilidad}`, valor: tieneTextoVisible(h.Caracteristica) ? h.Caracteristica : null,
            })),
            { etiqueta: 'Tesoro', valor: mayusculaInicial(value?.Tesoro) },
            // -1: sin límite. Los demás, la Inteligencia más alta que puede tener (2 los animales, 0 los cienos).
            {
                etiqueta: 'Inteligencia máxima',
                valor: value && toNumber(value.Limite_inteligencia) >= 0 ? toNumber(value.Limite_inteligencia) : null,
            },
            // Al avanzar a un monstruo por DG (Manual de monstruos, págs. 290-294): la tabla 4-4 y los PG del constructo.
            {
                etiqueta: 'DG añadidos por cada +1 al VD',
                valor: toNumber(value?.Dg_por_vd_avance) > 0 ? toNumber(value?.Dg_por_vd_avance) : null,
                detalle: 'al avanzarlo por DG',
            },
            {
                etiqueta: 'PG adicionales por tamaño',
                valor: (value?.Pg_por_tamano ?? []).map((f) => `${f.Tamano} ${f.Pg}`).join(' · ') || null,
            },
        ];
        this.naturaleza = value ? [
            { etiqueta: 'Necesita comer', valor: !!value.Come },
            { etiqueta: 'Necesita respirar', valor: !!value.Respira },
            { etiqueta: 'Necesita dormir', valor: !!value.Duerme },
            { etiqueta: 'Recibe críticos', valor: !!value.Recibe_criticos },
            { etiqueta: 'Puede ser flanqueado', valor: !!value.Puede_ser_flanqueado },
            { etiqueta: 'Pierde la Constitución', valor: value.Pierde_constitucion ? true : null },
        ] : [];
        this.rasgos = (value?.Rasgos ?? []).filter((rasgo) => tieneTextoVisible(rasgo?.Nombre));
    }

    get tipo(): TipoCriatura {
        return this.tipoData;
    }

    @Output() rasgoDetalles: EventEmitter<Rasgo> = new EventEmitter<Rasgo>();

    abrirDetalleManual() {
        this.manualDetalleNavSvc.abrirDetalleManual(this.tipo?.Manual);
    }

    verDetallesRasgo(value: Rasgo) {
        this.rasgoDetalles.emit(value);
    }

    /** «d8»: la caché da las caras del dado de golpe. */
    private textoDado(dado: unknown): string | null {
        const caras = toNumber(dado);
        if (caras > 0)
            return `d${caras}`;
        return tieneTextoVisible(`${dado ?? ''}`) ? `${dado}` : null;
    }

    /** «Bueno (+20)»: el nombre de la progresión (de la API, por sus valores) y su primer bonificador a nivel 20. */
    private textoProgresion(progresion: ClaseProgressionCatalogItem | null | undefined): string | null {
        if (!progresion)
            return null;
        const ultimo = `${progresion.Valores[progresion.Valores.length - 1] ?? ''}`.split('/')[0].trim();
        return ultimo.length > 0 ? `${progresion.Nombre} (${ultimo})` : progresion.Nombre;
    }
}
