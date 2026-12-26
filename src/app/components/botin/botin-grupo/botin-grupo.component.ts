import { Component, Input, OnChanges, OnDestroy, SimpleChanges } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { Subscription } from 'rxjs';
import { BotinDelGrupo, DineroCogido, LoQueSeCoge, LoQueSeDevuelve, ObjetoCogido, ObjetoDelBotin, PersonajeDelBotin } from 'src/app/interfaces/botin';
import { BotinService } from 'src/app/services/botin.service';
import { ComercioService } from 'src/app/services/comercio.service';
import { SesionesService } from 'src/app/services/sesiones.service';
import { UserService } from 'src/app/services/user.service';
import { PERSONAJE_QUE_NO_VE, nombreDelBotin, textoDeDonde } from 'src/app/services/utils/botin-texto';
import { textoPrecio } from 'src/app/services/utils/equipo-texto';
import { mensajeDeError } from 'src/app/services/utils/error-api';
import { normasDeCreacionAceptadas } from 'src/app/services/utils/normas-creacion';
import { haCambiadoElBotin, sesionesQueSeAbririan } from '../botin-comun';
import { CampoDePregunta, PreguntaBotin, PreguntaBotinComponent } from '../pregunta-botin/pregunta-botin.component';

/**
 * «El botín del grupo» para quien juega (lienzo «Rol: tesoros del grupo»): lo que hay, coger lo suyo y las partes iguales. En su
 * campaña, con lo que ya ha cogido cada uno (`conCogido`); en la ficha de un personaje (`idPersonaje`), lo coge él. Se
 * carga con `ngComponentOutlet`.
 */
@Component({
    selector: 'app-botin-grupo',
    templateUrl: './botin-grupo.component.html',
    styleUrls: ['./botin-grupo.component.sass'],
    imports: [FormsModule, MatButtonModule, MatIconModule, PreguntaBotinComponent],
})
export class BotinGrupoComponent implements OnChanges, OnDestroy {
    @Input({ required: true }) idCampana!: number;
    /** Quien lo coge, si ya se sabe; si no, uno de los suyos en la campaña. */
    @Input() idPersonaje: number | null = null;
    @Input() conCogido = false;
    /** Un personaje ha cogido o devuelto algo, o se le ha abierto la sesión. */
    @Input() alCambiar: () => void = () => undefined;

    readonly nombreDelBotin = nombreDelBotin;
    readonly textoDeDonde = textoDeDonde;
    readonly textoPrecio = textoPrecio;
    readonly noSeVe = PERSONAJE_QUE_NO_VE;
    botin: BotinDelGrupo | null = null;
    error = '';
    aviso = '';
    ocupado = false;
    pregunta: PreguntaBotin | null = null;
    /** El número de la sesión que se abriría a quien lo coge. */
    siguiente: number | null = null;
    private elegido: number | null = null;
    private enVivo?: Subscription;
    private peticion = 0;

    constructor(private botinSvc: BotinService, private comercio: ComercioService, private sesiones: SesionesService, private usuario: UserService) { }

    ngOnChanges(cambios: SimpleChanges): void {
        if (cambios['idCampana']) {
            this.botin = null;
            this.aviso = '';
            this.elegido = null;
            this.enVivo?.unsubscribe();
            this.enVivo = this.comercio.cambios$(this.idCampana).subscribe(() => void this.cargar());
        }
        void this.cargar();
    }

    ngOnDestroy(): void {
        this.enVivo?.unsubscribe();
    }

    async cargar(): Promise<void> {
        const peticion = ++this.peticion;
        this.error = '';
        try {
            const botin = await this.botinSvc.botin(this.idCampana);
            if (peticion !== this.peticion)
                return;
            this.botin = botin;
            await this.leerSiguiente();
        } catch (error) {
            if (peticion === this.peticion)
                this.error = mensajeDeError(error, 'No se ha podido leer el botín del grupo.');
        }
    }

    /** Los que pueden cogerlo: el de la ficha o, en la campaña, los suyos. */
    get losSuyos(): PersonajeDelBotin[] {
        return (this.botin?.personajes ?? []).filter((p) => this.idPersonaje ? p.id === this.idPersonaje : p.mio);
    }

    get quien(): PersonajeDelBotin | null {
        return this.losSuyos.find((p) => p.id === this.elegido) ?? this.losSuyos[0] ?? null;
    }

    get puedeCoger(): boolean {
        return !this.ocupado && !!this.quien?.sesionAbierta;
    }

    get vacio(): boolean {
        return !!this.botin && this.botin.po <= 0 && this.botin.objetos.length < 1;
    }

    get hayCogido(): boolean {
        const { dinero = [], objetos = [] } = this.botin?.cogido ?? {};
        return dinero.length + objetos.length > 0;
    }

    elegir(id: number): void {
        this.elegido = id;
        void this.leerSiguiente();
    }

