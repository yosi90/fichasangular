import { datosDeRc } from 'src/app/services/utils/resistencia-conjuros';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import {
    DatoFicha, FilaMoldeadoRacial, datosEsenciaRasgo, datosMoldeadoRacial, datosVisibles, detalleDeSortilega, filasMoldeadoRacial,
} from 'src/app/components/detalles/ficha';
import { RacialDetalle } from 'src/app/interfaces/racial';
import { LineaDeSangreCatalogo } from 'src/app/interfaces/linea-de-sangre';
import { ManualDetalleNavigationService } from 'src/app/services/manual-detalle-navigation.service';
import { mayusculaInicial } from 'src/app/services/utils/formato-registros';
import { rasgosPorNivelDeLinea, textoPlazos } from 'src/app/services/utils/lineas-de-sangre';
import { textoConSigno } from 'src/app/services/utils/equipo-texto';
import { resolverExtraHabilidadVisible } from 'src/app/services/utils/habilidad-extra-visible';
import { toBoolean, toInt, toPositiveInt } from 'src/app/services/utils/normalizacion';
import { textoVisible, tieneTextoVisible } from 'src/app/services/utils/texto-visible';
import { frasesProgresionRacial, textoCdRacial } from 'src/app/services/utils/racial-progresion';
import { frasesPuntosPoderDeRasgo } from 'src/app/services/utils/reserva-psionica';
import { frasesBonificadoresDeRasgo } from 'src/app/services/utils/habilidades-raciales';
import { RAZA, TIPO_CRIATURA } from 'src/app/services/utils/nombres-de-catalogo';
import { textoDeResistenciaDato } from 'src/app/services/utils/resistencias-energia';
import { textosDeEfectosEnergia } from 'src/app/services/utils/vulnerabilidades-energia';
import {
    CondicionPrerrequisito,
    GrupoPrerrequisitos,
    agruparPrerrequisitos,
    destinoPrerrequisito,
} from 'src/app/services/utils/prerrequisito-frase';

/** Una fila de nombre y bonificador (característica, salvación o habilidad), con sus notas. */
interface BonificadorRacial {
    nombre: string;
    /** «+2», o vacío si no modifica. */
    valor: string;
    notas: string[];
}

interface DoteRacial {
    id: number;
    nombre: string;
    extra: string;
}

interface SortilegaRacial {
    id: number;
    nombre: string;
    detalle: string;
}

