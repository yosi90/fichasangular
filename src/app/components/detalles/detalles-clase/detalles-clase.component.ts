import { VistaJuegoSustitucion, ordinalDelanteDeNivel, vistaDeLosJuegos } from 'src/app/services/utils/niveles-sustitucion';
import { Component, EventEmitter, Input, Optional, Output } from '@angular/core';
import { UserService } from 'src/app/services/user.service';
import { puedeModificarDesdeDetalle } from 'src/app/services/utils/permisos-catalogo';
import { ICONOS_ROL, TipoRol, tipoRolDeClase } from 'src/app/services/utils/iconos-rol';
import { DatoFicha, EtiquetaFicha, FilaMoldeado, datoAlineamiento, datosMoldeadoClase, datosVisibles, filasMoldeado, textoBonoCapacidad, unirLista, unirTipo } from 'src/app/components/detalles/ficha';
import { NombreTraducible } from 'src/app/interfaces/incarnum';
import { textoConSigno } from 'src/app/services/utils/equipo-texto';
import { Clase, ClaseConjuroRef, ClaseDoteNivel, ClaseNivelDetalle } from 'src/app/interfaces/clase';
import { ManualDetalleNavigationService } from 'src/app/services/manual-detalle-navigation.service';
import { abrirReferencia, NavegacionRolService } from 'src/app/services/navegacion-rol.service';
import { aptitudQuePideElAumento, dgsDeClase, esClaseDeLinea, esClasePorPasos, esPorPasosSinDg, tieneTablaPorNivel } from 'src/app/services/utils/clase-niveles';
import { nombreConEspecialidad, resolverExtraHabilidadVisible, sinNumeroDeHueco } from 'src/app/services/utils/habilidad-extra-visible';
import { extrasDisponiblesDeDote } from 'src/app/services/utils/dote-mapper';
import { normalizarTexto, toInt } from 'src/app/services/utils/normalizacion';
import { CompetenciaDeFicha, CompetenciasDeFicha, competenciasDeFicha, hayCompetenciasDeFicha } from 'src/app/services/utils/competencias';
import { esClaseSoloEpica, esNivelDeDoteEpica, nivelMaximoDeClase, primerNivelEpicoDeClase, textoCadenciaDoteEpica, tieneListaDeDoteEpica, tieneProgresionEpica } from 'src/app/services/utils/progresion-epica';
import { NIVEL_EPICO, NIVEL_MAXIMO_SIN_EPICOS } from 'src/app/services/utils/niveles-epicos';
import { textoRequisitoNivelConjuro } from 'src/app/services/utils/aptitudes-clase';
import { idiomasVisibles, tieneTextoVisible } from 'src/app/services/utils/texto-visible';
import { aptitudConDescripcion, aptitudesSinDescripcion, textoDeElecciones } from 'src/app/services/utils/aptitudes-clase';
import { textosDeLoQueEs } from 'src/app/services/utils/identidad-ganada';
import { textoDeResistenciaDato } from 'src/app/services/utils/resistencias-energia';
import { esCampoId, extraerValorSimple, formatearClave, formatearValor, mayusculaInicial } from 'src/app/services/utils/formato-registros';
import {
    CondicionPrerrequisito,
    GrupoPrerrequisitos,
    agruparPrerrequisitos,
    destinoPrerrequisito,
} from 'src/app/services/utils/prerrequisito-frase';

type ElementoVisual = {
    nombre: string;
    extras: string[];
    detalle: string;
    idEntidad?: number | null;
};

type ResumenDote = {
    texto: string;
    grupoOpcional: number;
    extras: string[];
    tooltip: string;
    idEntidad: number | null;
};

type TipoResumenEspecial = 'especial' | 'dote';

type ResumenEspecial = {
    texto: string;
    grupoOpcional: number;
    extras: string[];
    tooltip: string;
    tipo: TipoResumenEspecial;
    idEntidad: number | null;
    nombreEntidad: string;
    clicable: boolean;
    /** Si su detalle dice algo: una aptitud sin descripción no se pulsa (tanda 8z; `aptitudConDescripcion`). */
    conDescripcion: boolean;
    /** Las resistencias a la energía que da la aptitud en ese nivel («Electricidad 10»; tanda 8w); `[]` en las dotes. */
    resistencias: string[];
    /** Lo que es con la aptitud: el tipo de criatura que gana y los rasgos raciales que da con otro nombre. */
    identidad: string[];
};

type ResumenEspecialRenderItem = {
    tipoRender: 'simple';
    item: ResumenEspecial;
} | {
    tipoRender: 'grupo_opcional';
    grupo: number;
    opciones: ResumenEspecial[];
};

/** Una fila de la tabla de progresión, ya con lo que enseña cada celda. */
/**
 * Una fila de la tabla de sus niveles épicos (reglas épicas, tandas 3 y 5a): si da la dote adicional épica, sus aptitudes y
 * sus aumentos de clase lanzadora (las clases de prestigio que siguen subiendo la magia de otra clase).
 */
type FilaEpica = {
    nivel: number;
    dote: boolean;
    especiales: ResumenEspecialRenderItem[];
    aumentos: string;
};

type FilaProgresion = {
    nivel: number;
    ataqueBase: string;
    fortaleza: string;
    reflejos: string;
    voluntad: string;
    especiales: ResumenEspecialRenderItem[];
    nivelMaxPoder: string;
    reservaPsionica: string;
    reservaEsencia: string;
    aumentos: string;
    aumentoMoldeador: string;
    conjurosAdicionales: string;
    /** En el orden de `columnasDiarios` y `columnasConocidos`. */
    diarios: string[];
    conocidos: string[];
    conocidosTotal: string;
    /** La tabla propia de una clase de monstruo: los DG que lleva a ese nivel («3d12»), si da dote y su armadura natural total. */
    dgs: string;
    dote: boolean;
    armaduraNatural: string;
    /** En una clase por pasos, el nivel de personaje en que se toma. */
    nivelPersonaje: string;
    /** En una clase de línea de sangre, el nivel antes del que hay que tener el suyo. */
    plazo: number;
};

/** Los conjuros del listado de la clase de un mismo nivel. */
type NivelListadoConjuros = {
    nivel: number;
    etiqueta: string;
    /** Con `espontaneoCon`, el extra (o la aptitud) con el que es espontáneo uno que no lo es en su fila (tanda 11). */
    conjuros: Array<ClaseConjuroRef & { espontaneoCon?: string; }>;
};

/** Los conjuros de un nivel que da una aptitud de la clase (y su extra), para «Conjuros que da una aptitud». */
type ListadoConjurosAptitud = NivelListadoConjuros & {
    especial: { Id: number; Nombre: string; };
    extra: string;
};

@Component({
    selector: 'app-detalles-clase',
    templateUrl: './detalles-clase.component.html',
    standalone: false
})
export class DetallesClaseComponent {
    constructor(
        private manualDetalleNavSvc: ManualDetalleNavigationService,
        private userSvc: UserService,
        // Abre la raza mutada que lleva la clase en su pestaña (las pestañas lo escuchan).
        @Optional() private navegacion?: NavegacionRolService,
    ) { }

