import { unirLista } from 'src/app/components/detalles/ficha/ficha';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { TipoRol, tipoRolDeConjuro } from 'src/app/services/utils/iconos-rol';
import { DatoFicha, EtiquetaFicha, nivelLanzadorDeSortilega, tieneNivelLanzadorFijo, unirTipo } from 'src/app/components/detalles/ficha';
import { AptitudSortilega } from 'src/app/interfaces/aptitud-sortilega';
import { Conjuro } from 'src/app/interfaces/conjuro';
import { Id_nombre } from 'src/app/interfaces/genericas';
import { ManualDetalleNavigationService } from 'src/app/services/manual-detalle-navigation.service';
import { UserService } from 'src/app/services/user.service';
import { puedeModificarDesdeDetalle } from 'src/app/services/utils/permisos-catalogo';
import { textoDias } from 'src/app/services/utils/comercio-texto';
import { LineaCdEpica, lineasDeLaCd, textoRitual } from 'src/app/services/utils/conjuro-epico';
import { textoPrecio } from 'src/app/services/utils/equipo-texto';
import { formatoPx } from 'src/app/services/utils/sesiones-texto';
import { toInt } from 'src/app/services/utils/normalizacion';
import { frasesVisibles, tieneNumeroVisible, tieneTextoVisible } from 'src/app/services/utils/texto-visible';

@Component({
    selector: 'app-detalles-conjuro',
    templateUrl: './detalles-conjuro.component.html',
    standalone: false
})
export class DetallesConjuroComponent {
    constructor(private manualDetalleNavSvc: ManualDetalleNavigationService, private userSvc: UserService) { }

    @Input()
    set sortilega(value: {ap: AptitudSortilega, fuente: string}) {
        this.ap = value.ap;
        this.fuente =  value.fuente;
        this.conjuro = value.ap.Conjuro;
    }
    @Input()
    set conjuro(value: Conjuro) {
        this.conjuroData = value;
        this.tipoCabecera = this.construirTipo();
        this.iconoCabecera = tipoRolDeConjuro(value);
        this.etiquetas = this.construirEtiquetas();
        this.datos = this.construirDatos();
        this.datosSortilega = this.construirDatosSortilega();
        this.desarrollo = this.construirDesarrollo();
        this.lineasCd = lineasDeLaCd(value?.Epico?.Partes ?? []);
    }
    get conjuro(): Conjuro {
        return this.conjuroData;
    }

    /**
     * El lápiz «Modificar»: abre la pestaña de modificar el conjuro. Sin quien lo escuche (la sortílega, la ficha), no
     * sale.
     */
    @Output() modificar: EventEmitter<Conjuro> = new EventEmitter<Conjuro>();

    /** Solo con permiso: el de crear conjuros, que es el que pide `PUT /conjuros/<id>` (`permisos-catalogo.ts`). */
    get puedeModificar(): boolean {
        return !this.ap && puedeModificarDesdeDetalle(this.modificar, this.userSvc, 'conjuros');
    }

    private conjuroData!: Conjuro;
    ap!: AptitudSortilega;
    fuente: string = '';

    /** La línea del tipo de la cabecera. */
    tipoCabecera = '';
    /** El icono de la cabecera: el de su catálogo y variante (`ICONOS_ROL`). */
    iconoCabecera: TipoRol = 'conjuro';
    etiquetas: EtiquetaFicha[] = [];
    /** Los datos clave, en el orden del manual. Lo que la API da `null` no sale. */
    datos: DatoFicha[] = [];
    /** Lo propio de la aptitud sortílega: con qué nivel la usa, cuántas veces y de dónde le viene. */
    datosSortilega: DatoFicha[] = [];
    /** Lo que cuesta tener un conjuro épico, una vez. */
    desarrollo: DatoFicha[] = [];
    /** De qué sale la CD de un conjuro épico. */
    lineasCd: LineaCdEpica[] = [];

    abrirDetalleManual() {
        this.manualDetalleNavSvc.abrirDetalleManual(this.conjuro?.Manual);
    }

    getDescriptores(lista: Id_nombre[]): string {
        return lista.map(d => d.Nombre).join(', ')
    }

    get tieneDescriptores(): boolean {
        return this.descriptoresVisibles.length > 0;
    }

    get descriptoresVisibles(): Id_nombre[] {
        return (Array.isArray(this.conjuro?.Descriptores) ? this.conjuro.Descriptores : [])
            .filter((item) => this.hasText(item?.Nombre));
    }

