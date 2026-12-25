import { Component, EventEmitter, Input, OnChanges, Output } from '@angular/core';
import { EncantamientoDetalle } from 'src/app/interfaces/equipo';
import { ConjuroDeObjeto, lanzadorMinimoDelObjeto, nivelMasBajoDelConjuro, vaEnElObjeto } from 'src/app/services/utils/conjuro-de-objeto';
import { formatoNumero, textoConSigno, textoPrecio } from 'src/app/services/utils/equipo-texto';
import { mejoraValeCon, textoSumaDeLaMejora } from 'src/app/services/utils/mejoras-de-objeto';
import { normalizarTexto, redondearCentesimas, toInt } from 'src/app/services/utils/normalizacion';
import {
    BONIFICADOR_TOTAL_MAXIMO,
    LineaPrecio,
    MEJORA_EPICA_MAXIMA,
    MEJORA_MAXIMA,
    MaterialAplicable,
    POLITICA_TIENDA_LIBRE,
    PiezaTienda,
    PoliticaTienda,
    aptitudesConSuPrevia,
    bonificadorTotal,
    desglosePrecio,
    motivoPiezaNoValida,
    precioEstimado,
    seConfiguraAMedida,
    tieneSuPrevia,
} from 'src/app/services/utils/tienda-equipo';

/**
 * Configurar una pieza de la tienda (lienzo de la creación del 2026-10-26): cuántas, si la lleva puesta, el conjuro de un
 * genérico y, si se hace a medida, material, mejora y aptitudes especiales, con el precio desglosado y el aviso si no
 * llega el dinero (lo que le queda más lo que ya costaba la pieza). Las opciones salen de los datos: los materiales con
 * coste para esta pieza y las aptitudes que se le aplican (los calcula la tienda).
 */
@Component({
    selector: 'app-configurar-pieza',
    templateUrl: './configurar-pieza.component.html',
    styleUrls: ['./configurar-pieza.component.sass'],
    standalone: false
})
export class ConfigurarPiezaComponent implements OnChanges {
    @Input() pieza!: PiezaTienda;
    /** Si es una pieza nueva del catálogo (se añade al guardar) o una del carro (se sustituye). */
    @Input() nueva = false;
    @Input() materiales: MaterialAplicable[] = [];
    @Input() aptitudes: EncantamientoDetalle[] = [];
    /** El dinero que hay para esta pieza: lo que le queda más lo que ya costaba; `null`, sin límite (el botín de una sesión). */
    @Input() disponible: number | null = 0;
    @Input() politica: PoliticaTienda = POLITICA_TIENDA_LIBRE;
    @Input() conjuros: ConjuroDeObjeto[] = [];
    /** Si puede llevar equipo épico: mejora de más de +5, un total de más de +10 y aptitudes épicas. */
    @Input() epico = false;
    @Output() guardar = new EventEmitter<PiezaTienda>();
    @Output() cancelar = new EventEmitter<void>();

    readonly mejoras = Array.from({ length: MEJORA_MAXIMA + 1 }, (_, i) => i);
    readonly textoPrecio = textoPrecio;
    readonly textoConSigno = textoConSigno;
    readonly maximoTotal = BONIFICADOR_TOTAL_MAXIMO;
    readonly mejoraEpicaMaxima = MEJORA_EPICA_MAXIMA;

    borrador!: PiezaTienda;
    desglose: LineaPrecio[] = [];
    precio = 0;
    total = 0;
    /** Las aptitudes que puede llevar ahora: las que piden otra antes salen cuando la pieza ya la lleva. */
    disponibles: EncantamientoDetalle[] = [];
    /** Las mejoras que no son mágicas (la quilla, las púas): no piden un +1. */
    mundanas: EncantamientoDetalle[] = [];
    /** Las que se ponen a este objeto y valen con su conjuro (las gemas de una varita, las del libro de conjuros). */
    delObjeto: EncantamientoDetalle[] = [];
    motivo: string | null = null;
    falta = 0;

    ngOnChanges(): void {
        if (this.pieza)
            this.actualizar({ ...this.pieza, aptitudes: [...this.pieza.aptitudes] });
    }

    get aMedida(): boolean {
        return seConfiguraAMedida(this.borrador.articulo);
    }