@Component({
    selector: 'app-detalles-racial',
    templateUrl: './detalles-racial.component.html',
    standalone: false
})
export class DetallesRacialComponent {
    /**
     * «Modificar» en la cabecera (desde las pestañas, con permiso): en B, que no tiene «Modificar» en el menú, es por
     * donde se edita este catálogo.
     */
    @Input() modificable = false;
    @Output() modificar = new EventEmitter<RacialDetalle>();
    private racialActual!: RacialDetalle;
    /** Los prerrequisitos (raza y característica) con la frase de la API, agrupados por `Opcional`. */
    prerrequisitosAgrupados: GrupoPrerrequisitos[] = [];
    /** Las marcas de prerrequisito que no tienen ya su condición en los grupos («Requiere raza»). */
    flagsPrerrequisito: string[] = [];
    dotes: DoteRacial[] = [];
    habilidadesBase: BonificadorRacial[] = [];
    habilidadesCustom: BonificadorRacial[] = [];
    caracteristicas: BonificadorRacial[] = [];
    salvaciones: BonificadorRacial[] = [];
    sortilegas: SortilegaRacial[] = [];
    ataques: string[] = [];
    /** Los puntos de poder que da a la reserva («+1 punto de poder por nivel de personaje»). */
    puntosPoder: string[] = [];
    /** La resistencia a conjuros y a poderes que da. */
    resistenciaConjuros: Array<{ etiqueta: string; valor: string; }> = [];
    /** La CD de sus sortílegas, si no sigue la regla general («10 + sus niveles de clase + Carisma»). */
    cdSortilegas: string | null = null;
    /** Lo que da o cambia al llegar a N DG o a nivel N (las frases de la API). */
    progresion: string[] = [];
    /** Si es una línea de sangre: su origen, su fuerza, sus plazos, su manual y lo que da en cada nivel. */
    datosLinea: DatoFicha[] = [];
    manual: { Id: number; Nombre: string; Pagina: number; } | null = null;
    rasgosDeLinea: LineaDeSangreCatalogo['Rasgos'] = [];
    /** La armadura natural que se suma a la que tiene («+1»), o vacío. */
    armaduraNatural = '';
    /** Cómo sale la CD del rasgo («10 + ½ de todos sus DG + su modificador de Constitución»), o `null`. */
    cd: string | null = null;
    /** Como qué cuenta quien lo tiene («Elfo (raza)», «Gigante (tipo de criatura)»). */
    cuentaComo: string[] = [];
    /** Las resistencias a la energía que da el rasgo («Fuego 5, se suma»; tanda 8w). */
    resistencias: string[] = [];
    /** Las vulnerabilidades e inmunidades a la energía que da el rasgo («Vulnerable al fuego (+50 % del daño)»; tanda 8z). */
    efectosEnergia: string[] = [];
    /** Lo que suma solo en un caso (el +1 al ataque contra orcos y trasgoides), con las frases de la API. */
    /** Lo que el rasgo suma siempre (la esquiva +4 del svirfneblin, krau al nivel de lanzador): frases de la API. */
    bonificadoresDeSiempre: string[] = [];
    bonificadoresCondicionales: string[] = [];
    /** Magic of Incarnum: la esencia que da y si es receptáculo. */
    datosEsencia: DatoFicha[] = [];
    /** Magic of Incarnum: si moldea crisoles como una clase (el dragón de incarnum), cómo, y su tabla por edad. */
    datosMoldeado: DatoFicha[] = [];
    filasMoldeado: FilaMoldeadoRacial[] = [];

