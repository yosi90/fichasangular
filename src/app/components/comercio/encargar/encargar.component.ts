import { Component, Input, OnChanges, ViewContainerRef } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { firstValueFrom, take } from 'rxjs';
import { CatalogoBuscadorComponent, OpcionCatalogo, opcionesDeCatalogo } from 'src/app/components/shared/catalogo-buscador/catalogo-buscador.component';
import {
    ConsultaConjuro, ConsultaEncargo, Encargo, MotivoComercio, OpcionEncargo, PedidoEncargo, QuienHace, RequisitoEncargo,
} from 'src/app/interfaces/comercio';
import { EncantamientoDetalle } from 'src/app/interfaces/equipo';
import { PersonajeCompraPiezaDto, PersonajeEquipoPiezaDto } from 'src/app/interfaces/personajes-api';
import { EquipoService } from 'src/app/services/equipo.service';
import {
    loPermiteTodo, nombreDePieza, textoCuandoSeRecoge, textoDias, textoEntrega, textoMotivos, textoQuienLoHace,
} from 'src/app/services/utils/comercio-texto';
import { textoConSigno, textoCosteAptitud, textoPrecio } from 'src/app/services/utils/equipo-texto';
import { MarcaManualPipe } from 'src/app/components/shared/listado-nombre/marca-manual.pipe';
import { mensajeDeError } from 'src/app/services/utils/error-api';
import { ManualesDeLaCampana } from 'src/app/services/utils/manuales-campana';
import { esEpico } from 'src/app/services/utils/niveles-epicos';
import { normalizarTexto, redondearCentesimas, toInt } from 'src/app/services/utils/normalizacion';
import { AlDejarDeEscribir } from 'src/app/services/utils/teclado';
import { formatoPx } from 'src/app/services/utils/sesiones-texto';
import {
    ArticuloTienda, BONIFICADOR_TOTAL_MAXIMO, MEJORA_EPICA_MAXIMA, MEJORA_MAXIMA, PiezaTienda, aptitudesAplicables, aptitudesConSuPrevia,
    bonificadorTotal, costeDeAptitud, piezaSuelta, tieneSuPrevia,
} from 'src/app/services/utils/tienda-equipo';
import { elegirPieza } from '../elegir-pieza';
import type { TiendaDeSesion } from '../tienda-de-sesion';

export type QueEncarga = 'nueva' | 'mejora' | 'conjuro';

/** Las aptitudes que se ven antes de «Ver todas las que admite»: las más baratas del manual básico, que son las que casi todos buscan. */
const APTITUDES_A_LA_VISTA = 12;
const MANUAL_BASICO = 'Guía del Dungeon Master';
/** Los motivos de «la hace él» que ya salen en la lista de lo que pide. */
const EN_LO_QUE_PIDE: ReadonlySet<string> = new Set(['sin_dote', 'sin_nivel', 'sin_conjuro', 'dinero_insuficiente', 'experiencia_insuficiente']);

/**
 * «Encargar» (lienzo «Rol: tiendas por población», «Encargar» y «Encargar, los estados»): una pieza nueva, la mejora de una
 * suya o que le lancen un conjuro. Las dos maneras de tener la pieza (se la hacen o la hace él), con lo que cuesta cada una,
 * cuándo está y, si no se puede, por qué, son de la API (`encargos/consulta`). Arriba, los encargos que tiene en curso.
 */
@Component({
    selector: 'app-encargar',
    templateUrl: './encargar.component.html',
    styleUrls: ['./encargar.component.sass'],
    imports: [FormsModule, MatButtonModule, MatIconModule, CatalogoBuscadorComponent, MarcaManualPipe],
})
export class EncargarComponent implements OnChanges {
    @Input({ required: true }) tienda!: TiendaDeSesion;
    @Input() revision = 0;

    readonly textoPrecio = textoPrecio;
    readonly textoConSigno = textoConSigno;
    readonly textoDias = textoDias;
    readonly textoEntrega = textoEntrega;
    readonly textoCosteAptitud = textoCosteAptitud;
    readonly textoMotivos = textoMotivos;
    readonly formatoPx = formatoPx;
    readonly cuando = textoCuandoSeRecoge;
    readonly nombreDePieza = nombreDePieza;
    readonly maximoTotal = BONIFICADOR_TOTAL_MAXIMO;

