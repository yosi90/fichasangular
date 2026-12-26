import { A11yModule } from '@angular/cdk/a11y';
import { NgTemplateOutlet } from '@angular/common';
import { Component, EventEmitter, HostListener, Input, OnInit, Output, ViewChild, ViewContainerRef } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatTooltipModule } from '@angular/material/tooltip';
import { firstValueFrom, take } from 'rxjs';
import { elegirPieza } from 'src/app/components/comercio/elegir-pieza';
import { CatalogoBuscadorComponent, OpcionCatalogo, opcionesDeCatalogo } from 'src/app/components/shared/catalogo-buscador/catalogo-buscador.component';
import { BienDelTesoro, CriaturaDelTesoro, Monedas, ObjetoDelTesoro, PersonajeBreve } from 'src/app/interfaces/botin';
import { MonstruoIndice } from 'src/app/interfaces/monstruo';
import { BotinService } from 'src/app/services/botin.service';
import { CatalogoTiendaService } from 'src/app/services/catalogo-tienda.service';
import { MonstruoService } from 'src/app/services/monstruo.service';
import { TamanoService } from 'src/app/services/tamano.service';
import { nombreDelBotin, textoCriaturas, textoMaldita, textoMonedas, valorDeMonedas } from 'src/app/services/utils/botin-texto';
import { textoPrecio } from 'src/app/services/utils/equipo-texto';
import { mensajeDeError } from 'src/app/services/utils/error-api';
import { toInt } from 'src/app/services/utils/normalizacion';
import {
    SIN_MONEDAS, TesoroEnCurso, detalleDelObjeto, enRevision, noTieneNada, objetoDelCatalogo, parteDelReparto, tesoroEnCurso, tesoroVacio, textoDelAviso, valorDelTesoro,
} from 'src/app/services/utils/tesoro-en-curso';
import { CampoDePregunta, PreguntaBotin, PreguntaBotinComponent } from '../pregunta-botin/pregunta-botin.component';

type OrigenDelTesoro = 'criaturas' | 'nivel' | 'mano';

/** Una criatura de las que se tira el tesoro; las del catálogo, por su id. */
interface CriaturaElegida extends CriaturaDelTesoro {
    nombre: string;
    vd: string;
    cuantas: number;
}

/** Lo que se ha dejado: su reparto, con el que se deshace. */
export interface TesoroDejado {
    idReparto: number;
    nombre: string;
}

const NIVEL_MAXIMO = 40;
const CRIATURAS_COMO_MUCHO = 50;
const LETRAS = 100;

/**
 * Un tesoro nuevo (lienzo «Rol: tesoros del grupo»), a pantalla completa: el máster lo tira (de unas criaturas o de un nivel) o lo
 * pone a mano, lo revisa y lo deja, al grupo o a un personaje en su sesión. Hasta entonces no se guarda nada.
 */
@Component({
    selector: 'app-nuevo-tesoro',
    templateUrl: './nuevo-tesoro.component.html',
    styleUrls: ['./nuevo-tesoro.component.sass'],
    imports: [
        A11yModule, CatalogoBuscadorComponent, FormsModule, MatButtonModule, MatIconModule, MatMenuModule, MatTooltipModule, NgTemplateOutlet, PreguntaBotinComponent,
    ],
})
export class NuevoTesoroComponent implements OnInit {
    @Input({ required: true }) idCampana!: number;
    /** Dónde es: el nombre de la campaña, o «Sira · Sesión 4». */
    @Input() lugar = '';
    /** Quien lo encuentra solo; sin él, es para el grupo. */
    @Input() personaje: PersonajeBreve | null = null;
    @Output() readonly dejado = new EventEmitter<TesoroDejado>();
    @Output() readonly cerrada = new EventEmitter<void>();
    @ViewChild('capa', { read: ViewContainerRef, static: true }) capa!: ViewContainerRef;

    readonly nivelMaximo = NIVEL_MAXIMO;
    readonly cuantasComoMucho = CRIATURAS_COMO_MUCHO;
    readonly letras = LETRAS;
    readonly origenes: readonly { id: OrigenDelTesoro; nombre: string; }[] = [
        { id: 'criaturas', nombre: 'De unas criaturas' }, { id: 'nivel', nombre: 'De un nivel' }, { id: 'mano', nombre: 'A mano' },
    ];
    readonly nombreDelBotin = nombreDelBotin;
    readonly textoDelAviso = textoDelAviso;
    readonly textoMaldita = textoMaldita;
    readonly textoMonedas = textoMonedas;
    readonly textoPrecio = textoPrecio;
    readonly valorDeMonedas = valorDeMonedas;