    claseData!: Clase;
    /** El nombre con la primera letra en mayúscula (algunos llegan en minúscula de los datos). */
    nombreClase = '';
    /** «Clase básica» o «Clase de prestigio». */
    tipoCabecera = '';
    /** El icono de la cabecera: el de su catálogo y variante (`ICONOS_ROL`). */
    iconoCabecera: TipoRol = 'clase';
    etiquetas: EtiquetaFicha[] = [];
    /** Los datos clave: dado de golpe, puntos de habilidad, alineamiento, niveles, progresiones y roles. */
    datos: DatoFicha[] = [];
    flagsConjuros: string[] = [];
    datosConjuros: DatoFicha[] = [];
    listadoConjuros: NivelListadoConjuros[] = [];
    listadoConjurosAptitud: ListadoConjurosAptitud[] = [];
    /** Las aptitudes de su tabla que no tienen descripción (`aptitudesSinDescripcion`): no se pulsan. */
    private aptitudesSinDescripcion = new Set<number>();
    idiomas: { Nombre: string; Descripcion: string; }[] = [];
    hayCompetencias = false;
    hayHabilidades = false;
    /** El lateral «Competencias» (D1 del lienzo de 2026-12): los grupos y después las piezas, con sus extras y su detalle. */
    competenciasFicha: CompetenciasDeFicha = { armas: [], armaduras: [] };
    filasNivel: ClaseNivelDetalle[] = [];
    filasTabla: FilaProgresion[] = [];
    /**
     * Sus niveles épicos, por encima de `Nivel_max_claseo` (reglas épicas, tanda 3): sin ataque base ni salvaciones, con la
     * magia de su último nivel; la tabla enseña la dote adicional épica y las aptitudes.
     */
    filasEpicas: FilaEpica[] = [];
    mostrarDoteEpica = false;
    mostrarEspecialesEpicos = false;
    mostrarAumentosEpicos = false;
    /** La progresión épica: sus niveles y su dote adicional épica, con su lista (vacía, ninguna dote de su lista en Rol). */
    datosEpicos: DatoFicha[] = [];
    listaDoteEpica: { dotes: { Id: number; Nombre: string; }[]; tipos: string[]; } | null = null;
    /**
     * Lo que da según los niveles de otra clase ex (`Segun_ex_clase`: el paladín caído del guardia negro; tanda 8e), por clase
     * ex: cada fila, «Con 5 niveles: Ataque furtivo 1d6», lo que recupera de lo que perdió (`Recupera_ex_clase`: «Con 1 nivel,
     * recupera: Castigo kiai»; tanda 8f) y el intercambio de niveles (`Intercambio_ex_clase`).
     */
    gruposSegunExClase: { titulo: string; filas: { texto: string; idEspecial: number; nombre: string; }[]; intercambio: string | null; }[] = [];
    /** Dos filas de cabecera si la tabla lleva conjuros diarios o conocidos por nivel de conjuro. */
    filasCabecera = 1;
    columnasDiarios: number[] = [];
    columnasConocidos: number[] = [];
    mostrarConocidosTotal: boolean = false;
    mostrarAtaqueBase: boolean = false;
    mostrarFortaleza: boolean = false;
    mostrarReflejos: boolean = false;
    mostrarVoluntad: boolean = false;
    mostrarEspeciales: boolean = false;
    mostrarNivelMaxPoderAccesible: boolean = false;
    mostrarReservaPsionica: boolean = false;
    /** La reserva de esencia propia por nivel (Magic of Incarnum: el campeón incandescente). */
    mostrarReservaEsencia: boolean = false;
    mostrarAumentosClaseLanzadora: boolean = false;
    /** El aumento de clase moldeadora por nivel (Magic of Incarnum: el jerarca de zafiro). */
    mostrarAumentosClaseMoldeadora: boolean = false;
    /** Los conjuros diarios que da a otra clase suya, por nivel (el discípulo del dragón). */
    mostrarConjurosAdicionales: boolean = false;
    /**
     * Si la clase tiene su propia tabla de DG, dotes y armadura natural (las clases de monstruo de *Libris Mortis*;
     * `Desglose_niveles[].Dg`, `.Dote` y `.Armadura_natural`): la tabla lleva sus tres columnas.
     */
    mostrarTablaPropia: boolean = false;
    /** Una progresión racial por pasos: cada nivel se toma en un nivel de personaje. */
    porPasos: boolean = false;
    /** Si es la clase de una línea de sangre: su tabla lleva los plazos. */
    deLinea = false;
    renderEspecialesPorNivel: Record<number, ResumenEspecialRenderItem[]> = {};
    habilidadesVisibles: Record<'Base' | 'Custom', ElementoVisual[]> = {
        Base: [],
        Custom: [],
    };
    /** Las que son de clase solo con un alineamiento básico («Diplomacia», «Legal bueno»; el nacido del alma). */
    habilidadesPorAlineamiento: { habilidad: string; alineamiento: string; }[] = [];
    habilidadesPorDisciplina: { disciplina: string; habilidades: string; }[] = [];
    /** Magic of Incarnum: lo que dice su `Moldeado` (nada si la clase no moldea fusiones). */
    datosMoldeado: DatoFicha[] = [];
    filasMoldeado: FilaMoldeado[] = [];
    chakrasMoldeado: { id: number; texto: string; }[] = [];
    /** Los chakras que abre para los crisoles de todas las clases moldeadoras del personaje (`Chakras_abiertos`). */
    chakrasParaTodas: { id: number; texto: string; }[] = [];
    /**
     * La capacidad de esencia de más que da a los crisoles de todas sus clases o a una dote (`Capacidad_extra`): `antes`,
     * el enlace al chakra o a la dote (el descriptor no tiene detalle: va en `antes`) y `despues`, el bono y su nivel.
     */
    capacidadParaTodas: { antes: string; enlace: { tipo: 'chakra' | 'dote'; id: number; nombre: string; } | null; despues: string; }[] = [];
    capacidadMoldeado: string[] = [];
    fusionesClase: NombreTraducible[] = [];
    tituloFusionesClase = '';

    /** Los prerrequisitos con la frase de la API, agrupados por `Opcional`. */
    prerrequisitosAgrupados: GrupoPrerrequisitos[] = [];
    /** Sus juegos de niveles de sustitución (R8): requisitos, lo que cambia y lo que gana y pierde cada nivel. */
    juegosSustitucion: VistaJuegoSustitucion[] = [];

    @Input()
    set clase(value: Clase) {
        this.claseData = value;
        this.aptitudesSinDescripcion = aptitudesSinDescripcion([value]);
        this.nombreClase = mayusculaInicial(value?.Nombre);
        this.iconoCabecera = tipoRolDeClase(value);
        this.tipoCabecera = unirTipo([ICONOS_ROL[this.iconoCabecera].etiqueta]);
        const etiquetas: (EtiquetaFicha | null)[] = [
            value?.Aumenta_clase_lanzadora ? { texto: 'Aumenta clase lanzadora' } : null,
            value?.Es_predilecta ? { texto: 'Puede ser predilecta' } : null,
            value?.Mutacion ? { texto: esClasePorPasos(value) ? 'Progresión racial' : 'Clase de monstruo' } : null,
            esClaseDeLinea(value) ? { texto: 'Línea de sangre', ayuda: 'Solo para quien tiene una línea de sangre de esta fuerza.' } : null,
        ];
        this.etiquetas = etiquetas.filter((etiqueta): etiqueta is EtiquetaFicha => etiqueta !== null);
        this.datos = this.construirDatos();
        this.flagsConjuros = this.construirFlagsConjuros();
        this.datosConjuros = datosVisibles([
            ...(value?.Mod_cd_conjuros ? [{ etiqueta: 'Característica para lanzarlos', valor: value.Mod_salv_conjuros }] : []),
            { etiqueta: 'Salvación de conjuros', valor: value?.Mod_cd_conjuros || value?.Mod_salv_conjuros },
            { etiqueta: 'Lista de conjuros de', valor: value?.Conjuros?.Clase_origen?.Nombre },
            {
                etiqueta: 'Siempre especialista en',
                valor: value?.Conjuros?.Escuela_especialista?.Nombre,
                detalle: this.tieneTextoVisible(value?.Conjuros?.Escuela_especialista?.Nombre_esp)
                    ? `· ${value.Conjuros.Escuela_especialista!.Nombre_esp}` : null,
            },
            ...this.construirDatosNivelesConRequisito(),
        ]);
        this.listadoConjuros = this.construirListadoConjuros();
        this.listadoConjurosAptitud = this.construirListadoConjurosAptitud();
        this.idiomas = idiomasVisibles(value?.Idiomas);
        this.prerrequisitosAgrupados = agruparPrerrequisitos(value?.Prerrequisitos);
        this.recalcularBloquesVisuales();
        this.recalcularTablaProgresion();
        this.recalcularProgresionEpica();
        this.recalcularSegunExClase();
        this.recalcularMoldeado();
        this.juegosSustitucion = vistaDeLosJuegos(value);
    }

    @Output() conjuroDetalles: EventEmitter<number> = new EventEmitter<number>();
    @Output() especialDetalles: EventEmitter<number> = new EventEmitter<number>();
    @Output() especialDetallesPorNombre: EventEmitter<string> = new EventEmitter<string>();
    @Output() doteDetalles: EventEmitter<number> = new EventEmitter<number>();
    @Output() doteDetallesPorNombre: EventEmitter<string> = new EventEmitter<string>();
    @Output() armaDetallesId: EventEmitter<number> = new EventEmitter<number>();
    @Output() armaduraDetallesId: EventEmitter<number> = new EventEmitter<number>();
    @Output() fusionDetalles: EventEmitter<number> = new EventEmitter<number>();
    @Output() chakraDetalles: EventEmitter<number> = new EventEmitter<number>();
    /** El lápiz «Modificar»: abre la pestaña de modificar la clase. Sin quien lo escuche (la creación), no sale. */
    @Output() modificar: EventEmitter<Clase> = new EventEmitter<Clase>();

    /** Solo con permiso: el de crear clases, que es el que pide `PUT /clases/<id>` (`permisos-catalogo.ts`). */
    get puedeModificar(): boolean {
        return puedeModificarDesdeDetalle(this.modificar, this.userSvc, 'clases');
    }

    /** La clase de cuya lista de crisoles moldea (el guerrero de las púas, la del nacido del alma), en su pestaña. */
    abrirDetalleListaMoldeado(): void {
        abrirReferencia(this.navegacion, 'clase', this.claseData?.Moldeado?.Lista);
    }

    /** La raza mutada que lleva la clase, en su pestaña. */
    abrirDetalleMutacion(): void {
        abrirReferencia(this.navegacion, 'raza', this.claseData?.Mutacion);
    }

