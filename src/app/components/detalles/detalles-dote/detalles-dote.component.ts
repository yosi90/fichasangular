import { unirLista } from 'src/app/components/detalles/ficha/ficha';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { DatoFicha, HabilidadFicha, datosIncarnumDote, datosVisibles, detalleDeSortilega, esTextoCorto, habilidadesVisibles, unirTipo } from 'src/app/components/detalles/ficha';
import { Dote, DoteExtrasDeTodoElCatalogo, DoteSalvacionCondicional } from 'src/app/interfaces/dote';
import { DoteContexto, DoteContextual } from 'src/app/interfaces/dote-contextual';
import { ManualDetalleNavigationService } from 'src/app/services/manual-detalle-navigation.service';
import { UserService } from 'src/app/services/user.service';
import { esDoteSoloEpica } from 'src/app/services/utils/dote-elegibilidad';
import { doteSoportaArmaduras, doteSoportaEscudos } from 'src/app/services/utils/dote-extras-soportados';
import { conjurosDeListaPorNivel } from 'src/app/services/utils/conjuros-de-lista-de-dotes';
import { textosDeHabilidadesDeClase } from 'src/app/services/utils/habilidades-de-clase-de-dotes';
import { FAMILIAS_DE_EXTRA, tieneLaFamilia } from 'src/app/services/utils/familias-de-extra';
import { toInt } from 'src/app/services/utils/normalizacion';
import { frasesPuntosPoderDeDote, MODIFICADORES_DE_PUNTOS_PODER } from 'src/app/services/utils/reserva-psionica';
import { puedeModificarDesdeDetalle } from 'src/app/services/utils/permisos-catalogo';
import {
    FRASE_SER_PSIONICO,
    CondicionPrerrequisito,
    GrupoPrerrequisitos,
    agruparPrerrequisitos,
    destinoPrerrequisito,
} from 'src/app/services/utils/prerrequisito-frase';
import { mayusculaInicial, minusculaInicial } from 'src/app/services/utils/formato-registros';
import { frasesVisibles } from 'src/app/services/utils/texto-visible';

@Component({
    selector: 'app-detalles-dote',
    templateUrl: './detalles-dote.component.html',
    standalone: false
})
export class DetallesDoteComponent {
    readonly unirLista = unirLista;
    constructor(private manualDetalleNavSvc: ManualDetalleNavigationService, private userSvc: UserService) { }

    doteData!: Dote;
    contexto?: DoteContexto;
    /** Los prerrequisitos con la frase de la API, agrupados por `Opcional`. */
    prerrequisitosAgrupados: GrupoPrerrequisitos[] = [];

    @Input()
    set dote(value: Dote | DoteContextual) {
        if ((value as DoteContextual)?.Dote) {
            this.doteData = (value as DoteContextual).Dote;
            this.contexto = (value as DoteContextual).Contexto;
        } else {
            this.doteData = value as Dote;
            this.contexto = undefined;
        }
        // Las de un tipo psiónico piden serlo, aunque la dote no lo diga.
        this.prerrequisitosAgrupados = agruparPrerrequisitos(this.doteData?.Prerrequisitos,
            (this.doteData?.Tipos ?? []).some((tipo) => tipo.Requiere_psionico) ? [FRASE_SER_PSIONICO] : []);
        this.resumen = this.construirResumen();
        this.descripcionEnCabecera = esTextoCorto(this.doteData?.Descripcion);
        const otorgadas = this.doteData?.Habilidades_otorgadas ?? [];
        this.habilidadesBase = habilidadesVisibles(otorgadas.filter((h) => !h.Custom), (h) => h.Rangos);
        this.habilidadesCustom = habilidadesVisibles(otorgadas.filter((h) => h.Custom), (h) => h.Rangos);
        this.datosIncarnum = datosVisibles(datosIncarnumDote(this.doteData?.Incarnum));
        this.cuentaComo = (this.doteData?.Cuenta_como ?? []).filter((dote) => dote.Id > 0 && `${dote.Nombre ?? ''}`.trim().length > 0);
        this.salvacionesCondicionales = this.doteData?.Salvaciones_condicionales ?? [];
        this.sortilegas = (this.doteData?.Sortilegas ?? []).map((sortilega) => ({
            id: toInt(sortilega.Conjuro?.Id),
            nombre: sortilega.Conjuro?.Nombre ?? 'El conjuro elegido',
            detalle: detalleDeSortilega(sortilega),
            mejora: sortilega.Mejora ? { id: sortilega.Mejora.Dote.Id, nombre: sortilega.Mejora.Dote.Nombre, usos: sortilega.Mejora.Usos_diarios } : null,
        }));
        this.conjurosDeLista = conjurosDeListaPorNivel(this.doteData?.Conjuros_de_lista);
        this.soloEpica = esDoteSoloEpica(this.doteData);
        this.pgPorDgDivisor = Math.max(0, toInt(this.doteData?.Modificadores?.['Pg_por_dg_divisor']));
        this.deCaracteristica = frasesVisibles(this.doteData?.Modificadores_de_caracteristica);
        const tipoQueCuenta = toInt(this.doteData?.Modificadores?.Puntos_poder_id_tipo_dote);
        this.puntosPoder = frasesPuntosPoderDeDote(this.doteData?.Modificadores,
            (this.doteData?.Tipos ?? []).find((tipo) => toInt(tipo.Id) === tipoQueCuenta)?.Nombre ?? null);
    }