    get muestraAumentos(): boolean {
        return this.conjuro?.Psionico === true && this.hasText(this.conjuro?.Descripcion_aumentos);
    }

    get tituloComponentes(): string {
        return this.conjuro?.Psionico === true ? 'Despliegues' : 'Componentes';
    }

    get componentesVisibles(): Conjuro['Componentes'] {
        return (Array.isArray(this.conjuro?.Componentes) ? this.conjuro.Componentes : [])
            .filter((item) => this.hasText(item?.Componente));
    }

    get nivelesClaseVisibles(): Conjuro['Nivel_clase'] {
        return (Array.isArray(this.conjuro?.Nivel_clase) ? this.conjuro.Nivel_clase : [])
            .filter((item) => toInt(item?.Id_clase) > 0 && this.hasText(item?.Clase));
    }

    /** Con qué aptitudes de esa clase es espontáneo (tanda 11), con las frases de la API: «… (Energía positiva)». */
    frasesEspontaneoCon(nivel: Conjuro['Nivel_clase'][number]): string {
        return unirLista(frasesVisibles(nivel?.Espontaneo_con), 'o');
    }

    get nivelesDominioVisibles(): Conjuro['Nivel_dominio'] {
        if (this.conjuro?.Psionico === true)
            return [];
        return (Array.isArray(this.conjuro?.Nivel_dominio) ? this.conjuro.Nivel_dominio : [])
            .filter((item) => toInt(item?.Id_dominio) > 0 && this.hasText(item?.Dominio));
    }

    get nivelesDisciplinaVisibles(): Conjuro['Nivel_disciplinas'] {
        if (this.conjuro?.Psionico !== true)
            return [];
        return (Array.isArray(this.conjuro?.Nivel_disciplinas) ? this.conjuro.Nivel_disciplinas : [])
            .filter((item) => toInt(item?.Id_disciplina) > 0 && this.hasText(item?.Disciplina));
    }

    get esSortilega(): boolean {
        return !!this.ap && this.hasText(this.fuente);
    }

    /**
     * La línea del tipo: «Conjuro arcano · Transmutación [Fuego]» o «Poder psiónico · Metacreatividad (Creación)», con
     * «Aptitud sortílega» delante si se ve como la de una criatura o un personaje.
     */
    private construirTipo(): string {
        const c = this.conjuro;
        const clase = c?.Psionico
            ? 'Poder psiónico'
            : `Conjuro${c?.Epico ? ' épico' : ''}${c?.Arcano && c?.Divino ? ' arcano y divino' : c?.Arcano ? ' arcano' : c?.Divino ? ' divino' : ''}`;
        // La disciplina lleva su subdisciplina entre paréntesis («Metacreatividad (Creación)»).
        const subdisciplinas = (c?.Disciplina?.Subdisciplinas ?? []).map((sub) => `${sub?.Nombre ?? ''}`.trim()).filter((nombre) => this.hasText(nombre));
        const disciplina = [c?.Disciplina?.Nombre, subdisciplinas.length > 0 ? `(${subdisciplinas.join(', ')})` : '']
            .filter((parte) => this.hasText(parte)).join(' ');
        const rama = c?.Psionico ? disciplina : c?.Escuela?.Nombre;
        const descriptores = this.tieneDescriptores ? `[${this.getDescriptores(this.descriptoresVisibles)}]` : '';
        const ramaConDescriptores = [this.hasText(rama) ? `${rama}`.trim() : '', descriptores].filter(Boolean).join(' ');
        return unirTipo([this.esSortilega ? 'Aptitud sortílega' : null, clase, ramaConDescriptores]);
    }

    private construirEtiquetas(): EtiquetaFicha[] {
        return ([
            this.conjuro?.Permanente ? { texto: 'Puede hacerse permanente' } : null,
            // Una escuela propia: homebrew aunque el conjuro no lo diga.
            !this.conjuro?.Psionico && this.conjuro?.Escuela?.Oficial === false
                ? { texto: 'Escuela homebrew', ayuda: `${this.conjuro.Escuela.Nombre} no es una escuela de los manuales oficiales`, aviso: true }
                : null,
        ] as (EtiquetaFicha | null)[]).filter((etiqueta): etiqueta is EtiquetaFicha => etiqueta !== null);
    }

