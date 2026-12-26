import { Component, Input, OnChanges, OnDestroy, SimpleChanges } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Subscription } from 'rxjs';
import { BotinDelGrupo, DineroCogido, LoQueSeDevuelve, ObjetoCogido, ObjetoDelBotin, PersonajeBreve, PersonajeDelBotin, ReferenciaCogido, SinIdentificarDeCampana } from 'src/app/interfaces/botin';
import { BotinService } from 'src/app/services/botin.service';
import { ComercioService } from 'src/app/services/comercio.service';
import { SesionesService } from 'src/app/services/sesiones.service';
import { UserService } from 'src/app/services/user.service';
import { lineaDelMaster, nombreDelBotin, textoMaldita } from 'src/app/services/utils/botin-texto';
import { textoPrecio } from 'src/app/services/utils/equipo-texto';
import { mensajeDeError } from 'src/app/services/utils/error-api';
import { mayusculaInicial } from 'src/app/services/utils/formato-registros';
import { normasDeCreacionAceptadas } from 'src/app/services/utils/normas-creacion';
import { haCambiadoElBotin, sesionesQueSeAbririan } from '../botin-comun';
import { NuevoTesoroComponent, TesoroDejado } from '../nuevo-tesoro/nuevo-tesoro.component';
import { CampoDePregunta, OpcionDePregunta, PreguntaBotin, PreguntaBotinComponent, RespuestaDePregunta } from '../pregunta-botin/pregunta-botin.component';

/** Algo que tiene un personaje: lo que nadie ha identificado llega de otra ruta, con lo que es de verdad. */
export interface FilaCogida {
    clave: string;
    nombre: string;
    linea: string;
    de: PersonajeBreve | null;
    cantidad: number;
    /** Por qué no se puede cambiar de manos; vacío si se puede. */
    motivo: string;
    /** Cómo se dice al devolverlo o pasarlo; `null` si es dinero. */
    ref: ReferenciaCogido | null;
    sinIdentificar: ObjetoDelBotin | null;
}

function filaSinIdentificar(objeto: ObjetoDelBotin): FilaCogida {
    return {
        clave: `s${objeto.id}`, nombre: nombreDelBotin(objeto), linea: lineaDelMaster(objeto, 'Ve'), de: objeto.personaje, cantidad: objeto.cantidad, motivo: '',
        ref: { idSinIdentificar: objeto.id }, sinIdentificar: objeto,
    };
}

function filaIdentificada(objeto: ObjetoCogido): FilaCogida {
    return {
        clave: `c${objeto.id}`, nombre: nombreDelBotin(objeto), linea: objeto.tesoro ?? '', de: objeto.personaje, cantidad: objeto.devolvibles,
        motivo: objeto.devolvibles > 0 ? '' : objeto.motivo?.mensaje ?? '', ref: { idCogido: objeto.id }, sinIdentificar: null,
    };
}

function filaDeDinero(dinero: DineroCogido): FilaCogida {
    return {
        clave: `d${dinero.personaje?.id}`, nombre: textoPrecio(dinero.po), linea: '', de: dinero.personaje, cantidad: dinero.devolvible,
        motivo: dinero.devolvible > 0 ? '' : dinero.motivo?.mensaje ?? '', ref: null, sinIdentificar: null,
    };
}

/**
 * «Tesoros» de la gestión de una campaña (lienzo «Rol: tesoros del grupo»): el máster deja lo que encuentran al grupo, corrige el
 * botín y ve quién ha cogido cada cosa, con lo que es de verdad lo que nadie ha identificado.
 */
@Component({
    selector: 'app-tesoros-campana',
    templateUrl: './tesoros-campana.component.html',
    styleUrls: ['./tesoros-campana.component.sass'],
    imports: [MatButtonModule, MatIconModule, MatMenuModule, MatTooltipModule, NuevoTesoroComponent, PreguntaBotinComponent],
})
export class TesorosCampanaComponent implements OnChanges, OnDestroy {
    @Input({ required: true }) idCampana!: number;
    @Input() campana = '';