    @Input()
    set racial(value: RacialDetalle) {
        this.racialActual = value;
        this.prerrequisitosAgrupados = agruparPrerrequisitos(value?.Prerrequisitos);
        this.flagsPrerrequisito = this.construirFlags();
        this.dotes = (value?.Dotes ?? [])
            .filter((dote) => tieneTextoVisible(dote?.Dote))
            .map((dote) => ({
                id: Number(dote.Id_dote),
                nombre: `${dote.Dote}`.trim(),
                extra: [textoVisible(dote.Extra), dote.Otra_si_la_tiene ? 'otra si ya la tiene' : ''].filter(Boolean).join('; '),
            }));
        this.habilidadesBase = this.construirHabilidades(value?.Habilidades?.Base);
        this.habilidadesCustom = this.construirHabilidades(value?.Habilidades?.Custom);
        this.caracteristicas = this.construirBonificadores(value?.Caracteristicas, 'Caracteristica');
        this.salvaciones = this.construirBonificadores(value?.Salvaciones, 'Salvacion');
        this.sortilegas = (value?.Sortilegas ?? []).map((sortilega) => ({
            id: Number(sortilega?.Conjuro?.Id),
            nombre: tieneTextoVisible(sortilega?.Conjuro?.Nombre) ? `${sortilega.Conjuro.Nombre}`.trim() : 'Conjuro sin nombre',
            detalle: detalleDeSortilega(sortilega),
        }));
        this.ataques = (value?.Ataques ?? [])
            .map((ataque) => `${ataque?.Descripcion ?? ''}`.trim())
            .filter((descripcion) => tieneTextoVisible(descripcion));
        this.datosEsencia = datosVisibles(datosEsenciaRasgo(value?.Esencia));
        this.datosMoldeado = datosVisibles(datosMoldeadoRacial(value?.Moldeado));
        this.filasMoldeado = filasMoldeadoRacial(value?.Moldeado);
        const linea = value?.Linea_de_sangre ?? null;
        this.rasgosDeLinea = rasgosPorNivelDeLinea(value);
        // Lo que da por nivel de la línea va en su tabla; aquí, el resto.
        this.progresion = frasesProgresionRacial(linea
            ? { ...value, Progresion: (value.Progresion ?? []).filter((fila) => fila.Medida !== 'linea') } : value) ?? [];
        this.datosLinea = linea ? datosVisibles([
            { etiqueta: 'Origen', valor: linea.Origen },
            { etiqueta: 'Fuerza', valor: mayusculaInicial(linea.Fuerza) },
            { etiqueta: 'Niveles', valor: textoPlazos(linea.Plazos) },
        ]) : [];
        this.manual = linea?.Manual ? { ...linea.Manual, Pagina: linea.Pagina } : null;
        this.armaduraNatural = toInt(value?.Armadura_natural) > 0 ? textoConSigno(toInt(value.Armadura_natural)) : '';
        this.cd = textoCdRacial(value);
        this.resistenciaConjuros = datosDeRc(value?.Rc_formulas ?? [], value?.Resistencia_conjuros).filter((dato) => tieneTextoVisible(dato.valor));
        this.puntosPoder = frasesPuntosPoderDeRasgo(value);
        this.cuentaComo = (value?.Cuenta_como ?? [])
            .filter((c) => tieneTextoVisible(c?.Nombre))
            .map((c) => `${c.Nombre} (${(c.Catalogo === 'raza' ? RAZA : TIPO_CRIATURA).singular})`);
        this.resistencias = (value?.Resistencias_energia ?? []).map(textoDeResistenciaDato);
        this.efectosEnergia = textosDeEfectosEnergia(value);
        this.cdSortilegas = value?.Cd_sortilegas || value?.Caracteristica_sortilegas
            ? `${value.Cd_sortilegas ?? '10 + el nivel del conjuro'} + ${value.Caracteristica_sortilegas?.Nombre ?? 'Carisma'}` : null;
        // Aparte lo que cuenta siempre (la esquiva +4 del svirfneblin, krau) de lo que solo cuenta en un caso.
        const bonificadores = frasesBonificadoresDeRasgo(value);
        this.bonificadoresDeSiempre = bonificadores.deSiempre;
        this.bonificadoresCondicionales = bonificadores.condicionales;
    }

    get racial(): RacialDetalle {
        return this.racialActual;
    }

    @Output() razaDetallesId: EventEmitter<number> = new EventEmitter<number>();
    @Output() doteDetallesId: EventEmitter<number> = new EventEmitter<number>();
    @Output() conjuroDetallesId: EventEmitter<number> = new EventEmitter<number>();
    @Output() racialDetallesId: EventEmitter<number> = new EventEmitter<number>();
    @Output() claseDetallesId: EventEmitter<number> = new EventEmitter<number>();

    constructor(private manualDetalleNavSvc: ManualDetalleNavigationService) { }

    abrirDetalleManual(): void {
        this.manualDetalleNavSvc.abrirDetalleManual({ id: this.manual?.Id, nombre: this.manual?.Nombre });
    }

    get tienePrerrequisitos(): boolean {
        return this.prerrequisitosAgrupados.length > 0 || this.flagsPrerrequisito.length > 0;
    }

    emitirDote(idDote: number): void {
        const id = Number(idDote);
        if (Number.isFinite(id) && id > 0)
            this.doteDetallesId.emit(id);
    }

    /** La raza pedida lleva a su detalle (función: la usa `<app-ficha-prerrequisitos>`). */
    readonly esPrerrequisitoNavegable = (condicion: CondicionPrerrequisito): boolean =>
        destinoPrerrequisito(condicion)?.entidad === 'raza';

    abrirDetallePrerrequisito(condicion: CondicionPrerrequisito): void {
        const destino = destinoPrerrequisito(condicion);
        if (destino?.entidad === 'raza')
            this.razaDetallesId.emit(destino.id);
    }

