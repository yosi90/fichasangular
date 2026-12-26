import { Component, Input, OnChanges, OnDestroy, SimpleChanges, ViewChild, ViewContainerRef } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatSlideToggleChange, MatSlideToggleModule } from '@angular/material/slide-toggle';
import { Subscription } from 'rxjs';
import Swal from 'sweetalert2';
import { AnadirPiezaDto, CambiosPoblacionDto, EncargosCampana, FilaMercancia, PiezaMaldita, PoblacionDetalle, VistaPoblacion } from 'src/app/interfaces/comercio';
import { AppToastService } from 'src/app/services/app-toast.service';
import { CatalogoTiendaService } from 'src/app/services/catalogo-tienda.service';
import { ComercioService } from 'src/app/services/comercio.service';
import { UserService } from 'src/app/services/user.service';
import { nombrePoblacion, textoDias, textoDinero } from 'src/app/services/utils/comercio-texto';
import { formatoNumero, textoPrecio } from 'src/app/services/utils/equipo-texto';
import { normasDeCreacionAceptadas } from 'src/app/services/utils/normas-creacion';
import { destinoEnTablist } from 'src/app/services/utils/teclado';
import { PiezaTienda } from 'src/app/services/utils/tienda-equipo';
import { elegirPieza } from '../elegir-pieza';
import { MostradorComponent } from '../mostrador/mostrador.component';
import { PiezaNuevaComponent } from '../pieza-nueva/pieza-nueva.component';
import { PoblacionEncargosComponent } from '../poblacion-encargos/poblacion-encargos.component';
import { PoblacionFormularioComponent } from '../poblacion-formulario/poblacion-formulario.component';
import { PoblacionGenteComponent } from '../poblacion-gente/poblacion-gente.component';

type PestanaPoblacion = 'tiendas' | 'gente' | 'encargos';

/** Los días que se ofrecen al pasar el tiempo (una semana), y los que admite la API de una vez. */
const DIAS_DE_INICIO = 7;
const DIAS_COMO_MUCHO = 3650;

/**
 * Una población por dentro, en su pestaña (lienzo «Rol: tiendas por población», «Población» y «Gente»): el máster ve lo que
 * hay en sus tiendas, lo cambia, pasa días, decide qué ven los jugadores y dónde está el grupo, y lleva los encargos y lo
 * maldito de la campaña. «Verla como un jugador» enseña la de ellos, la que manda la API.
 */
@Component({
    selector: 'app-poblacion-vista',
    templateUrl: './poblacion-vista.component.html',
    styleUrls: ['./poblacion-vista.component.sass'],
    imports: [
        MatButtonModule, MatIconModule, MatMenuModule, MatSlideToggleModule, MostradorComponent, PiezaNuevaComponent, PoblacionEncargosComponent,
        PoblacionFormularioComponent, PoblacionGenteComponent,
    ],
})
export class PoblacionVistaComponent implements OnChanges, OnDestroy {
    @Input({ required: true }) idCampana!: number;
    @Input({ required: true }) idPoblacion!: number;
    /** El nombre de su campaña. */
    @Input() campana = '';
    /** Para que la pestaña lleve su nombre. */
    @Input() alNombrar: (nombre: string) => void = () => undefined;
    @ViewChild('capa', { read: ViewContainerRef, static: true }) capa!: ViewContainerRef;

    readonly textoPrecio = textoPrecio;
    readonly formatoNumero = formatoNumero;
    readonly textoDinero = textoDinero;
    readonly nombrePoblacion = nombrePoblacion;
    poblacion: PoblacionDetalle | null = null;
    vista: VistaPoblacion = 'master';
    pestana: PestanaPoblacion = 'tiendas';
    error = '';
    /** Mientras se guarda algo. */
    ocupada = false;
    revision = 0;
    verNuevas = 0;
    /** El aviso de lo que ha cambiado (los días que han pasado); `null`, cerrado o nada. */
    aviso: { texto: string; hayNuevas: boolean; } | null = null;
    encargos: EncargosCampana | null = null;
    malditos: PiezaMaldita[] = [];
    formularioAbierto = false;
    /** La pieza que se está poniendo en una tienda; con `pieza` nula, algo sin ficha. */
    poniendo: { pieza: PiezaTienda | null; } | null = null;
    abriendoCatalogo = false;
    private enVivo?: Subscription;
    private peticion = 0;

    constructor(private comercio: ComercioService, private catalogo: CatalogoTiendaService, private usuario: UserService, private avisos: AppToastService) { }

    ngOnChanges(cambios: SimpleChanges): void {
        if (!cambios['idCampana'] && !cambios['idPoblacion'])
            return;
        this.poblacion = null;
        this.enVivo?.unsubscribe();
        // Lo que guarda esta pestaña ya lo pinta su respuesta; lo que guarda otra persona llega por aquí.
        this.enVivo = this.comercio.cambios$(this.idCampana).subscribe(() => {
            if (!this.ocupada)
                void this.cargar();
        });
        void this.cargar();
    }

    ngOnDestroy(): void {
        this.enVivo?.unsubscribe();
    }