    readonly lineaDelMaster = lineaDelMaster;
    readonly nombreDelBotin = nombreDelBotin;
    readonly textoMaldita = textoMaldita;
    readonly textoPrecio = textoPrecio;
    botin: BotinDelGrupo | null = null;
    cogido: FilaCogida[] = [];
    soloSinIdentificar = false;
    error = '';
    /** Lo que ha cambiado entre medias, o el tesoro que se acaba de dejar, que aún se puede deshacer. */
    aviso: { texto: string; idReparto?: number; } | null = null;
    ocupado = false;
    nuevoAbierto = false;
    pregunta: PreguntaBotin | null = null;
    private enVivo?: Subscription;
    private peticion = 0;

    constructor(private botinSvc: BotinService, private comercio: ComercioService, private sesiones: SesionesService, private usuario: UserService) { }

    ngOnChanges(cambios: SimpleChanges): void {
        if (!cambios['idCampana'])
            return;
        this.botin = null;
        this.aviso = null;
        this.enVivo?.unsubscribe();
        this.enVivo = this.comercio.cambios$(this.idCampana).subscribe(() => void this.cargar());
        void this.cargar();
    }

    ngOnDestroy(): void {
        this.enVivo?.unsubscribe();
    }

    async cargar(): Promise<void> {
        const peticion = ++this.peticion;
        const dejado = this.aviso?.idReparto;
        this.error = '';
        try {
            const [botin, sinIdentificar, seDeshace] = await Promise.all([
                this.botinSvc.botin(this.idCampana), this.botinSvc.sinIdentificar(this.idCampana),
                dejado ? this.botinSvc.sePuedeDeshacer(this.idCampana, dejado) : true,
            ]);
            if (peticion !== this.peticion)
                return;
            this.botin = botin;
            this.cogido = this.filas(botin, sinIdentificar);
            if (!seDeshace && this.aviso?.idReparto === dejado)
                this.aviso = null;
        } catch (error) {
            if (peticion === this.peticion)
                this.error = mensajeDeError(error, 'No se ha podido leer el botín del grupo.');
        }
    }

    get vacio(): boolean {
        return !!this.botin && this.botin.po <= 0 && this.botin.objetos.length < 1;
    }

    get filasALaVista(): FilaCogida[] {
        return this.soloSinIdentificar ? this.cogido.filter(({ sinIdentificar }) => sinIdentificar) : this.cogido;
    }

    // Dejar un tesoro

    async abrirNuevo(): Promise<void> {
        if (await normasDeCreacionAceptadas(this.usuario))
            this.nuevoAbierto = true;
    }

    alDejar({ idReparto, nombre }: TesoroDejado): void {
        this.nuevoAbierto = false;
        this.aviso = { texto: `${nombre || 'El tesoro'} ya está en el botín.`, idReparto };
        void this.cargar();
    }

    async deshacer(): Promise<void> {
        const idReparto = this.aviso?.idReparto;
        if (idReparto)
            await this.hacer(() => this.botinSvc.deshacer(this.idCampana, idReparto));
    }

    // Lo que queda en el botín

    cambiarDinero(): void {
        this.pregunta = {
            titulo: 'Dinero del botín', boton: 'Guardar', campos: [{ clave: 'po', etiqueta: 'Cuánto (po)', tipo: 'po', valor: this.botin?.po ?? 0, opcional: true }],
            hacer: ({ numeros }) => this.hacer(() => this.botinSvc.cambiarDinero(this.idCampana, numeros['po']), true),
        };
    }

    async darA(objeto: ObjetoDelBotin): Promise<void> {
        await this.preguntarAQuien({
            titulo: 'Dar a', texto: nombreDelBotin(objeto), leyenda: 'A quién', boton: 'Dar', sin: null, campos: this.camposDe({ ref: { idCogido: 0 }, cantidad: objeto.cantidad }),
            hacer: (id, cantidad) => this.botinSvc.coger(this.idCampana, id, { objetos: [{ id: objeto.id, ...(cantidad ? { cantidad } : {}) }] }),
        });
    }

    quitarDelBotin(objeto: ObjetoDelBotin): void {
        const nombre = nombreDelBotin(objeto);
        this.pregunta = {
            titulo: `¿Quitar ${nombre}?`, texto: 'Sale del botín, y ya nadie puede cogerlo.', boton: 'Quitar',
            hacer: () => this.hacer(() => this.botinSvc.quitarDelBotin(this.idCampana, objeto.id), true),
        };
    }

