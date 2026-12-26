import { Directive, inject, Input, OnDestroy, OnInit, ViewChild, ViewContainerRef } from '@angular/core';
import { Auth } from '@angular/fire/auth';
import { HuecoDeSelectores } from 'src/app/components/sesiones/hueco-selectores';
import { MismaCuenta } from 'src/app/components/sesiones/misma-cuenta';
import {
    conElPasoDeConjurosDeDotes, confirmarEmpezarDeNuevo, PasoDelMotor, pasosDelMotor, pgDeLosDgsNuevos, resolverDotesPendientes, resolverIncrementoPendiente,
} from 'src/app/components/sesiones/pasos-con-selectores';
import { SIN_TIRADAS, TiradasDeDgs, tiradaElegidaDe } from 'src/app/components/sesiones/tirada-de-dgs/tirada-de-dgs.component';
import { Personaje } from 'src/app/interfaces/personaje';
import { PersonajeCreateRequestDto } from 'src/app/interfaces/personajes-api';
import { SesionPersonaje } from 'src/app/interfaces/sesiones';
import { CampanaService } from 'src/app/services/campana.service';
import { MotorDesdeFichaService } from 'src/app/services/motor-desde-ficha.service';
import { NivelDeDragonTomado, NuevoPersonajeService } from 'src/app/services/nuevo-personaje.service';
import { RazaService } from 'src/app/services/raza.service';
import { SesionesService } from 'src/app/services/sesiones.service';
import { SubidaNivelPuertaService } from 'src/app/services/subida-nivel-puerta.service';
import { CambioPlantilla, PgPlantilla } from 'src/app/services/utils/adquirir-plantilla';
import { modConstitucionQueCuenta } from 'src/app/services/utils/caracteristicas';
import { toInt } from 'src/app/services/utils/normalizacion';
import { sumarAlTotalDePg } from 'src/app/services/utils/puntos-golpe';
import { fichaConLoDelMotor } from 'src/app/services/utils/subida-nivel';
import { mensajeDeError } from 'src/app/services/utils/error-api';

/** Los pasos que comparten el nivel de dragón y los DG raciales; cada pestaña puede añadir los suyos (`dgs`). */
export type PasoDeDgsNuevos = PasoDelMotor | 'resumen';

/**
 * Lo común de las pestañas que suman DG raciales a una ficha en una sesión, sin subir una clase: el nivel de dragón
 * (`app-nivel-de-dragon`) y añadir DG raciales (`app-anadir-dg-raciales`). Las dos usan el motor de la creación en su propia
 * instancia (`MotorDesdeFichaService`), con su raza de antes y la nueva (`NuevoPersonajeService.tomarNivelDeDragon` o
 * `tomarAvanceDg`), y los mismos pasos con los selectores de la creación: el incremento y las dotes por sus DG totales, sus
 * PG (una tirada por DG nuevo, nunca al máximo), sus rangos y los conjuros de su lanzamiento racial si sube, y el resumen
 * antes de guardar. Cada una pone cómo carga, qué raza toma, su resumen y su petición.
 */
@Directive()
export abstract class DgsNuevosEnSesion<P extends string> implements OnInit, OnDestroy {
    @Input() idPersonaje = 0;
    /** Lo que hace la pestaña al terminar o cancelar (la cierra). */
    @Input() alTerminar: (() => void) | null = null;

    @ViewChild('modalHost', { read: ViewContainerRef }) modalHost?: ViewContainerRef;

    readonly svc = inject(NuevoPersonajeService);
    protected readonly sesionesSvc = inject(SesionesService);
    protected readonly puerta = inject(SubidaNivelPuertaService);
    protected readonly campanaSvc = inject(CampanaService);
    protected readonly motor = inject(MotorDesdeFichaService);
    protected readonly razaSvc = inject(RazaService);

    cargando = true;
    guardando = false;
    error = '';
    abstract paso: P;
    abstract pasos: P[];

    pj: Personaje | null = null;
    entrada: PersonajeCreateRequestDto | null = null;
    sesion: SesionPersonaje | null = null;

    tiradasPermitidas = 1;
    /** Las tiradas de sus DG nuevos (cada una, todos a la vez) y la que se queda (`app-tirada-de-dgs`). */
    tiradas: TiradasDeDgs = SIN_TIRADAS;
    pg: PgPlantilla | null = null;
    cambios: CambioPlantilla[] = [];

