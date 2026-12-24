import { Component, EventEmitter, Input, Output } from '@angular/core';
import { DatoFicha, datosEsenciaRasgo } from 'src/app/components/detalles/ficha';
import { ArmaNatural } from 'src/app/interfaces/arma-natural';
import { Comodin } from 'src/app/interfaces/comodin';
import { EspecialClaseDetalle, EspecialExtraRef, EspecialHabilidadRef } from 'src/app/interfaces/especial';
import { ManualDetalleNavigationService } from 'src/app/services/manual-detalle-navigation.service';
import { resolverExtraHabilidadVisible } from 'src/app/services/utils/habilidad-extra-visible';
import { NOMBRES_CARACTERISTICAS } from 'src/app/services/utils/caracteristicas';
import { compararTexto } from 'src/app/services/utils/orden-texto';
import { CompetenciasDeFicha, competenciasDeFicha, hayCompetenciasDeFicha } from 'src/app/services/utils/competencias';
import { nombreConSuExtra, tieneTextoVisible } from 'src/app/services/utils/texto-visible';
import { GrupoPrerrequisitos, agruparPrerrequisitos } from 'src/app/services/utils/prerrequisito-frase';
import { textoDeRequisitos } from 'src/app/services/utils/requisitos-de-extras';

/** Cómo se enseñan las claves de `Bonificadores` que no se leen bien tal cual. */
const NOMBRE_BONIFICADOR: Readonly<Record<string, string>> = {
    ...NOMBRES_CARACTERISTICAS,
    Caracteristica: 'Característica a elegir',
    Armadura_natural: 'Armadura natural',
    Tamano_pasos: 'Categorías de tamaño',
};

/** Una habilidad del especial, ya lista para enseñar: «Saber (arcano)» con sus rangos. */
interface HabilidadVisible {
    nombre: string;
    extra: string;
    rangos: number;
}

@Component({
    selector: 'app-detalles-especial',
    templateUrl: './detalles-especial.component.html',
    standalone: false
})
export class DetallesEspecialComponent {
    constructor(private manualDetalleNavSvc: ManualDetalleNavigationService) { }

    /**
     * «Modificar» en la cabecera (desde las pestañas, con permiso): en B, que no tiene «Modificar» en el menú, es por
     * donde se edita este catálogo.
     */
    @Input() modificable = false;
    @Output() modificar = new EventEmitter<EspecialClaseDetalle>();
    private especialActual!: EspecialClaseDetalle;

    @Input()
    set especial(valor: EspecialClaseDetalle) {
        this.especialActual = valor;
        this.etiquetas = this.construirEtiquetas();
        this.datos = this.construirDatos();
        this.bonificadores = this.getBonificadoresActivos();
        this.flagsExtra = this.getFlagsExtraActivos();
        this.sePierde = this.getSePierde();
        this.otorga = this.getLoQueOtorga();
        this.extras = this.getExtrasOrdenados();
        this.prerrequisitosAgrupados = agruparPrerrequisitos(valor?.Prerrequisitos);
        this.habilidades = this.getHabilidadesOrdenadas().map((habilidad) => ({
            nombre: habilidad.Habilidad,
            extra: this.getExtraVisibleHabilidad(habilidad),
            rangos: habilidad.Rangos,
        }));
        this.armasNaturales = valor?.Armas_naturales ?? [];
        this.dotesLista = (valor?.Dotes_lista ?? []).map((item) => nombreConSuExtra(item.Dote, item.Extra));
        this.habilidadesPorExtra = Array.from((valor?.Habilidades_por_extra ?? []).reduce((grupos, fila) => {
            const grupo = grupos.get(fila.Extra) ?? [];
            grupo.push(`${fila.Habilidad} +${fila.Bonificador}`);
            return grupos.set(fila.Extra, grupo);
        }, new Map<string, string[]>()), ([extra, habilidades]) => ({ extra, habilidades: habilidades.join(', ') }));
        this.armasConDanoDelExtra = this.armasNaturales.some((arma) => !tieneTextoVisible(arma.Dano));
        this.competencias = competenciasDeFicha(valor?.Competencias);
        this.hayCompetencias = hayCompetenciasDeFicha(this.competencias);
    }
    get especial(): EspecialClaseDetalle {
        return this.especialActual;
    }