    get esMaster(): boolean {
        return this.vista === 'master' && !!this.poblacion?.master;
    }

    get pestanas(): { id: PestanaPoblacion; nombre: string; }[] {
        if (!this.esMaster)
            return [{ id: 'tiendas', nombre: 'Tiendas' }];
        const cuantos = this.encargos?.encargos.length ?? 0;
        return [
            { id: 'tiendas', nombre: 'Tiendas' },
            { id: 'gente', nombre: 'La población' },
            { id: 'encargos', nombre: cuantos > 0 ? `Encargos (${cuantos})` : 'Encargos' },
        ];
    }

    /** «La mina inundada · Ciudad grande · Puerto». */
    get lineaTipo(): string {
        const datos = this.poblacion?.datos;
        return [this.campana, datos?.tamano, datos?.puerto ? 'Puerto' : ''].filter(Boolean).join(' · ');
    }

    get notaDinero(): string {
        const dinero = this.poblacion?.master?.dinero;
        if (!dinero)
            return '';
        return dinero.disponible >= dinero.total ? 'Todo el que mueve' : `De los ${textoPrecio(dinero.total)} que mueve al mes`;
    }

    async cargar(): Promise<void> {
        const peticion = ++this.peticion;
        this.error = '';
        try {
            const poblacion = await this.comercio.poblacion(this.idCampana, this.idPoblacion, this.vista);
            if (peticion !== this.peticion)
                return;
            this.poner(poblacion);
            void this.cargarEncargos();
        } catch (error: any) {
            if (peticion === this.peticion)
                this.error = `${error?.message ?? ''}` || 'No se ha podido leer la población.';
        }
    }

    async alternarVista(): Promise<void> {
        this.vista = this.vista === 'master' ? 'jugador' : 'master';
        this.pestana = 'tiendas';
        await this.cargar();
    }

    elegirPestana(pestana: PestanaPoblacion): void {
        this.pestana = pestana;
    }

    moverPestana(evento: KeyboardEvent): void {
        const destino = destinoEnTablist(evento.key, this.pestanas.findIndex((p) => p.id === this.pestana), this.pestanas.length);
        if (destino === null)
            return;
        evento.preventDefault();
        this.pestana = this.pestanas[destino].id;
        (evento.currentTarget as HTMLElement | null)?.querySelectorAll<HTMLElement>('[role="tab"]')[destino]?.focus();
    }

    // Lo que cambia el máster

    async ponerGrupo(evento: MatSlideToggleChange): Promise<void> {
        if (!await this.cambiar({ grupo: evento.checked }))
            evento.source.checked = this.poblacion?.grupo ?? false;
    }

    async ponerVisible(evento: MatSlideToggleChange): Promise<void> {
        if (!await this.cambiar({ visible: evento.checked }))
            evento.source.checked = this.poblacion?.visible ?? false;
    }

    async cambiarPrecio({ fila, precio }: { fila: FilaMercancia; precio: number | null; }): Promise<void> {
        await this.cambiar({ precios: fila.ids.map((id) => ({ id, precio })) });
    }

    /** De varias iguales, se quita una. */
    async quitar(fila: FilaMercancia): Promise<void> {
        await this.cambiar({ quitar: [fila.ids[0]] });
    }

    async renovar(): Promise<void> {
        const respuesta = await Swal.fire({
            icon: 'warning',
            title: '¿Renovar lo mágico?',
            text: 'Se van todas las piezas mágicas que hay, también las que has puesto tú, y llegan otras. No pasa ningún día.',
            showCancelButton: true,
            confirmButtonText: 'Renovar',
            focusCancel: true,
        });
        if (respuesta.isConfirmed && await this.cambiar({ renovar: true }))
            this.avisarDelPaso();
    }

    async cambiarDinero(): Promise<void> {
        const dinero = this.poblacion?.master?.dinero;
        const respuesta = await Swal.fire({
            title: 'Dinero que le queda',
            input: 'number',
            inputLabel: 'En po; vacío, todo el que mueve',
            inputValue: dinero ? `${dinero.disponible}` : '',
            inputAttributes: { min: '0', step: '0.01' },
            showCancelButton: true,
            confirmButtonText: 'Guardar',
        });
        if (respuesta.isConfirmed)
            await this.cambiar({ dinero: `${respuesta.value ?? ''}`.trim() === '' ? null : Number(respuesta.value) });
    }

    async pasarDias(): Promise<void> {
        const respuesta = await Swal.fire({
            title: 'Pasar días',
            text: 'Pasan en toda la campaña: se renuevan todas sus tiendas, les vuelve el dinero y avanzan los encargos. No se puede volver atrás.',
            input: 'number',
            inputLabel: 'Cuántos días',
            inputValue: `${DIAS_DE_INICIO}`,
            inputAttributes: { min: '1', max: `${DIAS_COMO_MUCHO}`, step: '1' },
            inputValidator: (valor) => Number.isInteger(Number(valor)) && Number(valor) >= 1 && Number(valor) <= DIAS_COMO_MUCHO
                ? null : `Pon un número de 1 a ${formatoNumero(DIAS_COMO_MUCHO)}.`,
            showCancelButton: true,
            confirmButtonText: 'Pasar los días',
        });
        const dias = Number(respuesta.value);
        if (!respuesta.isConfirmed || !await normasDeCreacionAceptadas(this.usuario))
            return;
        const hecho = await this.hacer(async () => {
            await this.comercio.pasarDias(this.idCampana, dias);
            this.poner(await this.comercio.poblacion(this.idCampana, this.idPoblacion, this.vista));
        });
        if (hecho) {
            this.avisarDelPaso();
            void this.cargarEncargos();
        }
    }