    protected antes: PersonajeCreateRequestDto | null = null;
    /** Los PG de sus aptitudes al empezar (`pgDeAptitudes`: Ignorar castigo), para sumar lo que cambian. */
    protected pgAptitudesAntes = 0;
    protected pjAntes: Personaje | null = null;
    protected tomado: NivelDeDragonTomado | null = null;
    private carasRacialAntes = 0;
    private modConAntes = 0;
    /** La cuenta con la que se abrió: lo que llega después de cerrarla o de cambiar de cuenta se descarta. */
    protected readonly cuenta = new MismaCuenta(inject(Auth));
    protected readonly selectores = new HuecoDeSelectores(() => this.modalHost);

    /** El nombre de cada paso en la fila de pasos. */
    protected abstract readonly nombresDePasos: Record<P, string>;
    /** «No se ha podido preparar el nivel de dragón.», el mensaje si falla prepararlo. */
    protected abstract readonly noSePrepara: string;
    /** «No se ha podido subir el nivel de dragón.», el mensaje si falla guardarlo. */
    protected abstract readonly noSeGuarda: string;
    /** Lo que se pierde al empezar de nuevo. */
    protected abstract readonly seEmpiezaDeNuevo: string;

    abstract get dgsNuevos(): number;
    /** Lee la ficha de la sesión y prepara el motor (`preparar`). */
    protected abstract cargar(): Promise<void>;
    /** El motor con su ficha (`fotoDelMotor`) y el primer paso. */
    protected abstract preparar(): Promise<void>;
    protected abstract prepararResumen(): void;
    /** Ya se puede guardar (además de tener la sesión y las tiradas). */
    protected abstract puedeGuardar(): boolean;
    /** La petición de la pestaña, con `fichaDelMotor()` y las tiradas elegidas. */
    protected abstract enviar(): Promise<unknown>;

    ngOnInit(): void {
        void this.cargar();
    }

    ngOnDestroy(): void {
        this.cuenta.destruir();
        this.selectores.cerrar();
    }

    get puedeSeguirPg(): boolean {
        return this.dgsNuevos < 1 || this.tiradas.elegida !== null;
    }

    /** El texto de cada paso en la fila de pasos (`app-pasos-sesion`), con su número. */
    readonly etiquetaPaso = (paso: P): string => `${this.pasos.indexOf(paso) + 1} · ${this.nombresDePasos[paso]}`;

    /** La ficha de antes en el motor: lo que se compara al guardar, el resumen y la base de los PG. */
    protected async fotoDelMotor(): Promise<void> {
        await this.motor.hidratar(this.svc, this.pj!, this.entrada!);
        this.antes = this.motor.cuerpoDelMotor(this.svc, this.entrada!);
        this.pgAptitudesAntes = this.svc.pgDeAptitudes();
        this.pjAntes = JSON.parse(JSON.stringify(this.svc.PersonajeCreacion));
        this.carasRacialAntes = this.svc.carasDadoGolpeRacial();
        this.modConAntes = modConstitucionQueCuenta(this.svc.PersonajeCreacion);
    }

    /** Los pasos que le tocan con la raza ya tomada: siempre los PG; los rangos, si los hay; y el resumen. */
    protected pasosTrasTomar(conRangos: boolean): PasoDeDgsNuevos[] {
        const conjuros = this.svc.hayLanzamientoRacialPendiente() || this.svc.conjurosDeDotesPendientes().length > 0;
        return [...pasosDelMotor(this.svc, { pg: true, habilidades: conRangos, conjuros }), 'resumen'];
    }

    // --- Los pasos -----------------------------------------------------------------------------------------------------

    async siguiente(): Promise<void> {
        await this.entrar(this.pasos[this.pasos.indexOf(this.paso) + 1] ?? 'resumen' as P);
    }

    protected async entrar(paso: P): Promise<void> {
        this.paso = paso;
        if (paso === 'incremento') {
            await resolverIncrementoPendiente(this.svc, this.selectores, 'Incremento de característica por sus DG nuevos');
            await this.siguiente();
        } else if (paso === 'pg')
            this.calcularPg();
        else if (paso === 'habilidades') {
            // Con la Inteligencia ya elegida (el incremento va antes): los de sus DG nuevos y, en el nivel de dragón, los
            // retroactivos de su Inteligencia nueva.
            if (!this.svc.iniciarDistribucionHabilidadesDelNivelDeDragon(this.tomado!))
                await this.saltar(paso);
        } else if (paso === 'dotes') {
            if (await resolverDotesPendientes(this.svc, this.selectores)) {
                // Los conocidos de más de una dote recién elegida (Conocimiento de conjuros), en su paso.
                this.pasos = conElPasoDeConjurosDeDotes(this.svc, this.pasos);
                await this.siguiente();
            }
        } else if (paso === 'conjuros') {
            this.svc.iniciarSesionLanzamientoRacial('clases');
            this.svc.abrirConjurosDeDotesEnLaSesion('clases');
            if (!this.svc.getConjurosSesionActual().activa)
                await this.saltar(paso);
        } else if (paso === 'resumen') {
            // Con las dotes ya elegidas: sus PG.
            this.calcularPg();
            this.prepararResumen();
        }
    }