    get subtitulo(): string {
        const articulo = this.borrador.articulo;
        const precio = articulo.generico ? `${textoPrecio(articulo.generico.Precio_por_nivel)} × nivel × NL` : textoPrecio(articulo.precio);
        return [articulo.categoria, precio, this.nueva ? 'nueva' : 'la que ya compra'].filter(Boolean).join(' · ');
    }

    /** El nivel más bajo al que se puede poner el conjuro elegido. */
    get nivelMasBajo(): number {
        return this.borrador.conjuro ? nivelMasBajoDelConjuro(this.borrador.conjuro) : 0;
    }

    /** El nivel de lanzador más bajo con el conjuro a ese nivel. */
    get lanzadorMinimo(): number {
        return this.borrador.conjuro ? lanzadorMinimoDelObjeto(this.borrador.conjuro, this.borrador.nivelConjuro ?? 0) : 1;
    }

    get textoBoton(): string {
        if (this.motivo)
            return this.motivo.startsWith('El bonificador total') ? `Pasa de ${textoConSigno(BONIFICADOR_TOTAL_MAXIMO)}` : 'Revisa la pieza';
        if (this.falta > 0)
            return 'No te llega el dinero';
        return `${this.nueva ? 'Añadir' : 'Guardar'} la pieza · ${textoPrecio(this.precio)}`;
    }

    get puedeGuardar(): boolean {
        return !this.motivo && this.falta <= 0;
    }

    /** Lo que cuesta un material para esta pieza, en corto: «+3.000 po», «×2 · encantarla, +2.000 po», «+10 po/lb». */
    textoCosteMaterial(item: MaterialAplicable): string {
        const coste = item.coste;
        const partes = [
            coste.Multiplicador_precio && coste.Multiplicador_precio !== 1 ? `×${formatoNumero(coste.Multiplicador_precio)}` : '',
            coste.Coste ? `+${textoPrecio(coste.Coste)}` : '',
            coste.Coste_por_libra ? `+${textoPrecio(coste.Coste_por_libra)}/lb` : '',
            coste.Coste_encantar ? `encantarla, +${textoPrecio(coste.Coste_encantar)}` : '',
        ].filter(Boolean);
        return partes.join(' · ') || '—';
    }

    notaMaterial(item: MaterialAplicable): string {
        return item.material.Cuenta_como_gran_calidad ? 'ya de gran calidad' : (item.coste.Aplicacion?.Nombre ?? '');
    }

    textoCosteAptitud(aptitud: EncantamientoDetalle): string {
        return aptitud.Modificador > 0 ? textoConSigno(aptitud.Modificador) : textoPrecio(aptitud.Coste);
    }

    esMaterial(item: MaterialAplicable | null): boolean {
        return (this.borrador.material?.Id ?? null) === (item?.material.Id ?? null);
    }

    tieneAptitud(aptitud: EncantamientoDetalle): boolean {
        return this.borrador.aptitudes.some((a) => a.Id === aptitud.Id);
    }

    elegirMaterial(item: MaterialAplicable | null): void {
        this.actualizar({ ...this.borrador, material: item?.material ?? null, costeMaterial: item?.coste ?? null });
    }

    elegirMejora(mejora: number): void {
        // Sin mejora, las aptitudes no se pueden poner (Guía del DM): se quitan. Lo que no es mágico se queda.
        this.actualizar({ ...this.borrador, bonificadorMejora: mejora,
            aptitudes: mejora > 0 ? this.borrador.aptitudes : this.borrador.aptitudes.filter((aptitud) => aptitud.Mundana) });
    }

    /** La mejora escrita por un personaje épico, de 0 al tope de la API. */
    mejoraEscrita(valor: unknown): number {
        return Math.min(MEJORA_EPICA_MAXIMA, this.numero(valor, 0));
    }

    readonly textoSumaDeLaMejora = textoSumaDeLaMejora;

    /** Pone o quita una mejora del objeto; una que sea única sustituye a la que hubiera. */
    alternarMejoraDeObjeto(mejora: EncantamientoDetalle): void {
        const quedan = this.borrador.aptitudes.filter((puesta) => puesta.Id !== mejora.Id
            && !(mejora.Mejora_de_objeto?.Unica && puesta.Mejora_de_objeto?.Unica));
        this.cambiar({ aptitudes: this.tieneAptitud(mejora) ? quedan : [...quedan, mejora] });
    }