    /** «Añadir una pieza» del catálogo: primero se elige y después se dice dónde y a cuánto. */
    async elegirDelCatalogo(): Promise<void> {
        if (this.abriendoCatalogo || !await normasDeCreacionAceptadas(this.usuario))
            return;
        this.abriendoCatalogo = true;
        try {
            const pieza = await elegirPieza(this.capa, this.catalogo, { titulo: `Una pieza para ${nombrePoblacion(this.poblacion)}` });
            if (pieza)
                this.poniendo = { pieza };
        } finally {
            this.abriendoCatalogo = false;
        }
    }

    ponerSinFicha(): void {
        this.poniendo = { pieza: null };
    }

    /** Pone la pieza en la tienda; el error lo enseña su ventana. */
    readonly anadir = async (pieza: AnadirPiezaDto): Promise<void> => {
        const poblacion = this.poblacion;
        if (!poblacion || !await normasDeCreacionAceptadas(this.usuario))
            return;
        this.poner(await this.comercio.cambiar(this.idCampana, this.idPoblacion, { anadir: [pieza] }));
    };

    async abrirFormulario(): Promise<void> {
        if (await normasDeCreacionAceptadas(this.usuario))
            this.formularioAbierto = true;
    }

    alRehacer(poblacion: PoblacionDetalle): void {
        this.poner(poblacion);
        this.aviso = null;
    }

    async descubrir(pieza: PiezaMaldita): Promise<void> {
        const respuesta = await Swal.fire({
            icon: 'warning',
            title: `¿Descubrir ${pieza.parece}?`,
            text: `En la ficha de ${pieza.personaje.nombre} pasa a ser lo que es de verdad: ${pieza.es.nombre}. No se puede deshacer.`,
            showCancelButton: true,
            confirmButtonText: 'Descubrirla',
            focusCancel: true,
        });
        if (respuesta.isConfirmed && await this.hacer(() => this.comercio.descubrirMaldita(this.idCampana, pieza.idPersonajeEquipo)))
            await this.cargarEncargos();
    }

    verLoNuevo(): void {
        this.pestana = 'tiendas';
        this.verNuevas++;
    }

    // Lo de dentro

    private poner(poblacion: PoblacionDetalle): void {
        this.poblacion = poblacion;
        this.revision++;
        this.alNombrar(nombrePoblacion(poblacion));
    }

    private async cambiar(cambios: CambiosPoblacionDto): Promise<boolean> {
        if (this.ocupada || !this.poblacion || !await normasDeCreacionAceptadas(this.usuario))
            return false;
        const revision = this.poblacion.revision;
        return this.hacer(async () => this.poner(await this.comercio.cambiar(this.idCampana, this.idPoblacion, { revision, ...cambios })));
    }

    /** Una escritura; si otro la cambió entre medias, vuelve a leerla. Devuelve si se guardó. */
    private async hacer(accion: () => Promise<unknown>): Promise<boolean> {
        if (this.ocupada)
            return false;
        this.ocupada = true;
        try {
            await accion();
            return true;
        } catch (error: any) {
            this.avisos.showError(`${error?.message ?? ''}` || 'No se ha podido guardar.');
            if (error?.code === 'poblacion_desactualizada')
                await this.cargar();
            return false;
        } finally {
            this.ocupada = false;
        }
    }

    /** «Han pasado 7 días: se han ido 24 piezas y han llegado 23.» */
    private avisarDelPaso(): void {
        const paso = this.poblacion?.master?.ultimoPaso;
        if (!paso)
            return;
        const cambio = `se han ido ${paso.retiradas} ${paso.retiradas === 1 ? 'pieza' : 'piezas'} y han llegado ${paso.nuevas}.`;
        this.aviso = {
            texto: paso.dias > 0 ? `${paso.dias === 1 ? 'Ha pasado' : 'Han pasado'} ${textoDias(paso.dias)}: ${cambio}` : `Renovado: ${cambio}`,
            hayNuevas: paso.nuevas > 0,
        };
    }

    /** Los encargos y lo maldito de la campaña; si fallan, el resto de la pantalla sirve igual y lo dice su pestaña. */
    private async cargarEncargos(): Promise<void> {
        if (!this.esMaster)
            return;
        try {
            [this.encargos, this.malditos] = await Promise.all([this.comercio.encargosDeCampana(this.idCampana), this.comercio.malditos(this.idCampana)]);
        } catch {
            this.encargos = null;
        }
    }

    readonly reintentarEncargos = (): void => void this.cargarEncargos();
}