    private construirDatos(): DatoFicha[] {
        const c = this.conjuro;
        const psionico = c?.Psionico === true;
        return [
            { etiqueta: 'Tiempo de lanzamiento', valor: c?.Tiempo_lanzamiento },
            { etiqueta: this.tituloComponentes, valor: this.componentesVisibles.map(item => item.Componente).join(', ') },
            { etiqueta: 'Alcance', valor: c?.Alcance === '0' ? 'Personal' : c?.Alcance },
            { etiqueta: 'Duración', valor: c?.Duracion },
            { etiqueta: 'Objetivo', valor: c?.Objetivo },
            { etiqueta: 'Efecto', valor: c?.Efecto },
            { etiqueta: 'Área', valor: c?.Area },
            { etiqueta: 'Tirada de salvación', valor: c?.Tipo_salvacion },
            { etiqueta: 'Resistencia a conjuros', valor: !psionico || c?.Resistencia_conjuros ? !!c?.Resistencia_conjuros : null },
            { etiqueta: 'Resistencia a poderes', valor: psionico || c?.Resistencia_poderes ? !!c?.Resistencia_poderes : null },
            { etiqueta: 'Puntos de poder', valor: psionico && tieneNumeroVisible(c?.Puntos_poder) ? Number(c.Puntos_poder) : null },
            { etiqueta: 'CD de Conocimiento de conjuros', valor: c?.Epico?.Cd },
            { etiqueta: 'Coste al lanzarlo', valor: c?.Epico && c.Coste_px ? `${formatoPx(c.Coste_px)} PX` : null },
            { etiqueta: 'Daño al lanzador', valor: c?.Epico?.Retroceso_d6 ? `${c.Epico.Retroceso_d6}d6` : null },
            { etiqueta: 'Ritual', valor: textoRitual(c?.Epico?.Ritual) },
            { etiqueta: 'Listas comunes', valor: this.textoListasComunes() },
            { etiqueta: 'Requisito del lanzador', valor: this.textoRequisitosDelLanzador() },
        ];
    }

    /** «Santificado (no para un personaje maligno)»: sus listas comunes, con la frase de la API (C14 del lote 1; tanda 10). */
    private textoListasComunes(): string | null {
        const listas = (this.conjuro?.Listas_comunes ?? []).map((lista) => lista.Frase || lista.Nombre)
            .filter((texto) => this.hasText(texto));
        return listas.length > 0 ? listas.join(', ') : null;
    }

    /** «Drow: un lanzador de raza Drow, de raza Drow menor o de raza Drow profundo»: la frase de la API (C17; tanda 10). */
    private textoRequisitosDelLanzador(): string | null {
        const textos = this.componentesVisibles
            .filter((componente) => this.hasText(componente.Frase_lanzador))
            .map((componente) => `${componente.Componente}: ${componente.Frase_lanzador}`);
        return textos.length > 0 ? textos.join('; ') : null;
    }

    private construirDesarrollo(): DatoFicha[] {
        const desarrollo = this.conjuro?.Epico?.Desarrollo;
        if (!desarrollo)
            return [];
        return [
            { etiqueta: 'Coste', valor: textoPrecio(desarrollo.Po) },
            { etiqueta: 'Tiempo', valor: textoDias(desarrollo.Dias) },
            { etiqueta: 'Experiencia', valor: `${formatoPx(desarrollo.Px)} PX` },
        ];
    }

    private construirDatosSortilega(): DatoFicha[] {
        if (!this.esSortilega)
            return [];
        const nivelLanzador = nivelLanzadorDeSortilega(this.ap);
        return [
            // Sin uno fijo (0 o vacío), nada: como en las líneas de la raza, el monstruo y la plantilla.
            { etiqueta: 'Nivel de lanzador', valor: tieneNivelLanzadorFijo(nivelLanzador) ? nivelLanzador : null },
            { etiqueta: 'CD', valor: tieneNumeroVisible(this.ap.Cd) ? this.ap.Cd : null },
            { etiqueta: 'Usos diarios', valor: this.ap.Usos_diarios },
            { etiqueta: 'Dados de golpe necesarios', valor: tieneNumeroVisible(this.ap.Dgs_necesarios) ? this.ap.Dgs_necesarios : null },
            { etiqueta: 'La obtuvo de', valor: this.ap.Origen !== this.fuente ? this.ap.Origen : null },
        ];
    }

    /** Sin dato, la API da `null` (antes, «No especifica»). */
    private hasText(value: any): boolean {
        return tieneTextoVisible(`${value ?? ''}`);
    }

}