    // Lo que han cogido

    async devolver(fila: FilaCogida): Promise<void> {
        const devuelve = (cantidad?: number) => this.botinSvc.devolver(this.idCampana, fila.de!.id, this.que(fila, cantidad));
        const campos = this.camposDe(fila);
        if (campos.length < 1) {
            await this.hacer(() => devuelve());
            return;
        }
        this.pregunta = {
            titulo: 'Devolver al botín', texto: this.nombreConDueno(fila), campos, boton: 'Devolver',
            hacer: ({ numeros }) => this.hacer(() => devuelve(numeros['cantidad']), true),
        };
    }

    async pasar(fila: FilaCogida): Promise<void> {
        await this.preguntarAQuien({
            titulo: 'Pasar a otro', texto: this.nombreConDueno(fila), leyenda: 'Para quién', boton: 'Pasar', sin: fila.de!.id, campos: this.camposDe(fila),
            hacer: (id, cantidad) => this.botinSvc.corregir(this.idCampana, fila.de!.id, id, this.que(fila, cantidad)),
        });
    }

    quitar(fila: FilaCogida): void {
        this.pregunta = {
            titulo: `¿Quitar ${fila.nombre}?`, texto: `${fila.de!.nombre} se queda sin ello, y no vuelve al botín.`, campos: this.camposDe(fila), boton: 'Quitar',
            hacer: ({ numeros }) => this.hacer(() => this.botinSvc.corregir(this.idCampana, fila.de!.id, null, this.que(fila, numeros['cantidad'])), true),
        };
    }

    // Lo que nadie ha identificado, en el botín o de alguien

    cambiarLoQueVe(objeto: ObjetoDelBotin): void {
        this.pregunta = {
            titulo: objeto.personaje ? 'Cambiar lo que ve' : 'Cambiar lo que ven', texto: nombreDelBotin(objeto), boton: 'Guardar',
            campos: [{ clave: 'parece', etiqueta: 'Lo que parece', tipo: 'texto', valor: mayusculaInicial(objeto.parece), maximo: 100 }],
            hacer: ({ textos }) => this.hacer(() => this.botinSvc.cambiarLoQueParece(this.idCampana, objeto.id, textos['parece']), true),
        };
    }

    /** De un clic, salvo si hay algo que decidir: si descubre que está maldito, o que se le abre la sesión. */
    async identificar(objeto: ObjetoDelBotin): Promise<void> {
        const dueno = objeto.personaje && this.botin?.personajes.find(({ id }) => id === objeto.personaje!.id);
        const maldita = objeto.master?.descubierta ? null : objeto.master?.maldita ?? null;
        const identifica = async (descubrir: boolean) => {
            await this.conSesion(dueno ?? null);
            await this.botinSvc.identificar(this.idCampana, objeto.id, descubrir);
        };
        const seLeAbre = dueno && !dueno.sesionAbierta ? await this.notasDeSesion([dueno]) : null;
        if (!maldita && !seLeAbre) {
            await this.hacer(() => identifica(false));
            return;
        }
        const nombre = nombreDelBotin(objeto);
        this.pregunta = {
            titulo: 'Identificar', texto: [`${nombre}${dueno ? `, de ${dueno.nombre}` : ''}`, seLeAbre?.get(dueno!.id) ?? ''].filter(Boolean).join('. '), maldita: !!maldita, boton: 'Identificar',
            ...(maldita ? {
                opciones: {
                    leyenda: `${dueno?.nombre ?? 'El grupo'} descubre`, aLaVista: true, elegida: 'aparenta',
                    lista: [{ valor: 'aparenta', nombre: 'Lo que aparenta', nota: nombre }, { valor: 'es', nombre: 'Lo que es', nota: maldita.nombre }],
                },
                conjuros: this.botin?.comoSeIdentifica.filter(({ descubreLaMaldicion }) => descubreLaMaldicion) ?? [],
            } : {}),
            hacer: ({ opcion }) => this.hacer(() => identifica(opcion === 'es'), true),
        };
    }