    @Output() subtipoDetalles: EventEmitter<{ Id?: number | null; Nombre: string; }> = new EventEmitter<{ Id?: number | null; Nombre: string; }>();
    /** Un arma o una armadura de sus competencias: abre su detalle. */
    @Output() armaDetallesId: EventEmitter<number> = new EventEmitter<number>();
    @Output() armaduraDetallesId: EventEmitter<number> = new EventEmitter<number>();

    /** Cómo se elige: usa extra, repetible… */
    etiquetas: string[] = [];
    datos: DatoFicha[] = [];
    bonificadores: { clave: string, valor: number }[] = [];
    flagsExtra: string[] = [];
    /** Con qué pierde lo que suma a la CA y a la velocidad (`Se_pierde`). */
    sePierde: string[] = [];
    /** Lo que da en la creación del personaje (`Otorga_dote`, `Otorga_familiar`, `Otorga_companero`,
     * `Otorga_enemigo_predilecto`). */
    otorga: string[] = [];
    extras: EspecialExtraRef[] = [];
    habilidades: HabilidadVisible[] = [];
    /** La lista cerrada de la dote que da (`Dotes_lista`: el ronin, el mago elfo; tanda 8g), «Dote (extra)». */
    dotesLista: string[] = [];
    /** Lo que suma según el extra elegido (`Habilidades_por_extra`: Entrenamiento de especialista; tanda 8g). */
    habilidadesPorExtra: Array<{ extra: string; habilidades: string; }> = [];
    /** Las armas naturales que da a quien la tiene (`Armas_naturales`: el golpetazo de las clases de monstruo). */
    armasNaturales: ArmaNatural[] = [];
    /** Las competencias que da (`Competencias`: la *Senda de la hoja* del pirata; tanda 8s), para el lateral (D1). */
    competencias: CompetenciasDeFicha = { armas: [], armaduras: [] };
    hayCompetencias = false;
    /** Si alguna no trae su daño: es el del extra de cada nivel. */
    armasConDanoDelExtra = false;
    /** Con qué actitud se puede elegir (`Prerrequisitos`), con la frase de la API. */
    prerrequisitosAgrupados: GrupoPrerrequisitos[] = [];

    readonly tieneTextoVisible = tieneTextoVisible;

    getBonificadoresActivos(): { clave: string, valor: number }[] {
        if (!this.especial?.Bonificadores)
            return [];
        return Object.entries(this.especial.Bonificadores)
            .filter(([, value]) => value !== 0)
            .map(([clave, valor]) => ({ clave: NOMBRE_BONIFICADOR[clave] ?? clave.replace(/_/g, ' '), valor }));
    }

    getFlagsExtraActivos(): string[] {
        if (!this.especial?.Flags_extra)
            return [];

        const flags = this.especial.Flags_extra;
        const activos: string[] = [];
        if (flags.Da_CA) activos.push('Da CA');
        if (flags.Da_armadura_natural) activos.push('Da armadura natural');
        if (flags.Da_RD) activos.push('Da RD');
        if (flags.Da_velocidad) activos.push('Da velocidad');
        return activos;
    }

    /** Con qué pierde lo que suma a la CA y a la velocidad: «Armadura ligera o más», «Escudo», «Carga intermedia o más». */
    getSePierde(): string[] {
        const sePierde = this.especial?.Se_pierde;
        if (!sePierde)
            return [];
        return [
            sePierde.Armadura ? `Armadura ${sePierde.Armadura.Nombre.toLocaleLowerCase('es')} o más` : '',
            sePierde.Escudo ? 'Escudo' : '',
            sePierde.Carga ? `Carga ${sePierde.Carga.Nombre.toLocaleLowerCase('es')} o más` : '',
        ].filter((texto) => texto.length > 0);
    }

    getLoQueOtorga(): string[] {
        const especial = this.especial;
        return [
            especial?.Otorga_dote ? 'Una dote adicional' : '',
            especial?.Otorga_familiar ? 'Un familiar' : '',
            especial?.Otorga_companero ? 'Un compañero animal' : '',
            especial?.Otorga_enemigo_predilecto ? 'Una elección de enemigo predilecto' : '',
        ].filter((texto) => texto.length > 0);
    }

    /** Lo que pide elegir el extra (tanda 11: «Clérigo de nivel 1»), con las frases de la API; vacío si nada. */
    requisitosDelExtra(extra: EspecialExtraRef): string {
        return textoDeRequisitos(extra?.Prerrequisitos);
    }

    getExtrasOrdenados(): EspecialExtraRef[] {
        return [...(this.especial?.Extras ?? [])]
            .filter(extra => this.tieneTextoVisible(extra?.Extra))
            .sort((a, b) => Number(a.Orden ?? 0) - Number(b.Orden ?? 0));
    }