    que: QueEncarga = 'nueva';
    /** La pieza nueva, elegida en el catálogo. */
    nueva: PiezaTienda | null = null;
    // De la mejora: cuál, hasta cuánto, con qué aptitudes nuevas, en qué objeto se convierte y cuántas del montón.
    idPieza: number | null = null;
    mejora = 0;
    aptitudes: EncantamientoDetalle[] = [];
    objeto: PiezaTienda | null = null;
    cantidad = 1;
    busqueda = '';
    verTodas = false;

    consulta: ConsultaEncargo | null = null;
    quien: QuienHace = 'poblacion';
    /** Quien apunta confirma lo que pide el catálogo y no se puede comprobar. */
    cumpleCondicion = false;

    opcionesConjuros: OpcionCatalogo[] = [];
    idConjuro: number | null = null;
    nivelLanzador: number | null = null;
    conjuro: ConsultaConjuro | null = null;

    cargando = false;
    error = '';
    /** Por qué no se puede ni preguntar (la pieza no es de gran calidad…): repetirlo no sirve. */
    rechazo = '';
    errorAlGuardar = '';
    cargandoAptitudes = true;
    private articulos: ArticuloTienda[] = [];
    private catalogoAptitudes: EncantamientoDetalle[] = [];
    private peticion = 0;
    private readonly alParar = new AlDejarDeEscribir();

    constructor(private equipo: EquipoService, private sitio: ViewContainerRef) { }

    ngOnChanges(): void {
        if (this.que === 'conjuro' && !this.tienda.poblacion)
            this.elegirQue('nueva');
        else
            void this.preguntar();
    }

    // Lo que tiene

    /** Las suyas que se pueden mejorar: las que nadie está mejorando ya. */
    get suyas(): PersonajeEquipoPiezaDto[] {
        return (this.tienda.datos.pj()?.Equipo ?? []).filter((pieza) => pieza.id > 0 && !pieza.encargo && !!pieza.elemento);
    }

    get suya(): PersonajeEquipoPiezaDto | null {
        return this.suyas.find((pieza) => pieza.id === toInt(this.idPieza)) ?? null;
    }

    quienLoHace(encargo: Encargo): string {
        return textoQuienLoHace(encargo, this.tienda.nombre);
    }

    /** El máster lo recoge desde donde quiera y antes de tiempo. */
    puedeRecoger(encargo: Encargo): boolean {
        return encargo.listo || this.tienda.datos.esMaster;
    }

    async recoger(encargo: Encargo): Promise<void> {
        const aqui = this.tienda.poblacion;
        const enSuSitio = encargo.idPoblacion === null || (!!aqui?.grupo && encargo.idPoblacion === aqui.id);
        const permitir = this.tienda.datos.esMaster && !(encargo.listo && enSuSitio);
        this.errorAlGuardar = '';
        const resultado = await this.tienda.apuntar(
            { tipo: 'encargo_recogido', idEncargo: encargo.id, ...(permitir ? { permitir } : {}) }, `Recogido: ${encargo.nombre}.`);
        this.errorAlGuardar = resultado.error;
    }

    // Lo que pide

    elegirQue(que: QueEncarga): void {
        this.que = que;
        this.limpiar();
        void this.preguntar();
        void this.leerCatalogo();
    }

    async elegirNueva(): Promise<void> {
        const pieza = await this.delCatalogo('La pieza que encarga');
        if (!pieza)
            return;
        this.nueva = pieza;
        void this.preguntar();
    }

    elegirSuya(id: number | null): void {
        this.limpiar();
        this.idPieza = id;
        this.mejora = this.suya?.bonificadorMejora ?? 0;
        this.cantidad = Math.max(1, this.suya?.cantidad ?? 1);
        void this.preguntar();
    }

    /** Un objeto se convierte en otro o se le añade el poder de otro: se elige cuál. */
    async elegirObjeto(): Promise<void> {
        const pieza = await this.delCatalogo('El objeto en que se convierte o cuyo poder se le añade');
        if (!pieza)
            return;
        this.objeto = pieza;
        void this.preguntar();
    }

    /** Las mejoras de un arma o una armadura: hasta +5 o, si es épico, más. */
    get mejoras(): number[] {
        const actual = this.suya?.bonificadorMejora ?? 0;
        const hasta = this.epico ? Math.min(MEJORA_EPICA_MAXIMA, Math.max(actual, MEJORA_MAXIMA) + 5) : MEJORA_MAXIMA;
        return Array.from({ length: hasta }, (_, indice) => indice + 1);
    }

    elegirMejora(mejora: number): void {
        this.mejora = mejora;
        void this.preguntar();
    }

