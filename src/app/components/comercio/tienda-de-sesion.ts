import { ComponentRef, Type, ViewContainerRef } from '@angular/core';
import { Subscription } from 'rxjs';
import { TiendaSesionComponent } from 'src/app/components/sesiones/tienda-sesion/tienda-sesion.component';
import { Encargo, PoblacionDetalle, PoblacionesCampana } from 'src/app/interfaces/comercio';
import { Personaje } from 'src/app/interfaces/personaje';
import { CompraSesionDto, EventoSesionDto } from 'src/app/interfaces/sesiones';
import { CatalogoTiendaService } from 'src/app/services/catalogo-tienda.service';
import { ComercioService } from 'src/app/services/comercio.service';
import { lineaParaElJugador, nombrePoblacion } from 'src/app/services/utils/comercio-texto';
import { textoPrecio } from 'src/app/services/utils/equipo-texto';
import { PoliticaTienda, ReglaDineroInicial, indicePiezaDelCampo } from 'src/app/services/utils/tienda-equipo';
import { ComprarComponent } from './comprar/comprar.component';
import { EncargarComponent } from './encargar/encargar.component';
import { VenderComponent } from './vender/vender.component';

/** Cómo ha ido una escritura: si se guardó o, si no, por qué y el campo que señala la API. */
export interface ResultadoApunte {
    hecho: boolean;
    error: string;
    campo: string | null;
}

/** Lo que pone el panel de la sesión: de quién es, qué se le deja y cómo se guarda (con la `version` de la sesión). */
export interface DatosTiendaDeSesion {
    capa: ViewContainerRef;
    numero: number;
    /** `null` sin campaña. */
    idCampana: number | null;
    esMaster: boolean;
    politica: PoliticaTienda;
    soloOficial: boolean;
    pj: () => Personaje;
    saldo: () => number;
    regla: () => ReglaDineroInicial;
    comprar: (compra: CompraSesionDto) => Promise<ResultadoApunte>;
    apuntar: (evento: EventoSesionDto) => Promise<ResultadoApunte>;
    alCerrar: () => void;
}

export type PestanaTiendaDeSesion = 'comprar' | 'vender' | 'encargar';

const SIN_POBLACION = 'En esta campaña se compra y se vende en las poblaciones, y el grupo no está en ninguna. Lo pone el máster.';

/**
 * «Comprar, vender o encargar» de una sesión (lienzo «Rol: tiendas por población», C1): abre a pantalla completa las tiendas
 * de la población del grupo o, sin ninguna, el catálogo entero de siempre; el máster elige dónde. Lleva lo que comparten sus
 * tres pestañas (dónde, el saldo, los encargos y las escrituras); cada una pinta lo suyo.
 */
export class TiendaDeSesion {
    /** `null` si no hay campaña o no se han podido leer: el catálogo, como siempre. */
    poblaciones: PoblacionesCampana | null = null;
    poblacion: PoblacionDetalle | null = null;
    encargos: Encargo[] = [];
    pestana: PestanaTiendaDeSesion = 'comprar';
    guardando = false;
    aviso = '';
    /** Sube tras cada cambio: lo que se ve se vuelve a leer. */
    revision = 0;
    private lugar: number | null = null;
    private ref: ComponentRef<TiendaSesionComponent> | null = null;
    private enVivo?: Subscription;
    private peticion = 0;
    private cerrada = false;

    constructor(readonly datos: DatosTiendaDeSesion, readonly comercio: ComercioService, readonly catalogo: CatalogoTiendaService) { }