    private filas({ cogido }: BotinDelGrupo, { objetos }: SinIdentificarDeCampana): FilaCogida[] {
        return [
            ...objetos.filter(({ personaje }) => personaje).map(filaSinIdentificar),
            ...cogido.objetos.filter(({ sinIdentificar }) => !sinIdentificar).map(filaIdentificada),
            ...cogido.dinero.map(filaDeDinero),
        ];
    }

    private que(fila: FilaCogida, cantidad?: number): LoQueSeDevuelve {
        return fila.ref ? { objetos: [{ ...fila.ref, ...(cantidad ? { cantidad } : {}) }] } : { po: cantidad };
    }

    /** Cuánto o cuántas, si no es una sola. */
    private camposDe({ ref, cantidad }: Pick<FilaCogida, 'ref' | 'cantidad'>): CampoDePregunta[] {
        if (ref && cantidad < 2)
            return [];
        return [{ clave: 'cantidad', etiqueta: ref ? 'Cuántas' : 'Cuánto (po)', tipo: ref ? 'entero' : 'po', valor: cantidad, maximo: cantidad, deCuantas: true }];
    }

    private nombreConDueno(fila: FilaCogida): string {
        return `${fila.nombre}, de ${fila.de!.nombre}`;
    }

    /** A quién se le da: a quien no tenga una sesión abierta, se le abre al dárselo. */
    private async preguntarAQuien({ titulo, texto, leyenda, boton, sin, campos = [], hacer }: {
        titulo: string; texto: string; leyenda: string; boton: string; sin: number | null; campos?: CampoDePregunta[];
        hacer: (idPersonaje: number, cantidad?: number) => Promise<void>;
    }): Promise<void> {
        const personajes = (this.botin?.personajes ?? []).filter(({ id }) => id !== sin);
        if (personajes.length < 1) {
            this.aviso = { texto: 'No hay ningún otro personaje en la campaña.' };
            return;
        }
        const notas = await this.notasDeSesion(personajes);
        const lista: OpcionDePregunta[] = personajes.map(({ id, nombre }) => ({ valor: id, nombre, nota: notas.get(id) }));
        this.pregunta = {
            titulo, texto, boton, campos, opciones: { leyenda, lista, elegida: lista[0].valor },
            hacer: ({ opcion, numeros }: RespuestaDePregunta) => this.hacer(async () => {
                const personaje = personajes.find(({ id }) => id === opcion)!;
                await this.conSesion(personaje);
                await hacer(personaje.id, numeros['cantidad']);
            }, true),
        };
    }

    private async notasDeSesion(personajes: PersonajeDelBotin[]): Promise<Map<number, string>> {
        const sinSesion = personajes.filter(({ sesionAbierta }) => !sesionAbierta);
        const numeros = await sesionesQueSeAbririan(this.sesiones, sinSesion);
        return new Map(sinSesion.map(({ id }) => [id, numeros.has(id) ? `Se le abre la sesión ${numeros.get(id)}` : 'Se le abre una sesión']));
    }

    /** Lo que se le da se apunta en su sesión: si no tiene ninguna abierta, se le abre. */
    private async conSesion(personaje: PersonajeDelBotin | null): Promise<void> {
        if (!personaje || personaje.sesionAbierta)
            return;
        personaje.sesionAbierta = (await this.sesiones.abrir(personaje.id)).sesion.numero;
    }

    /** Lo que ha cambiado entre medias se dice arriba; desde una pregunta (`preguntando`), lo demás lo enseña ella. */
    private async hacer(accion: () => Promise<unknown>, preguntando = false): Promise<void> {
        if (this.ocupado || !await normasDeCreacionAceptadas(this.usuario))
            return;
        this.ocupado = true;
        this.aviso = null;
        try {
            await accion();
            await this.cargar();
        } catch (error) {
            const entreMedias = haCambiadoElBotin(error);
            if (preguntando && !entreMedias)
                throw error;
            this.aviso = { texto: mensajeDeError(error, 'No se ha podido guardar.') };
            if (entreMedias)
                await this.cargar();
        } finally {
            this.ocupado = false;
        }
    }
}