    /** Los manuales de los que puede salir lo que se le pone. */
    get manuales(): ManualesDeLaCampana | null {
        return this.tienda.datos.politica.manuales ?? null;
    }

    /** Las que admite y no lleva ya; las que piden otra antes salen cuando la lleva. */
    get admite(): EncantamientoDetalle[] {
        const suya = this.suya;
        const articulo = suya && this.articulos.find((a) => a.tipo === suya.tipo && a.id === suya.elemento?.id);
        if (!suya || !articulo)
            return [];
        const puestas = this.puestas;
        const buscado = normalizarTexto(this.busqueda, true);
        const manuales = this.manuales;
        return aptitudesAplicables(articulo, manuales?.ofrecidos(this.catalogoAptitudes) ?? this.catalogoAptitudes, this.epico)
            .filter((aptitud) => !suya.encantamientos.some((puesta) => puesta.id === aptitud.Id) && tieneSuPrevia(aptitud, puestas)
                && (!buscado || normalizarTexto(aptitud.Nombre, true).includes(buscado)));
    }

    get aLaVista(): EncantamientoDetalle[] {
        const admite = this.admite;
        if (this.verTodas || this.busqueda.trim())
            return admite;
        const basicas = admite.filter((aptitud) => aptitud.Manual?.Nombre === MANUAL_BASICO);
        const tipo = this.suya?.tipo ?? 'arma';
        const primeras = new Set([...(basicas.length > 0 ? basicas : admite)].sort((a, b) => costeDeAptitud(a, tipo) - costeDeAptitud(b, tipo)).slice(0, APTITUDES_A_LA_VISTA));
        return admite.filter((aptitud) => primeras.has(aptitud) || this.tieneAptitud(aptitud));
    }

    get total(): number {
        return bonificadorTotal({ bonificadorMejora: this.mejora, aptitudes: this.puestas });
    }

    tieneAptitud(aptitud: EncantamientoDetalle): boolean {
        return this.aptitudes.some((elegida) => elegida.Id === aptitud.Id);
    }

    alternarAptitud(aptitud: EncantamientoDetalle): void {
        if (this.tieneAptitud(aptitud)) {
            const deLaPieza = this.deLaPieza;
            this.aptitudes = aptitudesConSuPrevia([...deLaPieza, ...this.aptitudes.filter((elegida) => elegida.Id !== aptitud.Id)])
                .filter((elegida) => !deLaPieza.includes(elegida));
        } else {
            this.aptitudes = [...this.aptitudes, aptitud];
        }
        void this.preguntar();
    }

    cambiarCantidad(valor: number | null): void {
        this.cantidad = Math.max(1, Math.min(toInt(valor, 1), this.suya?.cantidad ?? 1));
        this.preguntarAlParar();
    }

    elegirConjuro(id: number): void {
        this.idConjuro = id;
        this.nivelLanzador = null;
        void this.preguntar();
    }

    cambiarNivelLanzador(valor: number | null): void {
        this.nivelLanzador = toInt(valor) > 0 ? toInt(valor) : null;
        this.preguntarAlParar();
    }

    // Lo que dice la API

    get opcion(): OpcionEncargo | null {
        return this.quien === 'poblacion' ? this.consulta?.poblacion ?? null : this.consulta?.personaje ?? null;
    }

    /** Lo que pide el catálogo y la API no puede comprobar; solo cuenta si la hace él. */
    get aComprobar(): string | null {
        return this.quien === 'personaje' ? this.consulta?.personaje.aComprobar ?? null : null;
    }

    /** Lo confirma el máster; sin campaña, quien lleva el personaje. */
    get puedeConfirmar(): boolean {
        return this.tienda.datos.esMaster || !this.tienda.datos.idCampana;
    }

    /** Por qué no se puede; si la hace él, sin lo que ya dice la lista de lo que pide. */
    get motivos(): string {
        return textoMotivos((this.opcion?.motivos ?? []).filter(({ codigo }) => this.quien === 'poblacion' || !EN_LO_QUE_PIDE.has(codigo)));
    }

    get falta(): string {
        const faltan = this.consulta?.personaje.requisitos.filter((requisito) => !requisito.cumple && !requisito.conAyuda).length ?? 0;
        return faltan < 1 ? '' : faltan === 1 ? 'Le falta un requisito' : `Le faltan ${faltan} requisitos`;
    }