    abrirDetalleManual() {
        this.manualDetalleNavSvc.abrirDetalleManual({
            id: this.claseData?.Manual?.Id,
            nombre: this.claseData?.Manual?.Nombre,
        });
    }

    abrirDetallesConjuro(idConjuro: number) {
        if (Number.isFinite(Number(idConjuro)) && Number(idConjuro) > 0)
            this.conjuroDetalles.emit(Number(idConjuro));
    }

    abrirDetalleEspecialFila(especial: ResumenEspecial) {
        const idEntidad = Number(especial?.idEntidad ?? 0);
        const tieneId = Number.isFinite(idEntidad) && idEntidad > 0;
        const nombreEntidad = `${especial?.nombreEntidad ?? ''}`.trim();
        const nombreFallback = this.tieneTextoVisible(nombreEntidad)
            ? nombreEntidad
            : `${especial?.texto ?? ''}`.trim();

        if (especial.tipo === 'especial') {
            if (tieneId) {
                this.especialDetalles.emit(idEntidad);
                return;
            }
            if (this.tieneTextoVisible(nombreFallback))
                this.especialDetallesPorNombre.emit(nombreFallback);
            return;
        }

        if (tieneId) {
            this.doteDetalles.emit(idEntidad);
            return;
        }

        if (this.tieneTextoVisible(nombreFallback))
            this.doteDetallesPorNombre.emit(nombreFallback);
    }

    readonly tieneTextoVisible = tieneTextoVisible;

    getHabilidadesVisibles(grupo: 'Base' | 'Custom'): ElementoVisual[] {
        return this.habilidadesVisibles[grupo] ?? [];
    }

    /** Las competencias con un arma o una armadura llevan a su detalle (función: la usa `<app-ficha-prerrequisitos>`). */
    readonly esPrerrequisitoNavegable = (condicion: CondicionPrerrequisito): boolean => {
        const destino = destinoPrerrequisito(condicion);
        return destino?.entidad === 'arma' || destino?.entidad === 'armadura';
    };

    abrirDetallePrerrequisito(condicion: CondicionPrerrequisito): void {
        const destino = destinoPrerrequisito(condicion);
        if (destino?.entidad === 'arma')
            this.armaDetallesId.emit(destino.id);
        else if (destino?.entidad === 'armadura')
            this.armaduraDetallesId.emit(destino.id);
    }

    private getResumenDotes(nivel: ClaseNivelDetalle): ResumenDote[] {
        if (!nivel?.Dotes)
            return [];

        const agrupadas = new Map<string, { nombre: string, grupoOpcional: number, extras: Set<string>, tooltipExtras: Set<string>, idEntidad: number | null }>();

        nivel.Dotes.forEach((doteNivel) => {
            const nombre = this.tieneTextoVisible(doteNivel?.Dote?.Nombre)
                ? doteNivel.Dote.Nombre
                : 'Dote';
            const grupoOpcional = this.getGrupoOpcional(doteNivel?.Opcional);
            const idEntidad = this.getIdDoteNivel(doteNivel);
            const clave = `${idEntidad ?? nombre}|${grupoOpcional}`;
            const extra = this.getExtraVisibleDoteNivel(doteNivel);
            const tooltipExtra = this.getTooltipExtrasDoteNivel(doteNivel);

            if (!agrupadas.has(clave)) {
                agrupadas.set(clave, {
                    nombre,
                    grupoOpcional,
                    extras: new Set<string>(),
                    tooltipExtras: new Set<string>(),
                    idEntidad,
                });
            }

            if (this.tieneTextoVisible(extra)) {
                agrupadas.get(clave)?.extras.add(extra);
                if (extra === 'extra a elegir' && this.tieneTextoVisible(tooltipExtra))
                    agrupadas.get(clave)?.tooltipExtras.add(tooltipExtra);
            }
        });

        const base = Array.from(agrupadas.values()).map((item) => {
            const extras = Array.from(item.extras.values());
            return {
                texto: item.nombre,
                grupoOpcional: item.grupoOpcional,
                extras,
                tooltip: Array.from(item.tooltipExtras.values()).join(' | '),
                idEntidad: item.idEntidad,
            };
        });

        return base;
    }

    getResumenEspeciales(nivel: ClaseNivelDetalle): ResumenEspecial[] {
        const especiales = (nivel?.Especiales ?? []).map(especialNivel => {
            const nombre = this.getNombreEspecialNivel(especialNivel);
            // Con varias elecciones, cuántas («elige dos»: el brujo arcano; E3 de la revisión del máster de la 8x).
            const extra = textoDeElecciones(especialNivel?.Elecciones) || this.getExtraVisibleEspecialNivel(especialNivel);
            const idEntidad = this.getIdEspecialNivel(especialNivel);
            return {
                texto: nombre,
                grupoOpcional: this.getGrupoOpcional(especialNivel?.Opcional),
                extras: this.tieneTextoVisible(extra) ? [extra] : [],
                tooltip: '',
                tipo: 'especial' as const,
                idEntidad,
                nombreEntidad: nombre,
                clicable: idEntidad !== null || this.tieneTextoVisible(nombre),
                conDescripcion: aptitudConDescripcion(especialNivel?.Especial),
                resistencias: (especialNivel?.Resistencias_energia ?? []).map(textoDeResistenciaDato),
                identidad: textosDeLoQueEs(especialNivel, nombre, this.claseData?.Nombre, toInt(nivel?.Nivel)),
            };
        });

        const dotes = this.getResumenDotes(nivel).map(dote => ({
            texto: dote.texto,
            grupoOpcional: dote.grupoOpcional,
            extras: dote.extras,
            tooltip: dote.tooltip,
            tipo: 'dote' as const,
            idEntidad: dote.idEntidad,
            nombreEntidad: dote.texto,
            clicable: dote.idEntidad !== null || this.tieneTextoVisible(dote.texto),
            conDescripcion: true,
            resistencias: [],
            identidad: [],
        }));

        return [...especiales, ...dotes];
    }

    getRenderEspeciales(nivel: ClaseNivelDetalle): ResumenEspecialRenderItem[] {
        const base = this.getResumenEspeciales(nivel);
        if (base.length < 1)
            return [];

        const opcionesPorGrupo = new Map<number, ResumenEspecial[]>();
        base.forEach((item) => {
            const grupo = Number(item?.grupoOpcional ?? 0);
            if (!Number.isFinite(grupo) || grupo <= 0)
                return;
            const opciones = opcionesPorGrupo.get(grupo) ?? [];
            opciones.push(item);
            opcionesPorGrupo.set(grupo, opciones);
        });

        const render: ResumenEspecialRenderItem[] = [];
        const gruposEmitidos = new Set<number>();
        base.forEach((item) => {
            const grupo = Number(item?.grupoOpcional ?? 0);
            if (!Number.isFinite(grupo) || grupo <= 0) {
                render.push({
                    tipoRender: 'simple',
                    item,
                });
                return;
            }

            if (gruposEmitidos.has(grupo))
                return;
            gruposEmitidos.add(grupo);

            const opciones = opcionesPorGrupo.get(grupo) ?? [];
            if (opciones.length > 1) {
                render.push({
                    tipoRender: 'grupo_opcional',
                    grupo,
                    opciones,
                });
                return;
            }

            render.push({
                tipoRender: 'simple',
                item: opciones[0] ?? item,
            });
        });

        return render;
    }

    getRenderEspecialesFila(nivel: ClaseNivelDetalle): ResumenEspecialRenderItem[] {
        const key = Number(nivel?.Nivel ?? 0);
        return this.renderEspecialesPorNivel[key] ?? [];
    }

    trackByFila = (_index: number, fila: FilaProgresion): number => fila.nivel;

    /** El nombre del especial o la dote con sus extras: «Dote adicional (Guerrero)». */
    textoEspecial(especial: ResumenEspecial): string {
        return especial.extras.length > 0 ? `${especial.texto} (${especial.extras.join(', ')})` : especial.texto;
    }

    getAumentosLanzadora(nivel: ClaseNivelDetalle): string[] {
        // El que pide una aptitud del nivel (tanda 10: los siervos), con ella: «Aumenta una clase lanzadora (con Conjuros…)».
        const conLaAptitud = (a: { Nombre: string; Id_especial_requerido?: number; }) => {
            const nombre = aptitudQuePideElAumento(nivel, a);
            return nombre ? `${a.Nombre} (si elige ${nombre})` : a.Nombre;
        };
        return (nivel?.Aumentos_clase_lanzadora ?? [])
            .filter(a => this.tieneTextoVisible(a.Nombre))
            .map(a => mayusculaInicial(conLaAptitud(a)));
    }

    getValorDiarios(nivel: ClaseNivelDetalle, nivelConjuro: number): string {
        const valor = nivel.Conjuros_diarios?.[`Nivel_${nivelConjuro}`];
        if (valor === undefined || valor === null || Number(valor) < 0)
            return '';
        return `${valor}`;
    }