    esIdNavegable(id: number | null | undefined): boolean {
        const numero = Number(id);
        return Number.isFinite(numero) && numero > 0;
    }

    emitirConjuro(idConjuro: number | null | undefined): void {
        if (this.esIdNavegable(idConjuro))
            this.conjuroDetallesId.emit(Number(idConjuro));
    }

    /**
     * Las marcas de `Prerrequisitos_flags` cuya condición no viene en los grupos: si la API da la raza o la
     * característica pedida, ya se ve su frase y la marca sobra.
     */
    private construirFlags(): string[] {
        const flags = this.racial?.Prerrequisitos_flags;
        const claves = new Set(this.prerrequisitosAgrupados.flatMap((grupo) => grupo.condiciones.map((c) => c.clave)));
        return [
            flags?.raza && !claves.has('raza') ? 'Requiere raza' : '',
            flags?.caracteristica_minima && !claves.has('caracteristica') ? 'Requiere característica mínima' : '',
        ].filter(Boolean);
    }

    /** «Avistar (Extra) +2», con la condición y si se considera de clase como notas. */
    private construirHabilidades(items: Record<string, any>[] | null | undefined): BonificadorRacial[] {
        return (items ?? [])
            .filter((item) => tieneTextoVisible(item?.['Habilidad']))
            .map((item) => {
                const extra = resolverExtraHabilidadVisible({
                    extra: item['Extra'],
                    idExtra: item['Id_extra'],
                    extraComodin: item['Extra_comodin'],
                    soportaExtra: item['Soporta_extra'],
                    allowIdZeroAsChoose: Object.prototype.hasOwnProperty.call(item, 'Id_extra'),
                });
                const nombre = `${item['Habilidad']}`.trim();
                return {
                    nombre: tieneTextoVisible(extra) ? `${nombre} (${extra})` : nombre,
                    valor: this.textoBonificador(item['Rangos']),
                    notas: [
                        textoVisible(item['Condicion']),
                        toBoolean(item['Se_considera_clasea']) ? 'Se considera de clase' : '',
                        toBoolean(item['Se_suma']) ? 'Se suma al de la raza' : '',
                        this.textoRangosPorDg(item['Rangos_por_dg']),
                        this.textoPorNivelDeClase(item['Cada_niveles_de_clase']),
                    ].filter(Boolean),
                };
            });
    }

    /** Las características o salvaciones: su nombre, la cantidad con signo y la condición, si la hay. */
    private construirBonificadores(items: Record<string, any>[] | null | undefined, campoNombre: string): BonificadorRacial[] {
        return (items ?? [])
            .filter((item) => tieneTextoVisible(item?.[campoNombre]))
            .map((item) => ({
                nombre: `${item[campoNombre]}`.trim(),
                valor: this.textoBonificador(item['Cantidad']),
                notas: tieneTextoVisible(item['Condicion']) ? [`${item['Condicion']}`.trim()] : [],
            }));
    }

    /** «1 rango por DG»: los rangos gratuitos por DG de la habilidad del rasgo (el dragón zafiro, Trepar). */
    private textoRangosPorDg(valor: unknown): string {
        const numero = toPositiveInt(valor);
        return numero ? `${numero} ${numero === 1 ? 'rango' : 'rangos'} por DG` : '';
    }

    /** «Por nivel de la clase» o «Por cada 2 niveles de la clase»: el bonificador crece con la clase que da el rasgo. */
    private textoPorNivelDeClase(valor: unknown): string {
        const cada = toPositiveInt(valor);
        return !cada ? '' : cada === 1 ? 'Por nivel de la clase' : `Por cada ${cada} niveles de la clase`;
    }

    private textoBonificador(valor: unknown): string {
        const numero = Number(valor);
        return valor !== null && valor !== undefined && Number.isFinite(numero) && numero !== 0 ? textoConSigno(numero) : '';
    }
}