    origen: OrigenDelTesoro = 'criaturas';
    criaturas: CriaturaElegida[] = [];
    opcionesCriaturas: OpcionCatalogo[] = [];
    nivel: number | null = 1;
    malditos = true;
    nombre = '';
    dinero: number | null = null;
    /** El que se revisa; `null`, aún se elige de dónde sale. */
    tesoro: TesoroEnCurso | null = null;
    /** De qué se ha tirado: «Ogro ×2 y osgo ×2», «Nivel 3». */
    deQue = '';
    ocupado = false;
    abriendoCatalogo = false;
    error = '';
    pregunta: PreguntaBotin | null = null;
    private indice: MonstruoIndice[] = [];
    private tamanos: ReadonlyMap<number, string> = new Map();

    constructor(private botinSvc: BotinService, private monstruos: MonstruoService, private catalogo: CatalogoTiendaService, private tamanoSvc: TamanoService) { }

    ngOnInit(): void {
        void this.leerCatalogos();
    }

    // De dónde sale

    get motivoNoTirar(): string | null {
        if (this.origen === 'nivel')
            return Number.isInteger(Number(this.nivel)) && Number(this.nivel) >= 1 && Number(this.nivel) <= NIVEL_MAXIMO ? null : `El nivel va de 1 a ${NIVEL_MAXIMO}.`;
        if (this.criaturas.length < 1)
            return 'Añade alguna criatura.';
        return this.criaturas.every(({ cuantas }) => Number.isInteger(Number(cuantas)) && cuantas >= 1 && cuantas <= CRIATURAS_COMO_MUCHO)
            ? null : `De cada una, de 1 a ${CRIATURAS_COMO_MUCHO}.`;
    }

    get motivoNoSeguir(): string | null {
        const dinero = Number(this.dinero ?? 0);
        return Number.isFinite(dinero) && dinero >= 0 ? null : 'El dinero no puede ser negativo.';
    }

    async anadirCriatura(id: number): Promise<void> {
        const yaEsta = this.criaturas.find(({ idMonstruo }) => idMonstruo === id);
        const suya = this.indice.find(({ Id }) => Id === id);
        if (yaEsta) {
            yaEsta.cuantas = Math.min(CRIATURAS_COMO_MUCHO, toInt(yaEsta.cuantas, 1) + 1);
        } else if (suya) {
            const criatura: CriaturaElegida = { idMonstruo: id, nombre: suya.Nombre, vd: suya.Valor_desafio, cuantas: 1 };
            this.criaturas = [...this.criaturas, criatura];
            // El tesoro está en su ficha: solo se enseña, la API lo lee ella.
            const ficha = await firstValueFrom(this.monstruos.getMonstruo(id).pipe(take(1))).catch(() => null);
            criatura.tesoro = ficha?.Tesoro ?? '';
        }
    }

    anadirOtraCriatura(): void {
        this.pregunta = {
            titulo: 'Otra criatura', boton: 'Añadir', campos: [
                { clave: 'nombre', etiqueta: 'Nombre', tipo: 'texto', valor: '' },
                { clave: 'vd', etiqueta: 'VD («3» o «1/2»)', tipo: 'texto', valor: '', maximo: 5 },
                { clave: 'tesoro', etiqueta: 'Tesoro', tipo: 'texto', valor: 'Estándar', opcional: true },
            ],
            hacer: async ({ textos }) => {
                this.criaturas = [...this.criaturas, { nombre: textos['nombre'], vd: textos['vd'], tesoro: textos['tesoro'] || 'Estándar', cuantas: 1 }];
            },
        };
    }

    quitarCriatura(criatura: CriaturaElegida): void {
        this.criaturas = this.criaturas.filter((otra) => otra !== criatura);
    }