    getValorConocidos(nivel: ClaseNivelDetalle, nivelConjuro: number): string {
        const valor = nivel.Conjuros_conocidos_nivel_a_nivel?.[`Nivel_${nivelConjuro}`];
        if (valor === undefined || valor === null || Number(valor) <= 0)
            return '';
        return `${valor}`;
    }

    getValorConocidosTotal(nivel: ClaseNivelDetalle): string {
        if (!nivel?.Conjuros_conocidos_total || nivel.Conjuros_conocidos_total <= 0)
            return '';
        return `${nivel.Conjuros_conocidos_total}`;
    }

    getEtiquetaNivelConjuro(nivel: number): string {
        if (Number(nivel) === 0)
            return 'Truco';
        return `${nivel}`;
    }

    private recalcularTablaProgresion() {
        if (!this.claseData) {
            this.filasNivel = [];
            this.filasTabla = [];
            this.filasCabecera = 1;
            this.columnasDiarios = [];
            this.columnasConocidos = [];
            this.renderEspecialesPorNivel = {};
            this.mostrarConocidosTotal = false;
            this.mostrarAtaqueBase = false;
            this.mostrarFortaleza = false;
            this.mostrarReflejos = false;
            this.mostrarVoluntad = false;
            this.mostrarEspeciales = false;
            this.mostrarNivelMaxPoderAccesible = false;
            this.mostrarReservaPsionica = false;
            this.mostrarReservaEsencia = false;
            this.mostrarAumentosClaseLanzadora = false;
            this.mostrarAumentosClaseMoldeadora = false;
            this.mostrarConjurosAdicionales = false;
            this.mostrarTablaPropia = false;
            this.porPasos = false;
            this.deLinea = false;
            return;
        }

        const nivelesRaw = Array.isArray(this.claseData.Desglose_niveles) ? this.claseData.Desglose_niveles : [];
        const nivelMax = this.claseData.Nivel_max_claseo > 0
            ? this.claseData.Nivel_max_claseo
            : Math.max(1, ...nivelesRaw.map(n => Number(n?.Nivel ?? 0)));

        const nivelMap = new Map<number, ClaseNivelDetalle>();
        nivelesRaw.forEach(n => {
            const nivel = Number(n?.Nivel ?? 0);
            if (nivel > 0)
                nivelMap.set(nivel, n);
        });

        this.filasNivel = [];
        for (let i = 1; i <= nivelMax; i++) {
            this.filasNivel.push(nivelMap.get(i) ?? this.crearNivelVacio(i));
        }

        this.renderEspecialesPorNivel = this.filasNivel.reduce((acc, nivel) => {
            acc[nivel.Nivel] = this.getRenderEspeciales(nivel);
            return acc;
        }, {} as Record<number, ResumenEspecialRenderItem[]>);

        this.columnasDiarios = this.getColumnasDinamicas('Conjuros_diarios', (v: number) => v >= 0);
        this.columnasConocidos = this.getColumnasDinamicas('Conjuros_conocidos_nivel_a_nivel', (v: number) => v > 0);
        this.mostrarConocidosTotal = this.filasNivel.some(n => (n.Conjuros_conocidos_total ?? 0) > 0);
        this.mostrarAtaqueBase = this.filasNivel.some(n => this.tieneTextoVisible(n.Ataque_base));
        this.mostrarFortaleza = this.filasNivel.some(n => this.tieneTextoVisible(n.Salvaciones?.Fortaleza));
        this.mostrarReflejos = this.filasNivel.some(n => this.tieneTextoVisible(n.Salvaciones?.Reflejos));
        this.mostrarVoluntad = this.filasNivel.some(n => this.tieneTextoVisible(n.Salvaciones?.Voluntad));
        this.mostrarEspeciales = Object.values(this.renderEspecialesPorNivel).some(items => items.length > 0);
        this.mostrarNivelMaxPoderAccesible = this.filasNivel.some(n => (n.Nivel_max_poder_accesible_nivel_lanzadorPsionico ?? -1) >= 0);
        this.mostrarReservaPsionica = this.filasNivel.some(n => (n.Reserva_psionica ?? 0) > 0);
        this.mostrarReservaEsencia = this.filasNivel.some(n => (n.Reserva_esencia ?? 0) > 0);
        this.mostrarAumentosClaseLanzadora = this.filasNivel.some(n => this.getAumentosLanzadora(n).length > 0);
        this.mostrarAumentosClaseMoldeadora = this.filasNivel.some(n => (n.Aumentos_clase_moldeadora ?? []).length > 0);
        this.mostrarConjurosAdicionales = this.filasNivel.some(n => (n.Conjuros_diarios_adicionales ?? 0) > 0);
        // Una progresión por pasos que no da DG, dotes ni armadura natural no lleva esas columnas.
        this.mostrarTablaPropia = tieneTablaPorNivel(this.claseData) && !(esPorPasosSinDg(this.claseData)
            && this.filasNivel.every((n) => n.Dote !== true && !(Number(n.Armadura_natural) > 0)));
        this.porPasos = esClasePorPasos(this.claseData);
        this.deLinea = esClaseDeLinea(this.claseData);
        this.filasCabecera = this.columnasDiarios.length > 0 || this.columnasConocidos.length > 0 ? 2 : 1;
        // Una clase de prestigio épica (tanda 5b): todos sus niveles van en la tabla de los niveles épicos.
        this.filasTabla = esClaseSoloEpica(this.claseData) ? [] : this.filasNivel.map((nivel) => this.construirFilaProgresion(nivel));
    }

    /** Lo que da según los niveles de otra clase ex, lo que recupera de ella y su intercambio de niveles (tandas 8e y 8f), por clase ex. */
    private recalcularSegunExClase(): void {
        const clase = this.claseData;
        const porClase = new Map<number, { nombre: string; filas: Clase['Segun_ex_clase']; }>();
        const recupera = new Map<number, NonNullable<Clase['Recupera_ex_clase']>>();
        (clase?.Recupera_ex_clase ?? []).forEach((fila) => {
            const id = Number(fila?.Clase_ex?.Id) || 0;
            recupera.set(id, [...(recupera.get(id) ?? []), fila]);
            if (!porClase.has(id))
                porClase.set(id, { nombre: `${fila?.Clase_ex?.Nombre ?? ''}`.trim(), filas: [] });
        });
        (clase?.Segun_ex_clase ?? []).forEach((fila) => {
            const id = Number(fila?.Clase_ex?.Id) || 0;
            const grupo = porClase.get(id) ?? { nombre: `${fila?.Clase_ex?.Nombre ?? ''}`.trim(), filas: [] };
            grupo.filas = [...(grupo.filas ?? []), fila];
            porClase.set(id, grupo);
        });
        (clase?.Intercambio_ex_clase ?? []).forEach((item) => {
            const id = Number(item?.Clase_ex?.Id) || 0;
            if (!porClase.has(id))
                porClase.set(id, { nombre: `${item?.Clase_ex?.Nombre ?? ''}`.trim(), filas: [] });
        });
        this.gruposSegunExClase = [...porClase.entries()].map(([id, grupo]) => {
            const ex = grupo.nombre.toLowerCase();
            const intercambio = (clase?.Intercambio_ex_clase ?? []).find((item) => (Number(item?.Clase_ex?.Id) || 0) === id);
            const conNiveles = (nivelEx: number, nivel: number) =>
                `Con ${nivelEx} ${nivelEx === 1 ? 'nivel' : 'niveles'}${nivel > 1 ? ` (desde su ${ordinalDelanteDeNivel(nivel)} nivel)` : ''}`;
            const da = [...(grupo.filas ?? [])].map((fila) => {
                const extra = `${fila.Extra?.Nombre ?? ''}`.trim();
                return {
                    nivelEx: fila.Nivel_ex,
                    texto: `${conNiveles(fila.Nivel_ex, fila.Nivel)}:`,
                    idEspecial: Number(fila.Especial?.Id) || 0,
                    nombre: `${fila.Especial?.Nombre ?? ''}`.trim() + (this.tieneTextoVisible(extra) ? ` ${extra}` : ''),
                };
            });
            const recuperadas = (recupera.get(id) ?? []).map((fila) => ({
                nivelEx: fila.Nivel_ex,
                texto: `${conNiveles(fila.Nivel_ex, fila.Nivel)}, recupera:`,
                idEspecial: Number(fila.Especial?.Id) || 0,
                nombre: `${fila.Especial?.Nombre ?? ''}`.trim(),
            }));
            return {
                titulo: `Según sus niveles de ex ${ex}`,
                filas: [...da, ...recuperadas]
                    .sort((a, b) => a.nivelEx - b.nivelEx || a.nombre.localeCompare(b.nombre, 'es'))
                    .map(({ texto, idEspecial, nombre }) => ({ texto, idEspecial, nombre })),
                intercambio: intercambio
                    ? `Con ${intercambio.Nivel_ex} niveles o más, intercambia niveles de ${ex} por niveles de esta clase, uno por uno, en una sesión.`
                    : null,
            };
        });
    }