    /** De un tipo `Solo_epica` (la «Épica»): solo va en un hueco de dote ganado con un nivel épico (reglas épicas, tanda 2). */
    soloEpica = false;
    /** `Modificadores.Pg_por_dg_divisor`: da 1 PG por cada tantos DG (Chakra del corazón abierto, 2). */
    pgPorDgDivisor = 0;
    /** Los puntos de poder que da a la reserva (`Modificadores.Puntos_poder…`), en frases. */
    puntosPoder: string[] = [];
    /** Lo que suma con el modificador de una característica, en frases de la API. */
    deCaracteristica: string[] = [];

    /** Las aptitudes sortílegas que da, con sus usos si tiene la dote que las mejora. */
    sortilegas: { id: number; nombre: string; detalle: string; mejora: { id: number; nombre: string; usos: string; } | null; }[] = [];

    /** Los bonificadores a una salvación que solo cuentan en un caso, con su condición (no se suman al total). */
    salvacionesCondicionales: DoteSalvacionCondicional[] = [];

    /** Magic of Incarnum: lo que da a la reserva, si es receptáculo, la capacidad, el chakra que abre… */
    datosIncarnum: DatoFicha[] = [];
    /** Las dotes a las que sustituye en los prerrequisitos (Dureza azur cuenta como Dureza). */
    cuentaComo: { Id: number; Nombre: string; }[] = [];

    /** Las habilidades en las que da rangos («Avistar +2»), las base y las custom. */
    habilidadesBase: HabilidadFicha[] = [];
    habilidadesCustom: HabilidadFicha[] = [];

    /** «En resumen», en la columna derecha (como en el lienzo aprobado). */
    resumen: DatoFicha[] = [];

    /** «Dote · General · Guerrero». */
    get tipoCabecera(): string {
        return unirTipo(['Dote', ...(this.doteData?.Tipos ?? []).map(t => t.Nombre)]);
    }

    /** La descripción va en cursiva bajo el nombre si es un párrafo corto; si no, como sección del cuerpo. */
    descripcionEnCabecera = false;

    private construirResumen(): DatoFicha[] {
        return [
            { etiqueta: 'Tipos', valor: this.getTipos() },
            { etiqueta: 'Se elige', valor: this.textoRepeticion() },
            { etiqueta: 'Tipo de criatura', valor: this.doteData?.Tipo_criatura?.Nombre ?? '' },
            { etiqueta: 'Da el subtipo', valor: this.textoSubtipos(false) },
            { etiqueta: 'Quita el subtipo', valor: this.textoSubtipos(true) },
            { etiqueta: 'Origen', valor: this.getOrigenContexto() },
        ];
    }

    /** «Sangre dracónica», «Fuego (durante la furia)». */
    private textoSubtipos(quita: boolean): string {
        return (this.doteData?.Subtipos ?? []).filter((subtipo) => subtipo.Quita === quita)
            .map(({ Nombre, Condicion }) => mayusculaInicial(Nombre) + (Condicion ? ` (${minusculaInicial(Condicion)})` : ''))
            .join(', ');
    }

    /** «Una vez», o las formas en que se puede repetir. */
    private textoRepeticion(): string {
        const formas = [
            this.doteData?.Repetible ? 'Repetible' : '',
            this.doteData?.Repetible_distinto_extra ? 'Repetible con extra distinto' : '',
            this.doteData?.Repetible_comb ? 'Repetible en combinación' : '',
        ].filter(Boolean);
        return formas.length > 0 ? formas.join(', ') : 'Una vez';
    }

    abrirDetalleManual() {
        this.manualDetalleNavSvc.abrirDetalleManual({
            id: this.doteData?.Manual?.Id,
            nombre: this.doteData?.Manual?.Nombre,
        });
    }

    getTipos(): string {
        return this.doteData?.Tipos?.map(t => t.Nombre).join(', ') ?? '';
    }