    async abrir(): Promise<void> {
        await this.leerPoblaciones(true);
        // El catálogo tarda más que las tiendas de una población, que no lo necesitan: solo se espera si es lo que se va a ver.
        const catalogo = Promise.all([this.catalogo.articulos(), this.catalogo.conjuros()]);
        if (!this.contenido)
            await catalogo;
        if (this.cerrada)
            return;
        const ref = this.datos.capa.createComponent(TiendaSesionComponent);
        this.ref = ref;
        ref.setInput('modo', 'compra');
        ref.setInput('politica', this.datos.politica);
        ref.setInput('soloOficial', this.datos.soloOficial);
        ref.setInput('capacidadCarga', this.datos.pj()?.Capacidad_carga ?? null);
        ref.setInput('regla', this.datos.regla());
        ref.instance.cancelar.subscribe(() => this.cerrar());
        ref.instance.elegirPestana.subscribe((pestana) => this.irA(pestana as PestanaTiendaDeSesion));
        ref.instance.elegirLugar.subscribe((lugar) => void this.irALugar(lugar));
        ref.instance.confirmar.subscribe(({ piezas, conjurosLibro }) => void this.comprarDelCatalogo({
            piezas, ...(conjurosLibro?.length ? { conjurosLibro } : {}),
        }));
        void catalogo.then(([articulos, conjuros]) => {
            this.ref?.setInput('articulos', articulos);
            this.ref?.setInput('conjuros', conjuros);
        });
        this.pintar();
        void this.leerEncargos();
        if (this.datos.idCampana)
            this.enVivo = this.comercio.cambios$(this.datos.idCampana).subscribe(() => {
                // Lo que se guarda aquí ya vuelve a leer al terminar.
                if (!this.guardando)
                    void this.leerPoblaciones(false).then(() => this.refrescar());
            });
    }

    cerrar(): void {
        this.cerrada = true;
        this.enVivo?.unsubscribe();
        this.ref?.destroy();
        this.ref = null;
        this.datos.alCerrar();
    }

    get idPersonaje(): number {
        return Number(this.datos.pj()?.Id ?? 0);
    }

    get nombre(): string {
        return this.datos.pj()?.Nombre ?? 'El personaje';
    }

    get saldo(): number {
        return this.datos.saldo();
    }

    /** Por qué no puede comprar ni vender: la campaña solo deja hacerlo en las poblaciones y el grupo no está en ninguna. */
    get motivoSinTienda(): string | null {
        return !this.poblacion && this.poblaciones?.permitirTiendaGeneral === false && !this.datos.esMaster ? SIN_POBLACION : null;
    }

    /** Las tiendas de la población (o el motivo de que no haya); sin ellas, el catálogo entero. */
    private get contenido(): Type<unknown> | null {
        if (this.pestana === 'vender')
            return VenderComponent;
        if (this.pestana === 'encargar')
            return EncargarComponent;
        return this.poblacion || this.motivoSinTienda ? ComprarComponent : null;
    }

    irA(pestana: PestanaTiendaDeSesion): void {
        this.pestana = pestana;
        this.aviso = '';
        this.pintar();
    }

    async irALugar(lugar: number | null): Promise<void> {
        this.lugar = lugar;
        this.aviso = '';
        await this.leerPoblacion();
        this.refrescar();
    }

    /** Una compra en la población; se queda abierta con lo que ha pasado. */
    comprar(compra: CompraSesionDto, aviso: string): Promise<ResultadoApunte> {
        return this.escribir(() => this.datos.comprar(compra), aviso);
    }

    apuntar(evento: EventoSesionDto, aviso: string): Promise<ResultadoApunte> {
        return this.escribir(() => this.datos.apuntar(evento), aviso);
    }

    /** Vuelve a leer lo que puede haber cambiado. */
    refrescar(): void {
        this.revision++;
        this.pintar();
        void this.leerEncargos();
    }

    private async escribir(accion: () => Promise<ResultadoApunte>, aviso: string): Promise<ResultadoApunte> {
        if (this.guardando)
            return { hecho: false, error: '', campo: null };
        this.guardando = true;
        this.aviso = '';
        this.pintar();
        try {
            const resultado = await accion();
            this.guardando = false;
            if (resultado.hecho) {
                this.aviso = `${aviso} Le quedan ${textoPrecio(this.saldo)}.`;
                await this.leerPoblacion();
            }
            this.refrescar();
            return resultado;
        } finally {
            this.guardando = false;
        }
    }