    /** Sus niveles épicos y su dote adicional épica (`progresion-epica.ts`); nada sin progresión épica. */
    private recalcularProgresionEpica(): void {
        const clase = this.claseData;
        this.filasEpicas = [];
        this.datosEpicos = [];
        this.listaDoteEpica = null;
        this.mostrarDoteEpica = false;
        this.mostrarEspecialesEpicos = false;
        this.mostrarAumentosEpicos = false;
        if (!clase || !tieneProgresionEpica(clase))
            return;
        const desde = primerNivelEpicoDeClase(clase);
        const hasta = nivelMaximoDeClase(clase);
        const soloEpica = esClaseSoloEpica(clase);
        const porNivel = new Map((clase.Desglose_niveles ?? []).map((n) => [Number(n?.Nivel ?? 0), n] as const));
        for (let nivel = desde; nivel <= hasta; nivel++) {
            const fila = porNivel.get(nivel);
            this.filasEpicas.push({
                nivel,
                dote: esNivelDeDoteEpica(clase, nivel),
                especiales: fila ? this.getRenderEspeciales(fila) : [],
                aumentos: fila ? this.getAumentosLanzadora(fila).join(', ') : '',
            });
        }
        this.mostrarDoteEpica = this.filasEpicas.some((fila) => fila.dote);
        this.mostrarEspecialesEpicos = this.filasEpicas.some((fila) => fila.especiales.length > 0);
        this.mostrarAumentosEpicos = this.filasEpicas.some((fila) => fila.aumentos.length > 0);
        const cadencia = textoCadenciaDoteEpica(clase);
        // La que llega a su máximo antes del NEP 20 (las de prestigio de 10 niveles, R7) solo pasa de él con NEP 20 o más.
        const maximo = Number(clase.Nivel_max_claseo);
        this.datosEpicos = datosVisibles([
            { etiqueta: 'Niveles épicos', valor: soloEpica ? `Todos (${desde} a ${hasta})` : `${desde} a ${hasta}` },
            ...(soloEpica
                ? [{
                    etiqueta: 'Para tomarla',
                    valor: `NEP ${NIVEL_EPICO} o más antes de subir`,
                    ayuda: 'Es una clase de prestigio épica: solo la toma un personaje que ya es épico (Manual de niveles épicos, pág. 24).',
                }]
                : maximo < NIVEL_MAXIMO_SIN_EPICOS
                    ? [{ etiqueta: `Para pasar de su nivel ${maximo}`, valor: `NEP ${NIVEL_MAXIMO_SIN_EPICOS} o más antes de subir` }]
                    : []),
            {
                etiqueta: 'Ataque base y salvaciones',
                valor: 'Bonificadores épicos',
                ayuda: 'Sus niveles épicos no dan ataque base ni salvaciones base: dan el bonificador épico de ataque y el de salvación (Guía del DM, págs. 206-207).',
            },
            { etiqueta: 'Dote adicional épica', valor: cadencia ?? 'Ninguna' },
        ]);
        if (cadencia) {
            const lista = clase.Dotes_adicionales_epicas;
            this.listaDoteEpica = tieneListaDeDoteEpica(clase)
                ? {
                    dotes: [...(lista?.Dotes ?? [])].sort((a, b) => a.Nombre.localeCompare(b.Nombre, 'es')),
                    tipos: (lista?.Tipos ?? []).map((t) => `Cualquier dote de tipo ${mayusculaInicial(t.Nombre)}`),
                }
                : { dotes: [], tipos: ['Ninguna en Rol todavía'] };
        }
    }

    private construirFilaProgresion(nivel: ClaseNivelDetalle): FilaProgresion {
        const texto = (valor: string | null | undefined): string => this.tieneTextoVisible(valor) ? `${valor}` : '';
        const nivelMaxPoder = nivel.Nivel_max_poder_accesible_nivel_lanzadorPsionico;
        return {
            nivel: nivel.Nivel,
            ataqueBase: texto(nivel.Ataque_base),
            fortaleza: texto(nivel.Salvaciones?.Fortaleza),
            reflejos: texto(nivel.Salvaciones?.Reflejos),
            voluntad: texto(nivel.Salvaciones?.Voluntad),
            especiales: this.getRenderEspecialesFila(nivel),
            nivelMaxPoder: nivelMaxPoder >= 0 ? `${nivelMaxPoder}` : '',
            reservaPsionica: nivel.Reserva_psionica > 0 ? `${nivel.Reserva_psionica}` : '',
            reservaEsencia: (nivel.Reserva_esencia ?? 0) > 0 ? `${nivel.Reserva_esencia}` : '',
            aumentos: this.getAumentosLanzadora(nivel).join(', '),
            aumentoMoldeador: (nivel.Aumentos_clase_moldeadora ?? []).map((au) => mayusculaInicial(au.Nombre)).join(', '),
            conjurosAdicionales: (nivel.Conjuros_diarios_adicionales ?? 0) > 0 ? `+${nivel.Conjuros_diarios_adicionales}` : '',
            diarios: this.columnasDiarios.map((nivelConjuro) => this.getValorDiarios(nivel, nivelConjuro)),
            conocidos: this.columnasConocidos.map((nivelConjuro) => this.getValorConocidos(nivel, nivelConjuro)),
            conocidosTotal: this.getValorConocidosTotal(nivel),
            dgs: this.mostrarTablaPropia ? this.textoDgs(nivel.Nivel) : '',
            dote: this.mostrarTablaPropia && nivel.Dote === true,
            nivelPersonaje: Number(nivel.Nivel_personaje) > 0 ? `${Number(nivel.Nivel_personaje)}.º` : '',
            plazo: Number(nivel.Nivel_personaje) || 0,
            armaduraNatural: this.mostrarTablaPropia && Number(nivel.Armadura_natural) > 0 ? `+${Number(nivel.Armadura_natural)}` : '',
        };
    }

    /** Los DG que lleva la clase a ese nivel, como en el libro: «3d12» (sus niveles con DG hasta ese). */
    private textoDgs(nivel: number): string {
        const dgs = dgsDeClase(this.claseData, nivel);
        const dado = `${this.claseData?.Tipo_dado?.Nombre ?? ''}`.trim().toLowerCase();
        return dado ? `${dgs}${dado}` : `${dgs}`;
    }

    private construirDatos(): DatoFicha[] {
        const c = this.claseData;
        const roles = [
            c?.Roles?.Dps ? 'DPS' : '',
            c?.Roles?.Tanque ? 'Tanque' : '',
            c?.Roles?.Support ? 'Support' : '',
            c?.Roles?.Utilidad ? 'Utilidad' : '',
        ].filter(Boolean);
        const sinDg = esPorPasosSinDg(c);
        const puntos = sinDg ? null : c?.Puntos_habilidad?.Valor;
        // Con su propia tabla, los puntos de habilidad van con los DG, no con cada nivel (Libris Mortis, pág. 35).
        const porDg = tieneTablaPorNivel(c);
        const mutacion = `${c?.Mutacion?.Nombre ?? ''}`.trim();
        const compatibles = (c?.Clases_multiclase_compatibles ?? []).map((item) => `${item?.Nombre ?? ''}`.trim()).filter(Boolean);
        return [
            {
                etiqueta: 'Raza',
                valor: mutacion || null,
                ayuda: esClasePorPasos(c) ? 'La progresión racial de esa raza: solo la toma un personaje de esa raza.'
                    : 'La clase de monstruo de esa raza: solo la toma un personaje de esa raza, que la tiene desde el 1.er nivel.',
                alPulsar: this.navegacion && Number(c?.Mutacion?.Id) > 0 ? () => this.abrirDetalleMutacion() : undefined,
            },
            { etiqueta: 'Dado de golpe', valor: sinDg ? null : `${c?.Tipo_dado?.Nombre ?? ''}`.toLowerCase() },
            {
                etiqueta: porDg ? 'Puntos de habilidad por DG' : 'Puntos de habilidad por nivel',
                valor: puntos,
                detalle: puntos !== null && puntos !== undefined ? '+ mod. de Int' : null,
            },
            datoAlineamiento(c?.Alineamiento),
            {
                etiqueta: 'Niveles',
                valor: c?.Nivel_max_claseo > 0 ? `1 a ${c.Nivel_max_claseo}` : null,
                detalle: esClaseSoloEpica(c) ? 'todos épicos' : tieneProgresionEpica(c) ? `épicos hasta el ${nivelMaximoDeClase(c)}` : null,
            },
            // Las progresiones («Medio», «Buena»); sus valores, nivel a nivel, en la tabla. Una clase de prestigio épica no
            // las usa (sus niveles dan los bonificadores épicos: «Progresión épica»).
            ...(esClaseSoloEpica(c) ? [] : [
                { etiqueta: 'Ataque base', valor: c?.Ataque_base?.Nombre },
                { etiqueta: 'Fortaleza', valor: c?.Salvaciones?.Fortaleza?.Nombre },
                { etiqueta: 'Reflejos', valor: c?.Salvaciones?.Reflejos?.Nombre },
                { etiqueta: 'Voluntad', valor: c?.Salvaciones?.Voluntad?.Nombre },
            ]),
            { etiqueta: 'Roles', valor: roles.join(', ') },
            {
                etiqueta: 'Progresión obligatoria',
                valor: c?.Progresion_obligatoria ? 'Sí' : null,
                ayuda: 'Quien la empieza la termina antes de tomar cualquier otra clase.',
            },
            {
                etiqueta: 'Penalización por multiclase',
                valor: c?.Sin_penalizacion_multiclase ? 'No' : null,
                ayuda: 'No cuenta para la penalización de PX por multiclase, como las de prestigio.',
            },
            {
                etiqueta: 'Multiclase restringida',
                valor: c?.Multiclase_restringida
                    ? (compatibles.length > 0 ? `Salvo con ${unirLista(compatibles, 'o')}` : 'Sí')
                    : null,
                ayuda: 'Tras subir un nivel de otra clase ya no puede subir esta; los de sus clases compatibles no la cierran.',
            },
            {
                etiqueta: 'Su deidad',
                valor: c?.Alineamiento_deidad ? (c?.Alineamiento_deidad_igual ? 'El mismo alineamiento' : 'A un paso de su alineamiento') : null,
                ayuda: c?.Alineamiento_deidad_igual
                    ? 'Tiene que tener deidad y su mismo alineamiento.'
                    : 'Su alineamiento, a un paso del de su deidad, y neutral solo si ella lo es.',
            },
        ];
    }