    getHabilidadesOrdenadas(): EspecialHabilidadRef[] {
        return [...(this.especial?.Habilidades ?? [])]
            .filter(habilidad => this.tieneTextoVisible(habilidad?.Habilidad))
            .sort((a, b) => compararTexto(a.Habilidad, b.Habilidad));
    }

    /** El extra de una habilidad que mejora la aptitud: «Elegir» solo con la marca de la API (`Extra_comodin`), nunca por
     * su id ni porque la aptitud use extra (Trepar, sin extras, no es «Trepar (Elegir)»). */
    getExtraVisibleHabilidad(habilidad: { Id_extra?: number | null; Extra?: string; Extra_comodin?: Comodin | null; }): string {
        return resolverExtraHabilidadVisible({
            extra: habilidad?.Extra,
            idExtra: habilidad?.Id_extra,
            extraComodin: habilidad?.Extra_comodin,
            soportaExtra: false,
        });
    }

    /** La cita de la cabecera (el manual y su página, de la caché `especiales`): abre el detalle del manual. */
    abrirDetalleManual() {
        this.manualDetalleNavSvc.abrirDetalleManual({
            id: this.especial?.Manual?.Id,
            nombre: this.especial?.Manual?.Nombre,
        });
    }

    abrirDetalleSubtipo() {
        const nombre = `${this.especial?.Subtipo?.Nombre ?? ''}`.trim();
        if (!this.tieneTextoVisible(nombre))
            return;
        const id = Number(this.especial?.Subtipo?.Id);
        this.subtipoDetalles.emit({
            Id: Number.isFinite(id) && id > 0 ? id : null,
            Nombre: nombre,
        });
    }

    private construirEtiquetas(): string[] {
        const especial = this.especial;
        return [
            especial?.Extra ? 'Usa extra' : '',
            especial?.Activa_extra ? 'Activa extra' : '',
            especial?.Repetible ? 'Repetible' : '',
            especial?.Repite_mismo_extra ? 'Repite el mismo extra' : '',
            especial?.Repite_combinacion ? 'Repite combinación' : '',
        ].filter((etiqueta) => etiqueta.length > 0);
    }

    private construirDatos(): DatoFicha[] {
        const especial = this.especial;
        if (!especial)
            return [];
        return [
            // La que suma a la CA (`id_c_ca`: la Sabiduría del monje).
            { etiqueta: 'Característica a la CA', valor: (especial.Caracteristica?.Id ?? 0) > 0 ? especial.Caracteristica.Nombre : null },
            // El tipo de lo que suma a la CA y a la velocidad, y la tabla de otra clase a la que suma sus niveles (API 1.32.0).
            { etiqueta: 'Tipo de bonificador', valor: especial.Tipo_bonificador?.Nombre || null },
            {
                etiqueta: 'Cuenta como niveles de',
                valor: (especial.Niveles_como_clase ?? [])
                    .map((nivel) => `${nivel.Clase.Nombre} (${nivel.Especial.Nombre})`)
                    .join(', ') || null,
            },
            {
                etiqueta: 'Subtipo',
                valor: (especial.Subtipo?.Id ?? 0) > 0 ? especial.Subtipo.Nombre : null,
                alPulsar: () => this.abrirDetalleSubtipo(),
            },
            // La aptitud cuyos prerrequisitos cumple, sin sumarse, y el extra con el que la cumple (tandas 8e y 11).
            {
                etiqueta: 'Cumple los prerrequisitos de',
                valor: especial.Cumple_como ? nombreConSuExtra(especial.Cumple_como.Nombre, especial.Cumple_como.Extra?.Nombre ?? '') : null,
            },
            // Las dotes que da con cada extra de otra dote suya (tanda 10: *Lanzamiento crítico*).
            { etiqueta: 'Dotes que da', valor: (especial.Dotes_derivadas ?? []).map((d) => d.Frase).filter((f) => tieneTextoVisible(f)).join('; ') || null },
            // Lo que suma con el modificador de una característica (Gracia divina, el Carisma a las salvaciones).
            { etiqueta: 'Con sus características', valor: (especial.Modificadores_de_caracteristica ?? []).map((m) => m.Frase).filter((f) => tieneTextoVisible(f)).join('; ') || null },
            ...datosEsenciaRasgo(especial.Esencia),
        ];
    }
}