    async tirar(): Promise<void> {
        if (this.motivoNoTirar)
            return;
        const criaturas = this.criaturas.map(({ idMonstruo, nombre, vd, tesoro, cuantas }) =>
            idMonstruo ? { idMonstruo, cuantas: Number(cuantas) } : { nombre, vd, tesoro, cuantas: Number(cuantas) });
        await this.hacer(async () => {
            const tirado = await this.botinSvc.tirar(this.idCampana, {
                ...(this.origen === 'nivel' ? { nivel: Number(this.nivel) } : { criaturas }), ...(this.malditos ? {} : { malditos: false }),
            });
            this.deQue = this.origen === 'nivel' ? `Nivel ${this.nivel}` : textoCriaturas(this.criaturas);
            this.tesoro = tesoroEnCurso(tirado);
        });
    }

    seguir(): void {
        if (this.motivoNoSeguir)
            return;
        this.deQue = '';
        this.tesoro = tesoroVacio({ ...SIN_MONEDAS, po: Number(this.dinero ?? 0) });
    }

    /** Vuelve a lo que se tira. */
    cambiarQueSeTira(): void {
        this.tesoro = null;
        this.error = '';
    }

    // Revisarlo

    get valor(): ReturnType<typeof valorDelTesoro> {
        return valorDelTesoro(this.tesoro!);
    }

    get sinNada(): boolean {
        return !!this.tesoro && noTieneNada(this.tesoro);
    }

    detalle(objeto: ObjetoDelTesoro): string {
        return detalleDelObjeto(objeto, this.tamanos);
    }

    get titulo(): string {
        return this.tesoro ? this.nombre.trim() || 'Tesoro' : 'Nuevo tesoro';
    }

    get seTira(): boolean {
        return this.origen !== 'mano';
    }

    cambiarNombre(): void {
        this.pregunta = {
            titulo: 'Cambiar el nombre', boton: 'Guardar', campos: [{ clave: 'nombre', etiqueta: 'Nombre', tipo: 'texto', valor: this.nombre, opcional: true, maximo: LETRAS }],
            hacer: async ({ textos }) => { this.nombre = textos['nombre']; },
        };
    }

    cambiarMonedas(): void {
        const { monedas } = this.tesoro!;
        const campo = (clave: keyof Monedas, etiqueta: string): CampoDePregunta => ({ clave, etiqueta, tipo: 'entero', valor: monedas[clave], opcional: true });
        this.pregunta = {
            titulo: 'Dinero', boton: 'Guardar',
            campos: [campo('ppt', 'Piezas de platino (ppt)'), { ...campo('po', 'Piezas de oro (po)'), tipo: 'po' }, campo('pp', 'Piezas de plata (pp)'), campo('pc', 'Piezas de cobre (pc)')],
            hacer: async ({ numeros }) => { this.tesoro!.monedas = { ...SIN_MONEDAS, ...numeros }; },
        };
    }

    quitarMonedas(): void {
        this.tesoro!.monedas = { ...SIN_MONEDAS };
    }

    cambiarBien(bien: BienDelTesoro): void {
        this.pregunta = {
            titulo: bien.nombre, boton: 'Guardar', campos: [
                { clave: 'nombre', etiqueta: 'Nombre', tipo: 'texto', valor: bien.nombre, maximo: LETRAS }, { clave: 'valor', etiqueta: 'Vale (po)', tipo: 'po', valor: bien.valor },
            ],
            hacer: async ({ textos, numeros }) => { Object.assign(bien, { nombre: textos['nombre'], valor: numeros['valor'] }); },
        };
    }

    quitar(cosa: BienDelTesoro | ObjetoDelTesoro): void {
        this.poner(cosa, [], []);
    }

    /** Otra de su categoría en su lugar; un pergamino con varios conjuros son varias. */
    async tirarOtra(cosa: BienDelTesoro | ObjetoDelTesoro): Promise<void> {
        await this.hacer(async () => {
            const { bienes, objetos } = await this.botinSvc.tirarOtra(this.idCampana, 'tipo' in cosa ? cosa.tipo : cosa.categoria, this.malditos);
            this.poner(cosa, bienes, objetos);
        });
    }

    async cambiarObjeto(objeto: ObjetoDelTesoro): Promise<void> {
        const otro = await this.delCatalogo(`En lugar de ${objeto.nombre}`);
        if (otro)
            this.poner(objeto, [], [otro]);
    }

    async anadirDelCatalogo(): Promise<void> {
        const objeto = await this.delCatalogo('Una pieza para el tesoro');
        if (objeto)
            this.tesoro!.objetos.push(enRevision(objeto));
    }