    private construirFlagsConjuros(): string[] {
        const conjuros = this.claseData?.Conjuros;
        return [
            conjuros?.Arcanos === true ? 'Arcanos' : '',
            conjuros?.Divinos === true ? 'Divinos' : '',
            conjuros?.Psionicos === true ? 'Poderes psiónicos' : '',
            conjuros?.Conocidos_nivel_a_nivel === true ? 'Conocidos nivel a nivel' : '',
            conjuros?.Conocidos_total === true ? 'Conocidos en total' : '',
            conjuros?.Lanzamiento_espontaneo === true ? 'Lanzamiento espontáneo' : '',
            conjuros?.Suma_nivel_lanzador === true ? 'Suma al nivel de lanzador de su mismo tipo' : '',
            conjuros?.Dependientes_alineamiento === true ? 'Dependen del alineamiento' : '',
            conjuros?.Dominio === true ? 'Dominios' : '',
            conjuros?.puede_elegir_especialidad === true ? 'Puede elegir especialidad' : '',
        ].filter(Boolean);
    }

    /** El listado de conjuros de la clase por nivel («Truco», 1, 2…), en el orden de la API dentro de cada nivel. */
    private construirListadoConjuros(): NivelListadoConjuros[] {
        const porNivel = new Map<number, NivelListadoConjuros['conjuros']>();
        const espontaneoCon = this.espontaneosConUnaAptitud();
        (this.claseData?.Conjuros?.Listado ?? [])
            .filter((conjuro) => this.tieneTextoVisible(conjuro?.Nombre))
            .forEach((conjuro) => {
                const nivel = Number(conjuro.Nivel) || 0;
                const con = conjuro.Espontaneo ? '' : espontaneoCon.get(Number(conjuro.Id)) ?? '';
                porNivel.set(nivel, [...(porNivel.get(nivel) ?? []), con ? { ...conjuro, espontaneoCon: con } : conjuro]);
            });
        return Array.from(porNivel.entries())
            .sort(([a], [b]) => a - b)
            .map(([nivel, conjuros]) => ({ nivel, etiqueta: this.getEtiquetaNivelConjuro(nivel), conjuros }));
    }

    /** Los niveles de conjuro que piden una aptitud o una dote: «Conjuros de nivel 7 · Con Implante craneal». */
    private construirDatosNivelesConRequisito(): DatoFicha[] {
        const niveles = Array.from(new Set((this.claseData?.Conjuros?.Niveles_con_requisito ?? []).map((fila) => Number(fila.Nivel))))
            .sort((a, b) => a - b);
        return niveles.map((nivel) => ({
            etiqueta: nivel === 0 ? 'Trucos' : `Conjuros de nivel ${nivel}`,
            valor: `Con ${textoRequisitoNivelConjuro(this.claseData, nivel)}`,
            ayuda: 'Solo tiene sus espacios y sus conjuros quien tiene esa aptitud o esa dote.',
        }));
    }

    /**
     * Los conjuros de su lista que son espontáneos con una aptitud de la clase y su extra (tanda 11: los de curar heridas,
     * con la energía positiva del clérigo): `{ id: «Energía positiva» }` (el extra o, sin él, la aptitud; varios, con «o»).
     */
    private espontaneosConUnaAptitud(): Map<number, string> {
        const salida = new Map<number, string[]>();
        (this.claseData?.Conjuros?.Listado_por_especial ?? [])
            .filter((conjuro) => conjuro.Espontaneo)
            .forEach((conjuro) => {
                const nombre = `${conjuro.Extra?.Nombre ?? conjuro.Especial?.Nombre ?? ''}`.trim();
                const nombres = salida.get(Number(conjuro.Id)) ?? [];
                if (nombre && !nombres.includes(nombre))
                    salida.set(Number(conjuro.Id), [...nombres, nombre]);
            });
        return new Map(Array.from(salida.entries()).map(([id, nombres]) => [id, unirLista(nombres, 'o')]));
    }

    /**
     * Los conjuros que da cada aptitud de la clase (`Listado_por_especial`), por aptitud, extra y nivel; sin los que ya
     * están en su lista y solo se vuelven espontáneos con ella (salen allí: «espontáneo con Energía positiva»).
     */
    private construirListadoConjurosAptitud(): ListadoConjurosAptitud[] {
        const grupos = new Map<string, ListadoConjurosAptitud>();
        const deSuLista = new Set((this.claseData?.Conjuros?.Listado ?? []).map((conjuro) => Number(conjuro.Id)));
        (this.claseData?.Conjuros?.Listado_por_especial ?? [])
            .filter((conjuro) => this.tieneTextoVisible(conjuro?.Nombre))
            .filter((conjuro) => !(conjuro.Espontaneo && deSuLista.has(Number(conjuro.Id))))
            .forEach((conjuro) => {
                const nivel = Number(conjuro.Nivel) || 0;
                const clave = `${conjuro.Especial.Id}|${conjuro.Extra?.Id ?? 0}|${nivel}`;
                const grupo = grupos.get(clave) ?? {
                    especial: conjuro.Especial,
                    extra: `${conjuro.Extra?.Nombre ?? ''}`.trim(),
                    nivel,
                    etiqueta: this.getEtiquetaNivelConjuro(nivel),
                    conjuros: [],
                };
                grupo.conjuros.push(conjuro);
                grupos.set(clave, grupo);
            });
        return Array.from(grupos.values());
    }

    abrirDetalleEspecialPorId(idEspecial: number) {
        if (Number.isFinite(Number(idEspecial)) && Number(idEspecial) > 0)
            this.especialDetalles.emit(Number(idEspecial));
    }

    private getColumnasDinamicas(
        campo: 'Conjuros_diarios' | 'Conjuros_conocidos_nivel_a_nivel',
        validador: (valor: number) => boolean
    ): number[] {
        const columnas: number[] = [];
        for (let nivel = 0; nivel <= 9; nivel++) {
            const key = `Nivel_${nivel}`;
            const tieneValor = this.filasNivel.some(f => {
                const valor = Number(f[campo]?.[key]);
                return Number.isFinite(valor) && validador(valor);
            });
            if (tieneValor)
                columnas.push(nivel);
        }
        return columnas;
    }

    private crearNivelVacio(nivel: number): ClaseNivelDetalle {
        return {
            Nivel: nivel,
            Ataque_base: '',
            Salvaciones: {
                Fortaleza: '',
                Reflejos: '',
                Voluntad: '',
            },
            Nivel_max_poder_accesible_nivel_lanzadorPsionico: -1,
            Reserva_psionica: 0,
            Reserva_esencia: 0,
            Aumentos_clase_lanzadora: [],
            Aumentos_clase_moldeadora: [],
            Conjuros_diarios: {},
            Conjuros_conocidos_nivel_a_nivel: {},
            Conjuros_conocidos_total: 0,
            Dotes: [],
            Especiales: [],
        };
    }