    /** Un paso que al final no tiene nada que elegir: se quita y se sigue con el de después. */
    private async saltar(paso: P): Promise<void> {
        const i = this.pasos.indexOf(paso);
        this.pasos = this.pasos.filter((p) => p !== paso);
        await this.entrar(this.pasos[i] ?? 'resumen' as P);
    }

    // PG
    alTirar(estado: TiradasDeDgs): void {
        this.tiradas = estado;
        this.calcularPg();
    }

    protected get tiradasElegidas(): number[] {
        return tiradaElegidaDe(this.tiradas);
    }

    /** Lo que suman o restan a sus PG, además de sus DG (los PG adicionales del constructo por su tamaño). */
    protected get pgAdicionales(): number {
        return 0;
    }

    /**
     * Sus PG: los de antes (con la Constitución nueva en todos sus DG, que es retroactiva) y los de sus DG nuevos (cada uno
     * con su tirada y su Constitución, al menos 1), como la plantilla adquirida, `pgAdicionales` y lo que dan las dotes
     * (`cambioDePgPorLasDotes`).
     */
    protected calcularPg(): void {
        if (!this.entrada)
            return;
        const dgsAntes = this.svc.nivelDeProgresionDe(this.pj);
        const pg = pgDeLosDgsNuevos(this.svc, {
            entrada: this.entrada, dgsAntes, modConAntes: this.modConAntes,
            carasRacialAntes: this.carasRacialAntes, tiradas: this.tiradasElegidas,
        });
        // Lo que dan las dotes: las nuevas con todos sus DG, y las de antes por sus DG nuevos; y lo que cambian los de sus
        // aptitudes (Ignorar castigo, `Extra_da_pg`).
        const adicionales = this.pgAdicionales + (this.antes ? this.svc.cambioDePgPorLasDotes(this.antes, dgsAntes,
            this.motor.cuerpoDelMotor(this.svc, this.entrada), dgsAntes + this.dgsNuevos) : 0)
            + this.svc.pgDeAptitudes() - this.pgAptitudesAntes;
        this.pg = sumarAlTotalDePg(pg, adicionales);
    }

    // Habilidades (la tabla es `app-reparto-rangos`, la de la subida)
    cerrarHabilidades(): void {
        if (!this.svc.puedeCerrarDistribucionHabilidades())
            return;
        this.svc.cerrarDistribucionHabilidades();
        void this.siguiente();
    }

    // Conjuros (la lista es `app-conjuros-del-nivel`): si sus DG nuevos suben su lanzamiento racial
    cerrarConjuros(): void {
        if (!this.svc.puedeCerrarSesionConjuros())
            return;
        this.svc.cerrarSesionConjuros();
        void this.siguiente();
    }

    // --- El guardado ---------------------------------------------------------------------------------------------------

    /** La `entrada` con lo que cambia el motor y sus PG; cada pestaña le pone lo suyo de `personaje`. */
    protected fichaDelMotor(): PersonajeCreateRequestDto {
        return fichaConLoDelMotor({
            entrada: this.entrada!,
            antes: this.antes!,
            despues: this.motor.cuerpoDelMotor(this.svc, this.entrada!),
            puntosGolpe: this.pg?.total ?? toInt(this.entrada?.personaje.puntosGolpe),
        });
    }

    async guardar(): Promise<void> {
        if (this.guardando || !this.sesion || !this.puedeSeguirPg || !this.puedeGuardar())
            return;
        this.guardando = true;
        this.error = '';
        try {
            await this.enviar();
            if (!this.cuenta.sigue())
                return;
            this.puerta.subidaHecha(this.idPersonaje);
            this.alTerminar?.();
        } catch (error: any) {
            if (!this.cuenta.sigue())
                return;
            this.error = mensajeDeError(error, this.noSeGuarda);
            if (`${error?.field ?? ''}`.startsWith('pg'))
                this.paso = 'pg' as P;
        } finally {
            this.guardando = false;
        }
    }

    async descartar(): Promise<void> {
        if (!await confirmarEmpezarDeNuevo('Empezar de nuevo', this.seEmpiezaDeNuevo))
            return;
        this.tiradas = SIN_TIRADAS;
        this.pg = null;
        this.cambios = [];
        this.error = '';
        try {
            await this.preparar();
        } catch (error: any) {
            this.error = mensajeDeError(error, this.noSePrepara);
        }
    }

    cancelar(): void {
        this.alTerminar?.();
    }
}
