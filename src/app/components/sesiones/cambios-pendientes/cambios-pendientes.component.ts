import { Component, EventEmitter, Input, OnChanges, OnDestroy, OnInit, Output, SimpleChanges, ViewContainerRef } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Subscription } from 'rxjs';
import Swal from 'sweetalert2';
import { elegirPieza } from 'src/app/components/comercio/elegir-pieza';
import { CambioPendiente, ConjuroVueltaALaVida, CuerpoDeLaPartida, PLAZO_DEL_RESTABLECIMIENTO } from 'src/app/interfaces/sesiones';
import { CatalogoTiendaService } from 'src/app/services/catalogo-tienda.service';
import { conceptoDeLaVuelta, SesionesService } from 'src/app/services/sesiones.service';
import { SubidaNivelPuertaService } from 'src/app/services/subida-nivel-puerta.service';
import { mensajeDeError } from 'src/app/services/utils/error-api';
import { textoPrecio } from 'src/app/services/utils/equipo-texto';
import { vuelveEnUnCuerpo } from 'src/app/services/utils/sesiones-texto';
import { piezaSuelta, POLITICA_TIENDA_LIBRE } from 'src/app/services/utils/tienda-equipo';
import type { EspeciePedida } from '../cambiar-de-especie/cambiar-de-especie.component';
import { preguntarConcepto } from '../preguntar-concepto';

/** Con qué conjuro vuelve a la vida (0, por elegir), qué lo causó y, si ya ha vuelto jugando, con qué cuerpo. */
export interface VueltaPedida {
    idConjuro: number;
    causa: string | null;
    cuerpo?: CuerpoDeLaPartida | null;
}

/** La licantropía que le contagiaron jugando: la única plantilla que se le puede quitar. */
export interface PlantillaQuitable {
    id: number;
    nombre: string;
}

/**
 * Lo que le ha pasado jugando y le cambia la ficha para siempre (contrato: `personajes.md`, «Cambios pendientes de la
 * ficha»): quien decide, el máster o el dueño sin máster, lo acepta o lo descarta. Poner la plantilla, o la raza mutada de
 * quien se levanta como muerto viviente, abre su vía con ella la primera; quitarla, subir una característica, perder el nivel de haber vuelto a la vida o recuperar uno consumido lo hace la API. El objeto sin magia que pide con un deseo lo elige quien acepta, del catálogo. De quien deja de ser un
 * personaje no hay nada que poner: basta con darse por enterado. También cura, sin que nadie lo haya pedido, la licantropía.
 */
@Component({
    selector: 'app-cambios-pendientes',
    templateUrl: './cambios-pendientes.component.html',
    styleUrls: ['../historial-sesiones/historial-sesiones.component.sass', './cambios-pendientes.component.sass'],
    imports: [MatButtonModule, MatIconModule, MatTooltipModule],
})
export class CambiosPendientesComponent implements OnInit, OnChanges, OnDestroy {
    @Input({ required: true }) idPersonaje = 0;
    /** La versión de la sesión de juego abierta, donde queda el cambio; sin ella, no se puede aceptar. */
    @Input() version: string | null = null;
    @Input() plantillas: PlantillaQuitable[] = [];
    /** Ha vuelto en otro cuerpo: el historial abre «Volver a la vida» con ese conjuro. */
    @Output() readonly otroCuerpo = new EventEmitter<VueltaPedida>();
    /** Ha recuperado el cuerpo de su raza, y qué lo causó: lo hace el historial, con su «Recuperar su cuerpo». */
    @Output() readonly suCuerpo = new EventEmitter<string | null>();

    /** Cambia de especie: el historial abre «Cambiar de especie» con esa forma y esa raza. */
    @Output() readonly especie = new EventEmitter<EspeciePedida>();

    cambios: CambioPendiente[] = [];
    error = '';
    ocupado = false;

    private conjuros: ConjuroVueltaALaVida[] = [];
    private hechasSub?: Subscription;

    constructor(private sesionesSvc: SesionesService, private puerta: SubidaNivelPuertaService, private catalogo: CatalogoTiendaService, private capa: ViewContainerRef) { }