    private recalcularBloquesVisuales() {
        const competencia = (conEnlace: boolean) => (item: ElementoVisual): CompetenciaDeFicha => ({
            nombre: item.nombre, extras: item.extras, detalle: this.tieneTextoVisible(item.detalle) ? item.detalle : '',
            id: conEnlace && Number(item.idEntidad ?? 0) > 0 ? Number(item.idEntidad) : null,
        });
        this.competenciasFicha = competenciasDeFicha(this.claseData?.Competencias,
            (items, conEnlace) => this.toVisualItems([...items]).map(competencia(conEnlace)));
        if (this.claseData?.Competencia_arma_deidad)
            this.competenciasFicha.armas.push({ nombre: 'El arma predilecta de su deidad', id: null, extras: [], detalle: '' });
        this.habilidadesVisibles = {
            Base: this.toVisualItems(this.claseData?.Habilidades?.Base ?? []),
            Custom: this.toVisualItems(this.claseData?.Habilidades?.Custom ?? []),
        };
        this.habilidadesPorAlineamiento = (this.claseData?.Habilidades?.Por_alineamiento ?? [])
            .filter((item) => this.tieneTextoVisible(item.Habilidad))
            .map((item) => ({
                habilidad: nombreConEspecialidad(item.Habilidad, this.tieneTextoVisible(item.Extra) ? item.Extra : null),
                alineamiento: item.Alineamiento.Nombre,
            }));
        const porDisciplina = new Map<string, string[]>();
        (this.claseData?.Habilidades?.Por_disciplina ?? []).forEach(({ Disciplina, Habilidad, Extra }) => porDisciplina.set(Disciplina.Nombre,
            [...(porDisciplina.get(Disciplina.Nombre) ?? []), nombreConEspecialidad(Habilidad, this.tieneTextoVisible(Extra) ? Extra : null)]));
        this.habilidadesPorDisciplina = [...porDisciplina].map(([disciplina, suyas]) => ({ disciplina, habilidades: suyas.join(', ') }));
        this.hayCompetencias = hayCompetenciasDeFicha(this.competenciasFicha);
        this.hayHabilidades = Object.values(this.habilidadesVisibles).some(items => items.length > 0)
            || this.habilidadesPorAlineamiento.length > 0 || this.habilidadesPorDisciplina.length > 0;
    }

    /** El moldeado de fusiones de Magic of Incarnum: sus datos, su tabla, los chakras que abre, su capacidad y su lista. */
    private recalcularMoldeado(): void {
        const moldeado = this.claseData?.Moldeado ?? null;
        this.datosMoldeado = datosMoldeadoClase(moldeado, this.navegacion ? () => this.abrirDetalleListaMoldeado() : undefined);
        this.filasMoldeado = filasMoldeado(moldeado);
        this.chakrasMoldeado = (moldeado?.Chakras ?? [])
            .map((chakra) => ({ id: chakra.Id, texto: `${chakra.Nombre}, desde el nivel ${chakra.Nivel}` }));
        this.capacidadMoldeado = (moldeado?.Capacidad ?? [])
            .map((fila) => `${textoBonoCapacidad(fila.Bonificador, fila.Chakra)} desde el nivel ${fila.Nivel}`);
        this.fusionesClase = [...(moldeado?.Fusiones ?? [])];
        // La de otra clase lleva su nombre en el título (el guerrero de las púas: la del nacido del alma).
        this.tituloFusionesClase = `Lista de crisoles de almas${moldeado?.Lista ? ` de ${moldeado.Lista.Nombre}` : ''} (${this.fusionesClase.length})`;
        this.chakrasParaTodas = (this.claseData?.Chakras_abiertos ?? [])
            .map((chakra) => ({ id: chakra.Id, texto: `${chakra.Nombre}, desde el nivel ${chakra.Nivel}` }));
        this.capacidadParaTodas = (this.claseData?.Capacidad_extra ?? []).map((x) => {
            const despues = `: ${textoConSigno(x.Bono)}, desde el nivel ${x.Nivel}`;
            if (x.Chakra)
                return { antes: 'Crisol vinculado a ', enlace: { tipo: 'chakra' as const, id: x.Chakra.Id, nombre: x.Chakra.Nombre }, despues };
            if (x.Descriptor)
                return { antes: `Crisoles con el descriptor ${x.Descriptor.Nombre}`, enlace: null, despues };
            return { antes: '', enlace: x.Dote ? { tipo: 'dote' as const, id: x.Dote.Id, nombre: x.Dote.Nombre } : null, despues };
        });
    }

    abrirDetallesDote(id: number): void {
        if (Number(id) > 0)
            this.doteDetalles.emit(Number(id));
    }

    abrirDetallesFusion(id: number): void {
        if (Number(id) > 0)
            this.fusionDetalles.emit(Number(id));
    }

    abrirDetallesChakra(id: number): void {
        if (Number(id) > 0)
            this.chakraDetalles.emit(Number(id));
    }

    private toVisualItems(items: Record<string, any>[]): ElementoVisual[] {
        return items
            .map(item => this.mapVisualItem(item))
            .filter(item => this.tieneTextoVisible(item.nombre) || item.extras.length > 0 || this.tieneTextoVisible(item.detalle));
    }

    private mapVisualItem(item: Record<string, any>): ElementoVisual {
        if (!item || typeof item !== 'object') {
            const texto = formatearValor(item);
            return { nombre: texto || 'Elemento', extras: [], detalle: '' };
        }

        const entradas = Object.entries(item)
            .filter(([clave]) => !esCampoId(clave))
            .filter(([, valor]) => this.tieneValorMostrable(valor));

        const nombre = this.detectarNombre(entradas);
        const extras = this.detectarExtras(entradas);
        const esHabilidad = this.esRegistroHabilidad(item);
        const extraVisible = esHabilidad ? this.getExtraVisibleRegistroHabilidad(item) : '';
        if (this.tieneTextoVisible(extraVisible) && !extras.valores.some((extra) => normalizarTexto(extra) === normalizarTexto(extraVisible)))
            extras.valores.unshift(extraVisible);
        const detalle = this.detectarDetalle(entradas, nombre.origen, extras.clavesOrigen);
        // En las habilidades, «Artesanía 1» es solo la casilla del catálogo y el comodín repite el extra:
        // se enseña «Artesanía (a elegir)».
        const nombreVisible = esHabilidad ? sinNumeroDeHueco(nombre.valor) : nombre.valor;
        const extrasVisibles = esHabilidad
            ? Array.from(new Map(extras.valores
                .map((extra) => normalizarTexto(extra) === 'elegir' ? 'a elegir' : extra)
                .map((extra) => [normalizarTexto(extra), extra] as [string, string])).values())
            : extras.valores;

        return {
            nombre: nombreVisible || 'Elemento',
            extras: extrasVisibles,
            detalle,
            idEntidad: this.detectarIdEntidad(item),
        };
    }

    private detectarIdEntidad(item: Record<string, any>): number | null {
        const ids = Object.entries(item ?? {})
            .filter(([clave]) => esCampoId(clave))
            .map(([, valor]) => Number(valor))
            .filter((valor) => Number.isFinite(valor) && valor > 0);
        return ids[0] ?? null;
    }

    private detectarNombre(entradas: [string, any][]): { valor: string, origen: string | null } {
        const prioridades = ['Nombre', 'nombre', 'Habilidad', 'habilidad', 'Competencia', 'competencia', 'Especial', 'especial'];
        for (const clave of prioridades) {
            const encontrado = entradas.find(([k]) => k === clave);
            if (encontrado) {
                const valor = formatearValor(encontrado[1]);
                if (this.tieneTextoVisible(valor))
                    return { valor, origen: clave };
            }
        }

        const primerTexto = entradas.find(([, value]) => this.tieneTextoVisible(formatearValor(value)));
        if (primerTexto)
            return { valor: formatearValor(primerTexto[1]), origen: primerTexto[0] };

        return { valor: '', origen: null };
    }

    private detectarExtras(entradas: [string, any][]): { valores: string[], clavesOrigen: string[] } {
        const clavesOrigen: string[] = [];
        const valores: string[] = [];

        entradas.forEach(([clave, valor]) => {
            if (!this.esCampoExtra(clave))
                return;
            if (this.esCampoExtraTecnico(clave))
                return;

            clavesOrigen.push(clave);
            if (Array.isArray(valor)) {
                valor.forEach(v => {
                    const t = formatearValor(v);
                    if (this.tieneTextoVisible(t))
                        valores.push(t);
                });
                return;
            }

            const texto = formatearValor(valor);
            if (this.tieneTextoVisible(texto))
                valores.push(texto);
        });

        return { valores, clavesOrigen };
    }

    private detectarDetalle(entradas: [string, any][], claveNombre: string | null, clavesExtra: string[]): string {
        return entradas
            .filter(([clave]) => clave !== claveNombre && !clavesExtra.includes(clave))
            .map(([clave, valor]) => `${formatearClave(clave)}: ${formatearValor(valor)}`)
            .filter(v => this.tieneTextoVisible(v))
            .join(' | ');
    }

    private esCampoExtra(clave: string): boolean {
        const base = clave.replace(/[_\s]/g, '').toLowerCase();
        return base.includes('extra');
    }

    private esCampoExtraTecnico(clave: string): boolean {
        const base = clave.replace(/[_\s]/g, '').toLowerCase();
        return base === 'soportaextra'
            || base === 'idextra'
            || base === 'idextraelegido'
            || base === 'extrasdisponibles'
            || base === 'extras';
    }