    /** «Tiene 10.080 y no puede bajar de 10.000», «Tiene 5», «Se lo ponen en la población». */
    detalle(requisito: RequisitoEncargo): string {
        if (requisito.conAyuda)
            return 'Se lo ponen en la población';
        if (!requisito.tiene || (requisito.cumple && requisito.que !== 'px'))
            return '';
        const tiene = `Tiene ${formatoPx(Number(requisito.tiene))}`;
        return requisito.noBajaDe !== null && !requisito.cumple ? `${tiene} y no puede bajar de ${formatoPx(requisito.noBajaDe)}` : tiene;
    }

    get queda(): number {
        const cuesta = this.que === 'conjuro' ? this.conjuro?.precio ?? 0 : this.opcion?.po ?? 0;
        return redondearCentesimas(this.tienda.saldo - cuesta);
    }

    /** Si el máster puede permitir todo lo que lo impide. */
    permite(motivos: readonly MotivoComercio[]): boolean {
        return this.tienda.datos.esMaster && loPermiteTodo(motivos);
    }

    get puedeEncargar(): boolean {
        const opcion = this.opcion;
        return !!opcion && !this.cargando && (opcion.puede || this.permite(opcion.motivos))
            && (!this.aComprobar || (this.puedeConfirmar && this.cumpleCondicion));
    }

    get textoEncargar(): string {
        const verbo = this.quien === 'poblacion' ? 'Encargar' : 'Hacerla';
        return this.opcion && !this.opcion.puede && this.permite(this.opcion.motivos) ? `Permitirlo y ${verbo.toLowerCase()}` : verbo;
    }

    get puedePagarConjuro(): boolean {
        return !!this.conjuro && !this.cargando && (this.conjuro.puede || this.permite(this.conjuro.motivos));
    }

    async encargar(): Promise<void> {
        const pedido = this.pedido();
        const opcion = this.opcion;
        if (!pedido || !opcion || !this.puedeEncargar || this.tienda.guardando)
            return;
        this.errorAlGuardar = '';
        const resultado = await this.tienda.apuntar({
            tipo: 'encargo', quien: this.quien, ...pedido,
            ...(opcion.puede ? {} : { permitir: true }),
            ...(this.aComprobar ? { cumpleCondicion: true } : {}),
        }, `${this.consulta?.nombre ?? ''}: ${opcion.dias > 0 ? `se recoge desde el día ${opcion.diaEntrega}` : 'ya se puede recoger'}.`);
        this.trasGuardar(resultado.hecho, resultado.error);
    }

    async pagarConjuro(): Promise<void> {
        const poblacion = this.tienda.poblacion;
        const conjuro = this.conjuro;
        if (!poblacion || !conjuro || !this.idConjuro || !this.puedePagarConjuro || this.tienda.guardando)
            return;
        this.errorAlGuardar = '';
        const resultado = await this.tienda.apuntar({
            tipo: 'conjuro_lanzado', idPoblacion: poblacion.id, idConjuro: this.idConjuro,
            ...(this.nivelLanzador ? { nivelLanzador: this.nivelLanzador } : {}), ...(conjuro.puede ? {} : { permitir: true }),
        }, `Le han lanzado ${conjuro.nombre}.`);
        this.trasGuardar(resultado.hecho, resultado.error);
    }

    reintentar(): void {
        void this.preguntar();
        void this.leerCatalogo();
    }

    async preguntar(): Promise<void> {
        const peticion = ++this.peticion;
        const pedido = this.que === 'conjuro' ? null : this.pedido();
        const idPoblacion = this.tienda.poblacion?.id;
        this.error = '';
        this.rechazo = '';
        if (!pedido && !(this.que === 'conjuro' && this.idConjuro && idPoblacion)) {
            this.consulta = null;
            this.conjuro = null;
            this.cargando = false;
            return;
        }
        this.cargando = true;
        try {
            if (pedido) {
                const consulta = await this.tienda.comercio.consultarEncargo(this.tienda.idPersonaje, pedido);
                if (peticion === this.peticion)
                    this.ponerConsulta(consulta);
            } else {
                const conjuro = await this.tienda.comercio.conjuro(this.tienda.datos.idCampana!, idPoblacion!, this.idConjuro!, this.nivelLanzador);
                if (peticion === this.peticion)
                    this.conjuro = conjuro;
            }
        } catch (error: any) {
            if (peticion !== this.peticion)
                return;
            this.consulta = null;
            this.conjuro = null;
            const mensaje = mensajeDeError(error, 'No se ha podido preguntar.');
            if ([400, 409].includes(error?.status))
                this.rechazo = mensaje;
            else
                this.error = mensaje;
        } finally {
            if (peticion === this.peticion)
                this.cargando = false;
        }
    }