    ngOnInit(): void {
        // Aceptado desde su pestaña, deja de estar pendiente.
        this.hechasSub = this.puerta.subidasHechas$.subscribe((id) => {
            if (id === this.idPersonaje)
                void this.cargar();
        });
    }

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['idPersonaje'])
            void this.cargar();
    }

    ngOnDestroy(): void {
        this.hechasSub?.unsubscribe();
    }

    async cargar(): Promise<void> {
        const id = this.idPersonaje;
        try {
            const cambios = await this.sesionesSvc.cambiosPendientes(id);
            if (this.conjuros.length < 1 && cambios.some((c) => c.que === 'vuelve_a_la_vida'))
                this.conjuros = await this.sesionesSvc.conjurosQueDevuelvenLaVida();
            if (id === this.idPersonaje)
                this.cambios = cambios;
        } catch (error: any) {
            this.error = mensajeDeError(error, 'No se han podido cargar los cambios pendientes.');
        }
    }

    async aceptar(cambio: CambioPendiente): Promise<void> {
        // El botón sigue respondiendo apagado, para que se lea por qué (`disabledInteractive`).
        if (this.porQueNo(cambio) || !this.version)
            return;
        if (cambio.que === 'recupera_cuerpo')
            return this.suCuerpo.emit(cambio.causa);
        if (cambio.que === 'recibe_objeto')
            return this.darElObjeto(cambio, this.version);
        if (!cambio.en)
            return;
        if (cambio.que === 'adquiere_plantilla')
            this.puerta.solicitar(this.idPersonaje, 'plantilla', { plantilla: cambio.en.id });
        else if (cambio.que === 'adquiere_raza')
            this.puerta.solicitar(this.idPersonaje, 'mutacion', { raza: cambio.en.id });
        else if (cambio.que === 'sube_caracteristica')
            await this.subir(cambio, this.version);
        else if (cambio.que === 'cambia_de_especie')
            this.especie.emit({ via: cambio.via ?? null, raza: cambio.en, causa: cambio.causa });
        else if (this.enOtroCuerpo(cambio))
            this.otroCuerpo.emit({ idConjuro: cambio.en.id, causa: cambio.causa, cuerpo: cambio.cuerpo });
        else if (cambio.que === 'vuelve_a_la_vida')
            await this.quitarElNivel(cambio.en.nombre, cambio.causa, this.version);
        else if (cambio.que === 'recupera_nivel')
            await this.devolverElNivel(cambio.en.nombre, this.version);
        else if (cambio.que === 'pierde_plantilla')
            await this.quitar(cambio.en, cambio.causa);
    }

    /** Por qué no se puede aceptar todavía; vacío si se puede. */
    porQueNo(cambio: CambioPendiente): string {
        if (!this.version)
            return 'Abre antes una sesión: el cambio queda en ella';
        // Con el mismo conjuro, la API acepta siempre el más viejo, y le daría el cuerpo de ese.
        return cambio.cuerpo && this.cambios.find((c) => c.cuerpo && c.en?.id === cambio.en?.id) !== cambio ? 'Acepta antes la otra vuelta a la vida con ese conjuro' : '';
    }

    /** Lo que dice el botón de aceptarlo; nada si no hay nada que poner en la ficha. */
    queHace(cambio: CambioPendiente): string {
        switch (cambio.que) {
            case 'adquiere_plantilla': return 'Poner la plantilla';
            case 'adquiere_raza': return 'Convertirlo';
            case 'pierde_plantilla': return 'Quitar la plantilla';
            case 'sube_caracteristica': return 'Subir la característica';
            case 'vuelve_a_la_vida': return this.enOtroCuerpo(cambio) ? 'Darle su nuevo cuerpo' : 'Quitarle el nivel';
            case 'recupera_nivel': return 'Restablecer el nivel';
            case 'recibe_objeto': return 'Elegir el objeto';
            case 'recupera_cuerpo': return 'Devolverle su cuerpo';
            case 'cambia_de_especie': return 'Cambiar de especie';
            default: return '';
        }
    }

    private enOtroCuerpo(cambio: CambioPendiente): boolean {
        return cambio.que === 'vuelve_a_la_vida' && !!(cambio.cuerpo ?? this.conjuros.find((c) => c.id === cambio.en?.id)?.cuerpo);
    }

    /** De qué trata, en una línea: «Fuerza +2», «Vuelve en un cuerpo de orco (96)», la plantilla, la raza o la criatura. */
    titulo(cambio: CambioPendiente): string {
        if (cambio.que === 'recibe_objeto')
            return `Un objeto${cambio.conMagia ? ', que puede ser mágico' : ' sin magia'}, de hasta ${textoPrecio(cambio.valor ?? 0)}`;
        if (cambio.cuerpo)
            return cambio.cuerpo.raza ? vuelveEnUnCuerpo(cambio.cuerpo.raza.nombre, cambio.cuerpo.tirada) : 'Falta elegir en qué cuerpo vuelve';
        if (cambio.que === 'recupera_cuerpo')
            return 'Recupera su cuerpo';
        if (cambio.que === 'cambia_de_especie')
            return `Cambia de especie: ${cambio.en?.nombre ?? ''}`;
        return cambio.que === 'sube_caracteristica' ? `${cambio.en?.nombre} +${cambio.valor}` : cambio.en?.nombre ?? cambio.criatura ?? 'Otro cambio';
    }

    /** Deja de estar pendiente, sin tocar la ficha. */
    async cerrar(cambio: CambioPendiente): Promise<void> {
        await this.hacer(async () => { this.cambios = await this.sesionesSvc.descartarCambioPendiente(this.idPersonaje, cambio.idCambio); },
            'No se ha podido quitar de la lista.');
    }

    async descartar(cambio: CambioPendiente): Promise<void> {
        if (await this.confirma('¿Descartar este cambio?', 'Su ficha se queda como está y no se volverá a proponer.', 'Descartar'))
            await this.cerrar(cambio);
    }

    /** «Curar la licantropía», sin que haya un cambio que lo pida. */
    async quitarUna(): Promise<void> {
        if (this.plantillas.length < 2)
            return this.quitar(this.plantillas[0], null);
        const r = await Swal.fire({
            title: 'Curar la licantropía', input: 'select', inputOptions: Object.fromEntries(this.plantillas.map((p) => [p.id, p.nombre])),
            showCancelButton: true, confirmButtonText: 'Seguir', cancelButtonText: 'Volver',
        });
        const elegida = r.isConfirmed ? this.plantillas.find((p) => `${p.id}` === `${r.value}`) : undefined;
        if (elegida)
            await this.quitar(elegida, null);
    }

    private async subir(cambio: CambioPendiente, version: string): Promise<void> {
        await this.hacerEnLaFicha(() => this.sesionesSvc.subirCaracteristica(this.idPersonaje, cambio.idCambio, version),
            'No se ha podido subir la característica.');
    }

    /** Del catálogo, solo lo que no pasa de lo que puede valer ni es mágico, salvo que el cambio lo deje; la API lo comprueba. Cerrarlo sin elegir lo deja pendiente. */
    private async darElObjeto(cambio: CambioPendiente, version: string): Promise<void> {
        await this.hacer(async () => {
            const pieza = await elegirPieza(this.capa, this.catalogo, {
                titulo: this.titulo(cambio),
                politica: { ...POLITICA_TIENDA_LIBRE, objetosMagicos: cambio.conMagia, precioMaximo: cambio.valor, sinMagia: 'Tiene que ser un objeto sin magia.' },
            });
            if (!pieza)
                return;
            await this.sesionesSvc.recibirObjeto(this.idPersonaje, cambio.idCambio, { version, pieza: piezaSuelta(pieza) });
            this.puerta.subidaHecha(this.idPersonaje);
        }, 'No se ha podido dar el objeto.');
    }

    private async quitarElNivel(conjuro: string, causa: string | null, version: string): Promise<void> {
        if (!await this.confirma('¿Quitarle el nivel?', 'Pierde el último que ganó, con todo lo que le dio; con un solo dado de golpe, 2 puntos de Constitución.', 'Quitárselo'))
            return;
        await this.hacerEnLaFicha(async () => {
            await this.sesionesSvc.volverALaVida(this.idPersonaje, { conjuro, version, ...conceptoDeLaVuelta(conjuro, causa) });
        }, 'No se ha podido quitar el nivel.');
    }

    /** Uno por cada cambio: el conjuro mayor, que los devuelve todos, trae uno por nivel. */
    private async devolverElNivel(conjuro: string, version: string): Promise<void> {
        if (!await this.confirma('¿Restablecer el nivel?', `Vuelve el último que le consumieron, tal como era. ${PLAZO_DEL_RESTABLECIMIENTO}`, 'Restablecerlo'))
            return;
        await this.hacerEnLaFicha(async () => {
            await this.sesionesSvc.restablecerNivel(this.idPersonaje, { conjuro: /mayor/i.test(conjuro) ? 'restablecimiento_mayor' : 'restablecimiento', version });
        }, 'No se ha podido restablecer el nivel.');
    }

    private async quitar(plantilla: PlantillaQuitable | undefined, causa: string | null): Promise<void> {
        const version = this.version;
        if (!plantilla || !version)
            return;
        const concepto = await preguntarConcepto({
            titulo: `¿Quitarle «${plantilla.nombre}»?`, texto: 'Su ficha vuelve a ser la de antes de tenerla, con lo que ha ganado desde entonces. Sus PX no cambian.',
            que: 'Cómo se libra de ella', aceptar: 'Quitarla', causa,
        });
        if (!concepto)
            return;
        await this.hacer(async () => {
            const porRevisar = await this.sesionesSvc.perderPlantilla(this.idPersonaje, { idPlantilla: plantilla.id, version, ...concepto });
            this.puerta.subidaHecha(this.idPersonaje);
            if (porRevisar.length > 0)
                await Swal.fire({ icon: 'info', title: 'Revisa su ficha', text: `Subió de nivel con la plantilla puesta. ${porRevisar.join(' ')} Se arregla en «Corregir la ficha».` });
        }, 'No se ha podido quitar la plantilla.');
    }

    private async confirma(title: string, text: string, confirmButtonText: string): Promise<boolean> {
        return (await Swal.fire({ icon: 'question', title, text, showCancelButton: true, confirmButtonText, cancelButtonText: 'Volver' })).isConfirmed;
    }

    /** Lo que cambia la ficha: hecho, se avisa para que se vuelva a leer. */
    private async hacerEnLaFicha(que: () => Promise<void>, siFalla: string): Promise<void> {
        await this.hacer(async () => {
            await que();
            this.puerta.subidaHecha(this.idPersonaje);
        }, siFalla);
    }

    private async hacer(que: () => Promise<void>, siFalla: string): Promise<void> {
        if (this.ocupado)
            return;
        this.ocupado = true;
        this.error = '';
        try {
            await que();
        } catch (error: any) {
            this.error = mensajeDeError(error, siFalla);
        } finally {
            this.ocupado = false;
        }
    }
}