    async abrirSesion(): Promise<void> {
        const quien = this.quien;
        if (quien)
            await this.hacer(() => this.sesiones.abrir(quien.id));
    }

    // Coger

    async coger(objeto: ObjetoDelBotin): Promise<void> {
        if (objeto.cantidad < 2)
            return this.hacer(() => this.cogerlo({ objetos: [{ id: objeto.id }] }));
        this.preguntar({
            titulo: nombreDelBotin({ ...objeto, cantidad: 1 }), campos: [this.cuantas(objeto.cantidad, 1)], boton: 'Coger',
            hacer: ({ numeros }) => this.hacer(() => this.cogerlo({ objetos: [{ id: objeto.id, cantidad: numeros['cantidad'] }] }), true),
        });
    }

    cogerDinero(): void {
        this.preguntar({
            titulo: 'Coger dinero', campos: [this.cuanto(this.botin?.po ?? 0, null)], boton: 'Coger',
            hacer: ({ numeros }) => this.hacer(() => this.cogerlo({ po: numeros['po'] }), true),
        });
    }

    private cogerlo(que: LoQueSeCoge): Promise<void> {
        return this.botinSvc.coger(this.idCampana, this.quien!.id, que);
    }

    // Devolver lo suyo

    async devolver(objeto: ObjetoCogido): Promise<void> {
        const devuelve = (cantidad?: number) => this.devolverlo(objeto, { objetos: [{ idCogido: objeto.id, ...(cantidad ? { cantidad } : {}) }] });
        if (objeto.devolvibles < 2)
            return this.hacer(() => devuelve(objeto.cantidad > 1 ? 1 : undefined));
        this.preguntar({
            titulo: nombreDelBotin({ ...objeto, cantidad: 1 }), campos: [this.cuantas(objeto.devolvibles, objeto.devolvibles)], boton: 'Devolver',
            hacer: ({ numeros }) => this.hacer(() => devuelve(numeros['cantidad']), true),
        });
    }

    devolverDinero(dinero: DineroCogido): void {
        this.preguntar({
            titulo: 'Devolver dinero', campos: [this.cuanto(dinero.devolvible, dinero.devolvible)], boton: 'Devolver',
            hacer: ({ numeros }) => this.hacer(() => this.devolverlo(dinero, { po: numeros['po'] }), true),
        });
    }

    private devolverlo(cogido: DineroCogido | ObjetoCogido, que: LoQueSeDevuelve): Promise<void> {
        return this.botinSvc.devolver(this.idCampana, cogido.personaje!.id, que);
    }

    // Partes iguales

    async partesIguales(): Promise<void> {
        await this.hacer(async () => {
            const { po, partes } = await this.botinSvc.partesIguales(this.idCampana);
            this.preguntar({
                titulo: 'Partes iguales', boton: 'Repartir', partes: partes.map((p) => ({
                    nombre: p.personaje?.nombre ?? PERSONAJE_QUE_NO_VE, po: p.po, nota: p.seLoLleva ? '' : 'Sin sesión abierta: su parte se queda en el botín',
                })),
                hacer: () => this.hacer(() => this.botinSvc.repartirAPartesIguales(this.idCampana, po), true),
            });
        }, false, false);
    }

    private cuantas(maximo: number, valor: number): CampoDePregunta {
        return { clave: 'cantidad', etiqueta: 'Cuántas', tipo: 'entero', valor, maximo, deCuantas: true };
    }

    private cuanto(maximo: number, valor: number | null): CampoDePregunta {
        return { clave: 'po', etiqueta: 'Cuánto (po)', tipo: 'po', valor, maximo, deCuantas: true };
    }

    private preguntar(pregunta: PreguntaBotin): void {
        this.aviso = '';
        this.pregunta = pregunta;
    }

    /** Lo que ha cambiado entre medias se dice en la tarjeta; desde una pregunta (`preguntando`), lo demás lo enseña ella. */
    private async hacer(accion: () => Promise<unknown>, preguntando = false, cambia = true): Promise<void> {
        if (this.ocupado || !await normasDeCreacionAceptadas(this.usuario))
            return;
        this.ocupado = true;
        this.aviso = '';
        try {
            await accion();
            if (cambia) {
                await this.cargar();
                this.alCambiar();
            }
        } catch (error) {
            const entreMedias = haCambiadoElBotin(error);
            if (preguntando && !entreMedias)
                throw error;
            this.aviso = mensajeDeError(error, 'No se ha podido guardar.');
            if (entreMedias)
                await this.cargar();
        } finally {
            this.ocupado = false;
        }
    }

    private async leerSiguiente(): Promise<void> {
        const quien = this.quien;
        this.siguiente = null;
        if (!quien || quien.sesionAbierta)
            return;
        const numero = (await sesionesQueSeAbririan(this.sesiones, [quien])).get(quien.id) ?? null;
        if (this.quien?.id === quien.id)
            this.siguiente = numero;
    }
}