    @Output() armaDetallesId: EventEmitter<number> = new EventEmitter<number>();
    @Output() armaduraDetallesId: EventEmitter<number> = new EventEmitter<number>();
    @Output() doteDetallesId: EventEmitter<number> = new EventEmitter<number>();
    @Output() conjuroDetallesId: EventEmitter<number> = new EventEmitter<number>();
    @Output() chakraDetallesId: EventEmitter<number> = new EventEmitter<number>();
    @Output() fusionDetallesId: EventEmitter<number> = new EventEmitter<number>();
    /** El lápiz «Modificar»: abre la pestaña de modificar la dote. Sin quien lo escuche (la creación, la ficha), no sale. */
    @Output() modificar: EventEmitter<Dote> = new EventEmitter<Dote>();

    /** Solo con permiso: el de crear dotes, que es el que pide `PUT /dotes/<id>` (`permisos-catalogo.ts`). */
    get puedeModificar(): boolean {
        return puedeModificarDesdeDetalle(this.modificar, this.userSvc, 'dotes');
    }

    abrirDetallesDote(id: number): void {
        if (Number(id) > 0)
            this.doteDetallesId.emit(Number(id));
    }

    getModificadoresActivos(): { clave: string, valor: number }[] {
        if (!this.doteData?.Modificadores)
            return [];
        return Object.entries(this.doteData.Modificadores)
            .filter((par): par is [string, number] => typeof par[1] === 'number' && par[1] !== 0
                && par[0] !== 'Pg_por_dg_divisor' && !MODIFICADORES_DE_PUNTOS_PODER.has(par[0]))
            .map(([clave, valor]) => ({ clave, valor }));
    }

    /** `Modificadores.Reduccion_dano` («3/-») y si se suma a la de las clases (`Rd_se_apila`), o `null`. */
    get reduccionDano(): { valor: string; seApila: boolean } | null {
        const valor = this.doteData?.Modificadores?.Reduccion_dano;
        return typeof valor === 'string' && valor.length > 0
            ? { valor, seApila: this.doteData?.Modificadores?.Rd_se_apila === true }
            : null;
    }

    /** Las habilidades que hace de clase o deja a 1 punto, y para qué clases (`textosDeHabilidadesDeClase`). */
    get habilidadesDeClase(): ReturnType<typeof textosDeHabilidadesDeClase> {
        return textosDeHabilidadesDeClase(this.doteData?.Habilidades_de_clase);
    }

    /** Los conjuros que añade a la lista de la clase elegida, por nivel (`conjurosDeListaPorNivel`). */
    conjurosDeLista: ReturnType<typeof conjurosDeListaPorNivel> = [];

    /** Los grados que suma a un especial que se suma entre clases (`Grados_especial`). */
    get gradosEspecial(): { Id_especial: number; Especial: string; Cantidad: number }[] {
        return this.doteData?.Grados_especial ?? [];
    }

    /**
     * Los extras que admite, por tipo. Si se elige de todo su catálogo (`Extras_de_todo_el_catalogo`), el bloque no lista
     * nada (la API solo trae el comodín «Elegir» o «Cualquiera») y lo dice con una nota.
     */
    getExtrasDisponibles(): { nombre: string, items: { Id: number, Nombre: string, Detalle?: string }[], todoElCatalogo: boolean }[] {
        if (!this.doteData?.Extras_disponibles)
            return [];
        const activas = new Set(this.getExtrasSoportadosActivos().map(extra => extra.nombre));
        const armaduras = this.doteData.Extras_disponibles.Armaduras ?? [];
        const todo = this.doteData.Extras_de_todo_el_catalogo;
        const bloque = (nombre: string, items: { Id: number, Nombre: string, Detalle?: string }[], clave: keyof DoteExtrasDeTodoElCatalogo) =>
            ({ nombre, items: todo?.[clave] ? [] : items, todoElCatalogo: !!todo?.[clave] });
        return [
            bloque('Armas', this.doteData.Extras_disponibles.Armas ?? [], 'Armas'),
            bloque('Armaduras', armaduras.filter((item: any) => !item?.Es_escudo), 'Armaduras'),
            bloque('Escudos', armaduras.filter((item: any) => !!item?.Es_escudo), 'Armaduras'),
            bloque('Escuelas', this.doteData.Extras_disponibles.Escuelas ?? [], 'Escuelas'),
            bloque('Habilidades', this.doteData.Extras_disponibles.Habilidades ?? [], 'Habilidades'),
            bloque('Chakras', this.doteData.Extras_disponibles.Chakras ?? [], 'Chakras'),
            bloque('Crisoles de almas', this.doteData.Extras_disponibles.Fusiones ?? [], 'Fusiones'),
            // El material y la energía elegidos (tanda 8g).
            bloque('Materiales', this.doteData.Extras_disponibles.Materiales ?? [], 'Materiales'),
            bloque('Energías', this.doteData.Extras_disponibles.Energias ?? [], 'Energias'),
            bloque('Tipos de dragón', this.doteData.Extras_disponibles.Dragones ?? [], 'Dragones'),
            bloque('Opciones', this.doteData.Extras_disponibles.Opciones ?? [], 'Opciones'),
            // Los de su lista, si es de ellos aunque no se puedan lanzar (Marca del dragón aberrante).
            { nombre: 'Conjuros', items: this.doteData.Conjuro_elegido?.Conjuros ?? [], todoElCatalogo: false },
        ].filter(item => activas.has(item.nombre) && (item.items.length > 0 || item.todoElCatalogo));
    }