    /** La compra del catálogo entero: si se guarda, se cierra, como siempre; si no, dice por qué y en qué pieza. */
    private async comprarDelCatalogo(compra: CompraSesionDto): Promise<void> {
        if (!this.ref || this.guardando)
            return;
        this.guardando = true;
        this.ref.setInput('error', '');
        this.ref.setInput('piezaConError', null);
        this.pintar();
        const resultado = await this.datos.comprar(compra);
        this.guardando = false;
        if (resultado.hecho) {
            this.cerrar();
            return;
        }
        this.ref?.setInput('error', resultado.error);
        this.ref?.setInput('piezaConError', indicePiezaDelCampo(resultado.campo));
        this.ref?.setInput('regla', this.datos.regla());
        this.pintar();
    }

    /** Dónde está el grupo; al abrir, ahí se compra. Si no se pueden leer, se sigue con el catálogo. */
    private async leerPoblaciones(alAbrir: boolean): Promise<void> {
        const { idCampana, esMaster } = this.datos;
        if (!idCampana)
            return;
        try {
            this.poblaciones = await this.comercio.poblaciones(idCampana);
        } catch {
            if (alAbrir)
                return;
        }
        const todas = this.poblaciones?.poblaciones ?? [];
        // El jugador, siempre donde esté el grupo; el máster se queda donde haya elegido mientras exista.
        if (alAbrir || !esMaster || !todas.some((poblacion) => poblacion.id === this.lugar))
            this.lugar = todas.find((poblacion) => poblacion.grupo)?.id ?? null;
        await this.leerPoblacion();
    }

    private async leerPoblacion(): Promise<void> {
        const peticion = ++this.peticion;
        const { idCampana } = this.datos;
        let poblacion: PoblacionDetalle | null = null;
        if (idCampana && this.lugar)
            poblacion = await this.comercio.poblacion(idCampana, this.lugar).catch(() => null);
        if (peticion === this.peticion)
            this.poblacion = poblacion;
    }

    private async leerEncargos(): Promise<void> {
        try {
            this.encargos = (await this.comercio.encargosDe(this.idPersonaje)).filter((encargo) => encargo.enCurso);
            this.pintar();
        } catch {
            // Sin ellos, la pestaña dice que no se han podido leer al pedirlos de nuevo.
        }
    }

    private pintar(): void {
        const ref = this.ref;
        if (!ref)
            return;
        const listos = this.encargos.filter((encargo) => encargo.listo).length;
        const todas = this.poblaciones?.poblaciones ?? [];
        ref.setInput('titulo', this.poblacion ? nombrePoblacion(this.poblacion) : `Sesión ${this.datos.numero}: comprar, vender o encargar`);
        ref.setInput('subtitulo', this.poblacion ? lineaParaElJugador(this.poblacion) : '');
        ref.setInput('pestanas', [
            { id: 'comprar', nombre: 'Comprar' }, { id: 'vender', nombre: 'Vender' },
            { id: 'encargar', nombre: listos > 0 ? `Encargar (${listos} por recoger)` : 'Encargar' },
        ]);
        ref.setInput('pestana', this.pestana);
        ref.setInput('lugares', this.datos.esMaster && todas.length > 0
            ? [...todas.map((poblacion) => ({ id: poblacion.id, nombre: nombrePoblacion(poblacion) })), { id: null, nombre: 'Todo el catálogo' }] : []);
        ref.setInput('lugar', this.lugar);
        ref.setInput('aviso', this.aviso);
        ref.setInput('guardando', this.guardando);
        ref.setInput('regla', ref.instance.regla.sugerido === this.saldo ? ref.instance.regla : this.datos.regla());
        ref.setInput('contenido', this.contenido);
        // Una referencia nueva en cada cambio: es lo que hace que la pestaña vuelva a leer.
        ref.setInput('entradas', this.contenido ? { tienda: this, revision: this.revision } : {});
    }
}