    anadirSinFicha(): void {
        this.pregunta = {
            titulo: 'Algo sin ficha', boton: 'Añadir', campos: [
                { clave: 'nombre', etiqueta: 'Qué es', tipo: 'texto', valor: '', maximo: LETRAS }, { clave: 'cantidad', etiqueta: 'Cuántas', tipo: 'entero', valor: 1 },
                { clave: 'valor', etiqueta: 'Vale, en total (po)', tipo: 'po', valor: null, opcional: true },
            ],
            hacer: async ({ textos, numeros }) => {
                this.tesoro!.objetos.push(enRevision({
                    categoria: '', pieza: null, nombre: textos['nombre'], valor: numeros['valor'], cantidad: numeros['cantidad'], magica: false, maldita: null, notas: [], parece: '',
                }));
            },
        };
    }

    /** Cambia una cosa por otras (o por ninguna), en su sitio. */
    private poner(cosa: BienDelTesoro | ObjetoDelTesoro, bienes: BienDelTesoro[], objetos: ObjetoDelTesoro[]): void {
        const tesoro = this.tesoro!;
        const suBien = tesoro.bienes.indexOf(cosa as BienDelTesoro);
        const suObjeto = tesoro.objetos.findIndex((objeto) => objeto === cosa);
        if (suBien >= 0)
            tesoro.bienes.splice(suBien, 1, ...bienes);
        else
            tesoro.bienes.push(...bienes);
        if (suObjeto >= 0)
            tesoro.objetos.splice(suObjeto, 1, ...objetos.map(enRevision));
        else
            tesoro.objetos.push(...objetos.map(enRevision));
    }

    private async delCatalogo(titulo: string): Promise<ObjetoDelTesoro | null> {
        if (this.ocupado || this.abriendoCatalogo)
            return null;
        this.abriendoCatalogo = true;
        try {
            const pieza = await elegirPieza(this.capa, this.catalogo, { titulo });
            return pieza && objetoDelCatalogo(pieza);
        } finally {
            this.abriendoCatalogo = false;
        }
    }

    // Dejarlo

    async dejar(): Promise<void> {
        const { tesoro, personaje } = this;
        if (!tesoro || this.sinNada)
            return;
        const nombre = this.nombre.trim();
        const parte = parteDelReparto(tesoro);
        await this.hacer(async () => {
            const idReparto = await this.botinSvc.repartir(this.idCampana, {
                ...(nombre ? { concepto: nombre } : {}), ...(personaje ? { reparto: [{ idPersonaje: personaje.id, ...parte }] } : { fondo: parte }),
            });
            this.dejado.emit({ idReparto, nombre });
        });
    }

    /** Antes de perder lo que ya se ha tirado, pregunta. */
    cerrar(): void {
        if (this.ocupado)
            return;
        if (!this.tesoro || this.sinNada) {
            this.cerrada.emit();
            return;
        }
        this.pregunta = {
            titulo: '¿Salir sin dejarlo?', texto: 'Este tesoro no se guarda: si sales, se pierde.', boton: 'Salir',
            hacer: async () => { setTimeout(() => this.cerrada.emit()); },
        };
    }

    /** Esc es de lo que haya encima: el catálogo, una pregunta o un menú. */
    @HostListener('document:keydown.escape', ['$event'])
    alPulsarEscape(evento: Event): void {
        if (!evento.defaultPrevented && !this.abriendoCatalogo && !this.pregunta)
            this.cerrar();
    }

    private async leerCatalogos(): Promise<void> {
        void firstValueFrom(this.tamanoSvc.getTamanos().pipe(take(1))).then((tamanos) => {
            this.tamanos = new Map(tamanos.map(({ Id, Nombre }) => [Id, Nombre]));
        }).catch(() => undefined);
        this.indice = await firstValueFrom(this.monstruos.getMonstruosIndice().pipe(take(1))).catch(() => []);
        this.opcionesCriaturas = opcionesDeCatalogo(this.indice);
    }

    private async hacer(accion: () => Promise<void>): Promise<void> {
        if (this.ocupado)
            return;
        this.ocupado = true;
        this.error = '';
        try {
            await accion();
        } catch (error) {
            this.error = mensajeDeError(error, 'No se ha podido guardar.');
        } finally {
            this.ocupado = false;
        }
    }
}