    alternarAptitud(aptitud: EncantamientoDetalle): void {
        if (this.borrador.bonificadorMejora < 1 && !aptitud.Mundana)
            return;
        const aptitudes = this.tieneAptitud(aptitud)
            ? aptitudesConSuPrevia(this.borrador.aptitudes.filter((a) => a.Id !== aptitud.Id))
            : [...this.borrador.aptitudes, aptitud];
        this.actualizar({ ...this.borrador, aptitudes });
    }

    cambiar(cambios: Partial<PiezaTienda>): void {
        this.actualizar({ ...this.borrador, ...cambios });
    }

    /** Lo escrito en un campo numérico, entero y como poco `minimo`. */
    numero(valor: unknown, minimo: number): number {
        return Math.max(minimo, toInt(valor, minimo));
    }

    /**
     * Las cargas escritas de un objeto que las gasta, de 1 a las suyas; con todas, `null`: se compra nuevo, a su precio.
     * Gastado, cuesta en proporción (Guía del DM, pág. 199).
     */
    cargasEscritas(valor: unknown, maximo: number): number | null {
        const cargas = Math.min(maximo, this.numero(valor, 1));
        return cargas >= maximo ? null : cargas;
    }

    /** Los conjuros que encajan con lo escrito en el campo del conjuro de un genérico. */
    conjurosPara(texto: string): ConjuroDeObjeto[] {
        const buscado = normalizarTexto(texto, true);
        if (buscado.length < 2)
            return [];
        const { psionico, generico } = this.borrador.articulo;
        return this.conjuros.filter((conjuro) => vaEnElObjeto(conjuro, psionico, generico?.Nivel_maximo ?? null)
            && normalizarTexto(conjuro.Nombre, true).includes(buscado)).slice(0, 30);
    }

    elegirConjuro(nombre: string): void {
        const conjuro = this.conjuros.find((c) => c.Nombre === nombre);
        this.ponerConjuro(conjuro, nombre);
    }

    escribirConjuro(texto: string): void {
        const conjuro = this.conjuros.find((c) => normalizarTexto(c.Nombre) === normalizarTexto(texto));
        this.ponerConjuro(conjuro, texto);
    }

    /** El nivel del conjuro, con el nivel de lanzador más bajo con el que se puede crear el objeto a ese nivel. */
    ponerNivelDelConjuro(nivelConjuro: number): void {
        const { conjuro, nivelLanzador } = this.borrador;
        this.cambiar({ nivelConjuro, nivelLanzador: conjuro ? lanzadorMinimoDelObjeto(conjuro, nivelConjuro) : nivelLanzador });
    }

    /**
     * El conjuro del objeto, a su nivel más bajo y con el nivel de lanzador más bajo; las mejoras que no valen con él (una
     * gema de otra escuela) se quitan.
     */
    private ponerConjuro(conjuro: ConjuroDeObjeto | undefined, nombre: string): void {
        const nivelConjuro = conjuro ? nivelMasBajoDelConjuro(conjuro) : this.borrador.nivelConjuro;
        this.cambiar({
            nivelConjuro, nivelLanzador: conjuro ? lanzadorMinimoDelObjeto(conjuro, nivelConjuro ?? 0) : this.borrador.nivelLanzador,
            idConjuro: conjuro?.Id ?? null, nombreConjuro: nombre, conjuro: conjuro ?? null,
            aptitudes: this.borrador.aptitudes.filter((mejora) => mejoraValeCon(mejora.Mejora_de_objeto, conjuro ?? null)),
        });
    }

    onGuardar(): void {
        if (this.puedeGuardar)
            this.guardar.emit(this.borrador);
    }

    private actualizar(borrador: PiezaTienda): void {
        this.borrador = borrador;
        this.desglose = desglosePrecio(borrador);
        this.precio = precioEstimado(borrador);
        this.total = bonificadorTotal(borrador);
        this.disponibles = this.aptitudes.filter((aptitud) => !aptitud.Mundana && tieneSuPrevia(aptitud, borrador.aptitudes));
        this.mundanas = this.aptitudes.filter((aptitud) => aptitud.Mundana);
        this.delObjeto = borrador.articulo.tipo === 'objeto'
            ? this.aptitudes.filter((mejora) => mejoraValeCon(mejora.Mejora_de_objeto, borrador.conjuro)) : [];
        this.motivo = motivoPiezaNoValida(borrador, this.politica, this.epico);
        this.falta = this.disponible === null ? 0 : Math.max(0, redondearCentesimas(this.precio - this.disponible));
    }
}