    private esRegistroHabilidad(item: Record<string, any>): boolean {
        if (!item || typeof item !== 'object')
            return false;
        return this.tieneTextoVisible(extraerValorSimple(item?.['Habilidad'] ?? item?.['habilidad']))
            || this.tieneTextoVisible(extraerValorSimple(item?.['Nombre'] ?? item?.['nombre']));
    }

    private getExtraVisibleRegistroHabilidad(item: Record<string, any>): string {
        if (!item || typeof item !== 'object')
            return '';

        const hasIdExtra = Object.prototype.hasOwnProperty.call(item, 'Id_extra')
            || Object.prototype.hasOwnProperty.call(item, 'id_extra')
            || Object.prototype.hasOwnProperty.call(item, 'i_ex')
            || Object.prototype.hasOwnProperty.call(item, 'ie');

        return resolverExtraHabilidadVisible({
            extra: item?.['Extra'] ?? item?.['extra'] ?? item?.['x'],
            idExtra: item?.['Id_extra'] ?? item?.['id_extra'] ?? item?.['i_ex'] ?? item?.['ie'],
            extraComodin: item?.['Extra_comodin'],
            soportaExtra: item?.['Soporta_extra'] ?? item?.['soporta_extra'],
            allowIdZeroAsChoose: hasIdExtra,
        });
    }

    private getNombreEspecial(especial: Record<string, any>): string {
        if (!especial || typeof especial !== 'object')
            return 'Especial';

        if (this.tieneTextoVisible(especial['Nombre']))
            return especial['Nombre'];
        if (this.tieneTextoVisible(especial['nombre']))
            return especial['nombre'];
        if (this.tieneTextoVisible(especial['Especial']))
            return especial['Especial'];

        const claves = Object.keys(especial).filter(k => !esCampoId(k) && this.tieneValorMostrable(especial[k]));
        if (claves.length < 1)
            return 'Especial';
        return formatearValor(especial[claves[0]]);
    }

    private getNombreEspecialNivel(especialNivel: any): string {
        const nombreDesdeEspecial = this.getNombreEspecial(especialNivel?.Especial ?? {});
        if (this.tieneTextoVisible(nombreDesdeEspecial) && normalizarTexto(nombreDesdeEspecial) !== 'especial')
            return nombreDesdeEspecial;

        const candidatos = [
            especialNivel?.Nombre,
            especialNivel?.nombre,
            especialNivel?.Especial_nombre,
            especialNivel?.especial_nombre,
            especialNivel?.Especial,
            especialNivel?.especial,
        ];

        for (const candidato of candidatos) {
            const nombre = `${candidato ?? ''}`.trim();
            if (this.tieneTextoVisible(nombre))
                return nombre;
        }

        return nombreDesdeEspecial;
    }

    private getIdEspecial(especial: Record<string, any>): number | null {
        if (!especial || typeof especial !== 'object')
            return null;

        const candidatos = [
            especial['Id'],
            especial['id'],
            especial['Id_especial'],
            especial['id_especial'],
        ];

        for (const candidato of candidatos) {
            const id = Number(candidato);
            if (Number.isFinite(id) && id > 0)
                return id;
        }

        return null;
    }

    private getIdEspecialNivel(especialNivel: any): number | null {
        const desdeEspecial = this.getIdEspecial(especialNivel?.Especial ?? {});
        if (desdeEspecial && desdeEspecial > 0)
            return desdeEspecial;

        const candidatos = [
            especialNivel?.Id_especial,
            especialNivel?.id_especial,
            especialNivel?.Id,
            especialNivel?.id,
        ];

        for (const candidato of candidatos) {
            const id = Number(candidato);
            if (Number.isFinite(id) && id > 0)
                return id;
        }

        return null;
    }

    private getIdDoteNivel(doteNivel: ClaseDoteNivel): number | null {
        const candidatos = [
            doteNivel?.Dote?.Id,
            (doteNivel as any)?.Id_dote,
            (doteNivel as any)?.id_dote,
            (doteNivel as any)?.Id,
            (doteNivel as any)?.id,
        ];

        for (const candidato of candidatos) {
            const id = Number(candidato);
            if (Number.isFinite(id) && id > 0)
                return id;
        }

        return null;
    }

    private getGrupoOpcional(value: unknown): number {
        const grupo = Number(value);
        return Number.isFinite(grupo) && grupo > 0 ? Math.trunc(grupo) : 0;
    }

    private getExtraVisibleEspecialNivel(especialNivel: any): string {
        const extraRaw = `${especialNivel?.Extra ?? ''}`.trim();
        if (this.tieneTextoVisible(extraRaw) && !this.esExtraDesconocido(extraRaw))
            return extraRaw;

        const idExtra = Number(especialNivel?.Id_extra ?? 0);
        if (!Number.isFinite(idExtra) || idExtra <= 0)
            return '';

        const encontrada = this.getExtrasDisponiblesEspecial(especialNivel?.Especial)
            .find(extra => extra.Id === idExtra);
        if (encontrada && this.tieneTextoVisible(encontrada.Nombre))
            return encontrada.Nombre;

        return '';
    }

    private getExtrasDisponiblesEspecial(especial: Record<string, any>): { Id: number, Nombre: string }[] {
        if (!especial || typeof especial !== 'object')
            return [];

        const extrasRaw = Array.isArray(especial?.['Extras'])
            ? especial['Extras']
            : (especial?.['Extras'] && typeof especial['Extras'] === 'object')
                ? Object.values(especial['Extras'])
                : [];

        return extrasRaw
            .map((item: any) => {
                const id = Number(item?.Id_extra ?? item?.Id ?? item?.id_extra ?? item?.id ?? 0);
                const nombre = `${item?.Extra ?? item?.Nombre ?? item?.extra ?? item?.nombre ?? ''}`.trim();
                return {
                    Id: Number.isFinite(id) ? id : 0,
                    Nombre: nombre,
                };
            })
            .filter(extra => extra.Id > 0 && this.tieneTextoVisible(extra.Nombre));
    }

    esChipEspecialInteractivo(especial: ResumenEspecial): boolean {
        return this.tieneTextoVisible(especial?.texto ?? '') && especial?.conDescripcion !== false;
    }

    /**
     * Si una aptitud de las listas que solo traen su id (lo que da según una ex clase, los conjuros de una aptitud) se puede
     * pulsar: no si su fila de la tabla dice que no tiene descripción (`aptitudesSinDescripcion`; tanda 8z).
     */
    aptitudClicable(idEspecial: number | null | undefined): boolean {
        return toInt(idEspecial) > 0 && !this.aptitudesSinDescripcion.has(toInt(idEspecial));
    }

    private tieneValorMostrable(valor: unknown): boolean {
        if (valor === null || valor === undefined)
            return false;
        if (typeof valor === 'string')
            return this.tieneTextoVisible(valor);
        if (typeof valor === 'number')
            return valor !== 0;
        if (typeof valor === 'boolean')
            return valor;
        if (Array.isArray(valor))
            return valor.length > 0;
        if (typeof valor === 'object')
            return Object.keys(valor as object).length > 0;
        return true;
    }

    /** El extra de una dote de un nivel: el de la tabla; «extra a elegir» solo si la API lo marca (`Extra_comodin`
     * «elegir»: el 0 de una dote con extras, la Soltura con una habilidad del anacoreta de las nubes); el arma de su deidad
     * con `Extra_arma_deidad`; y nada sin extra (-1, `null`). */
    private getExtraVisibleDoteNivel(doteNivel: ClaseDoteNivel): string {
        if (doteNivel?.Extra_arma_deidad === true)
            return 'el arma predilecta de su deidad';
        if (doteNivel?.Extra_comodin === 'elegir')
            return 'extra a elegir';
        const extraRaw = `${doteNivel?.Extra ?? ''}`.trim();
        if (this.tieneTextoVisible(extraRaw) && !this.esExtraDesconocido(extraRaw))
            return extraRaw;

        const opciones = this.getExtrasDisponiblesDote(doteNivel);
        if (doteNivel?.Id_extra && doteNivel.Id_extra > 0) {
            const encontrada = opciones.find(extra => extra.Id === doteNivel.Id_extra);
            if (encontrada && this.tieneTextoVisible(encontrada.Nombre))
                return encontrada.Nombre;
        }

        return '';
    }

    private getTooltipExtrasDoteNivel(doteNivel: ClaseDoteNivel): string {
        const nombres = this.getExtrasDisponiblesDote(doteNivel)
            .map(extra => extra?.Nombre ?? '')
            .filter(nombre => this.tieneTextoVisible(nombre));

        const unicos = Array.from(new Set(nombres));
        if (unicos.length < 1)
            return '';
        return `Extras posibles: ${unicos.join(', ')}`;
    }

    private getExtrasDisponiblesDote(doteNivel: ClaseDoteNivel): { Id: number, Nombre: string }[] {
        return extrasDisponiblesDeDote(doteNivel?.Dote);
    }

    private esExtraDesconocido(extra: string): boolean {
        const base = normalizarTexto(extra);
        return base === 'desconocido' || base === 'sin especificar';
    }

}