    /**
     * La nota de un bloque que se elige de todo su catálogo: las armas, de sus tipos si los tiene (tanda 8s) y, con
     * `Extra_arma_a_distancia`, las armas a distancia o arrojadizas (Desarmar a distancia; tanda 8v). Esa no nombra sus
     * tipos: sencilla, marcial o exótica solo dejan fuera los ataques especiales, como el rayo, que no son armas para
     * quien lee (E2 y E6 de la revisión del máster de la 8v).
     */
    notaDeTodoElCatalogo(nombreBloque: string): string {
        const armas = nombreBloque === 'Armas';
        if (armas && this.doteData?.Extra_arma_a_distancia === true)
            return 'Cualquier arma a distancia o arrojadiza del catálogo.';
        const tipos = armas ? (this.doteData?.Tipos_arma_del_extra ?? []).map((tipo) => tipo.Nombre.toLocaleLowerCase('es')) : [];
        const deTipo = tipos.length > 0 ? ` de tipo ${unirLista(tipos, 'o')}` : '';
        return `Cualquiera del catálogo${deTipo}.`;
    }

    bloqueExtraRequiereCompetencia(nombreBloque: string): boolean {
        if (!this.doteData?.Comp_arma)
            return false;
        return nombreBloque === 'Armas' || nombreBloque === 'Escudos';
    }

    esExtraNavegable(nombreBloque: string): boolean {
        return ['Armas', 'Armaduras', 'Escudos', 'Chakras', 'Crisoles de almas'].includes(nombreBloque);
    }

    abrirDetalleExtra(nombreBloque: string, item: { Id: number, Nombre: string }): void {
        const id = Number(item?.Id ?? 0);
        if (!this.esExtraNavegable(nombreBloque) || !Number.isFinite(id) || id <= 0)
            return;
        if (nombreBloque === 'Armas') {
            this.armaDetallesId.emit(id);
            return;
        }
        if (nombreBloque === 'Chakras') {
            this.chakraDetallesId.emit(id);
            return;
        }
        if (nombreBloque === 'Crisoles de almas') {
            this.fusionDetallesId.emit(id);
            return;
        }
        this.armaduraDetallesId.emit(id);
    }

    getExtrasSoportadosActivos(): { nombre: string, activo: boolean }[] {
        if (!this.doteData?.Extras_soportados)
            return [];
        // La tabla de las familias (`familias-de-extra.ts`), con las armaduras y los escudos detrás de las armas.
        const soportados = this.doteData.Extras_soportados;
        const [armas, ...resto] = FAMILIAS_DE_EXTRA.map((familia) => ({
            // Con `Sin_lanzarlo` no son los suyos, sino los de la lista de la dote.
            nombre: familia.bandera === 'Extra_conjuro' && this.doteData.Conjuro_elegido?.Sin_lanzarlo ? 'Conjuros' : familia.enElDetalle,
            activo: tieneLaFamilia(soportados, familia),
        }));
        return [
            armas,
            { nombre: 'Armaduras', activo: doteSoportaArmaduras(this.doteData) },
            { nombre: 'Escudos', activo: doteSoportaEscudos(this.doteData) },
            ...resto,
        ].filter(extra => extra.activo);
    }

    /** «Armas, Escudos»: los tipos de extra que admite. */
    getTextoExtrasSoportados(): string {
        return this.getExtrasSoportadosActivos().map(extra => extra.nombre).join(', ');
    }

    tieneExtras(): boolean {
        return this.getExtrasSoportadosActivos().length > 0;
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

    getOrigenContexto(): string {
        if (!this.contexto || this.contexto.Entidad !== 'personaje')
            return '';
        return this.contexto.Origen?.trim() ?? '';
    }
}