    private ponerConsulta(consulta: ConsultaEncargo): void {
        const antes = this.consulta;
        this.consulta = consulta;
        if (!consulta.poblacion)
            this.quien = 'personaje';
        else if (!antes?.poblacion)
            this.quien = !consulta.poblacion.puede && consulta.personaje.puede ? 'personaje' : 'poblacion';
    }

    private trasGuardar(hecho: boolean, error: string): void {
        if (hecho) {
            this.limpiar();
            void this.preguntar();
        }
        this.errorAlGuardar = error;
    }

    private preguntarAlParar(): void {
        this.alParar.esperar(() => void this.preguntar());
    }

    /** Lo que se pregunta y se encarga; `null` si falta elegir algo. En una mejora, solo lo que cambia. */
    private pedido(): PedidoEncargo | null {
        const lugar = this.tienda.poblacion ? { idPoblacion: this.tienda.poblacion.id } : {};
        if (this.que === 'nueva') {
            if (!this.nueva)
                return null;
            // Cuántas son va aparte, y ponérsela es cosa de cuando la recoja.
            const { cantidad: unidades, ...pieza } = piezaSuelta(this.nueva);
            const cantidad = toInt(unidades, 1);
            return { pieza, ...(cantidad > 1 ? { cantidad } : {}), ...lugar };
        }
        const suya = this.suya;
        if (!suya)
            return null;
        const cuantas = suya.cantidad > 1 ? { cantidad: this.cantidad } : {};
        if (suya.tipo === 'objeto')
            return this.objeto ? { idPersonajeEquipo: suya.id, pieza: { id: this.objeto.articulo.id }, ...cuantas, ...lugar } : null;
        const pieza: Partial<PersonajeCompraPiezaDto> = {
            ...(this.mejora > suya.bonificadorMejora ? { bonificadorMejora: this.mejora } : {}),
            ...(this.aptitudes.length > 0 ? { encantamientos: this.aptitudes.map((aptitud) => ({ id: aptitud.Id, cabeza: 1 })) } : {}),
        };
        return Object.keys(pieza).length > 0 ? { idPersonajeEquipo: suya.id, pieza, ...cuantas, ...lugar } : null;
    }

    private get epico(): boolean {
        return esEpico(this.tienda.datos.pj()?.NEP);
    }

    private get deLaPieza(): EncantamientoDetalle[] {
        const ids = new Set((this.suya?.encantamientos ?? []).map((puesta) => puesta.id));
        return this.catalogoAptitudes.filter((aptitud) => ids.has(aptitud.Id));
    }

    private get puestas(): EncantamientoDetalle[] {
        return [...this.deLaPieza, ...this.aptitudes];
    }

    /** Lo que se elige de una lista: los conjuros o, al mejorar, las aptitudes que admite cada pieza. */
    private async leerCatalogo(): Promise<void> {
        const { que } = this;
        try {
            if (que === 'conjuro' && this.opcionesConjuros.length < 1)
                this.opcionesConjuros = opcionesDeCatalogo(await this.tienda.catalogo.conjuros());
            if (que === 'mejora' && this.cargandoAptitudes) {
                [this.articulos, this.catalogoAptitudes] = await Promise.all([
                    this.tienda.catalogo.articulos(), firstValueFrom(this.equipo.getEncantamientos().pipe(take(1))),
                ]);
                this.cargandoAptitudes = false;
            }
        } catch {
            if (que === this.que)
                this.error = `No se han podido leer ${que === 'conjuro' ? 'los conjuros' : 'las aptitudes'}.`;
        }
    }

    private delCatalogo(titulo: string): Promise<PiezaTienda | null> {
        const { politica, soloOficial } = this.tienda.datos;
        return elegirPieza(this.sitio, this.tienda.catalogo, { titulo, politica, soloOficial, epico: this.epico });
    }

    private limpiar(): void {
        this.nueva = null;
        this.idPieza = null;
        this.mejora = 0;
        this.aptitudes = [];
        this.objeto = null;
        this.cantidad = 1;
        this.busqueda = '';
        this.verTodas = false;
        this.consulta = null;
        this.cumpleCondicion = false;
        this.idConjuro = null;
        this.nivelLanzador = null;
        this.conjuro = null;
        this.error = '';
        this.errorAlGuardar = '';
    }
}
