import { CommonModule } from '@angular/common';
import { Component, Input, OnDestroy, OnInit, ViewChild, ViewContainerRef } from '@angular/core';
import { Auth } from '@angular/fire/auth';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { ComparacionAvanceDgComponent, ParAvanceDg } from 'src/app/components/detalles/comparacion-avance-dg/comparacion-avance-dg.component';
import { CreacionAvanceDgComponent } from 'src/app/components/nuevo-personaje/marco/creacion-avance-dg.component';
import { ConjurosDelNivelComponent } from 'src/app/components/sesiones/conjuros-del-nivel/conjuros-del-nivel.component';
import { HuecoDeSelectores } from 'src/app/components/sesiones/hueco-selectores';
import { MismaCuenta } from 'src/app/components/sesiones/misma-cuenta';
import { confirmarEmpezarDeNuevo, resolverDotesPendientes, resolverIncrementoPendiente, tiradasPermitidasDe } from 'src/app/components/sesiones/pasos-con-selectores';
import { PasosSesionComponent } from 'src/app/components/sesiones/pasos-sesion/pasos-sesion.component';
import { RepartoRangosComponent } from 'src/app/components/sesiones/reparto-rangos/reparto-rangos.component';
import { SIN_TIRADAS, TiradaDeDgsComponent, TiradasDeDgs, tiradaElegidaDe } from 'src/app/components/sesiones/tirada-de-dgs/tirada-de-dgs.component';
import { AvanceDgDisponiblePersonaje, OpcionAvanceDgDisponible, Personaje } from 'src/app/interfaces/personaje';
import { PersonajeCreateRequestDto } from 'src/app/interfaces/personajes-api';
import { AvanceDgRaza, Raza } from 'src/app/interfaces/raza';
import { SesionPersonaje } from 'src/app/interfaces/sesiones';
import { CampanaService } from 'src/app/services/campana.service';
import { MotorDesdeFichaService } from 'src/app/services/motor-desde-ficha.service';
import { NivelDeDragonTomado, NuevoPersonajeService } from 'src/app/services/nuevo-personaje.service';
import { RazaService } from 'src/app/services/raza.service';
import { SesionesService } from 'src/app/services/sesiones.service';
import { SubidaNivelPuertaService } from 'src/app/services/subida-nivel-puerta.service';
import { CambioPlantilla, PgPlantilla, puntosGolpeTrasPlantilla } from 'src/app/services/utils/adquirir-plantilla';
import { esRazaMutadaAdquirible, MOMENTO_DESPUES } from 'src/app/services/utils/adquirir-raza-mutada';
import { avisosDelAvanceDg } from 'src/app/services/utils/avance-dg';
import { caracteristicasDelAvanceDg, FilaAvanceDg } from 'src/app/services/utils/avance-dg-comparacion';
import { cambiosDelAvanceDg, filasDelAvanceEnLaSesion, loQueEligeDespues, pasosDeLaOpcion } from 'src/app/services/utils/avance-dg-sesion';
import { modConstitucionQueCuenta } from 'src/app/services/utils/caracteristicas';
import { codigoDeError, mensajeDeError } from 'src/app/services/utils/error-api';
import { toInt } from 'src/app/services/utils/normalizacion';
import { fichaConLoDelMotor } from 'src/app/services/utils/subida-nivel';
import { textoVd } from 'src/app/services/utils/tipo-personaje';

export type PasoDgRacial = 'dgs' | 'incremento' | 'pg' | 'habilidades' | 'dotes' | 'conjuros' | 'resumen';

/**
 * Añadir DG raciales en una sesión (API 1.36.0; fase 5 de personajes, tanda 5c; *Manual de monstruos*, págs. 290-294;
 * contrato: `personajes.md`, «Añadir DG raciales en una sesión»; lienzo «Rol: añadir DG raciales en una sesión», A1). Un
 * PNJ cuya raza (o, con una raza mutada, su base) avanza por DG suma DG raciales hasta uno de los totales de su avance
 * (`avanceDgDisponible` de la ficha). El paso «DG» es el selector de la creación agrupado por tamaño
 * (`app-creacion-avance-dg`) y, al elegir, lo que cambia frente a la ficha de ahora (`app-comparacion-avance-dg`, la del
 * bloque «Avance» del monstruo), lo que elige después y los avisos de lo que no se calcula. Después, como el nivel de dragón
 * (`MotorDesdeFichaService` y `NuevoPersonajeService.tomarAvanceDg`): el incremento y las dotes en los selectores de la
 * creación, los PG con una tirada por DG nuevo, los rangos de sus DG nuevos y el resumen, antes de guardar
 * (`POST /personajes/{id}/niveles/dg-racial`). No pide ni gasta PX. Las piezas y el aspecto son los de la subida
 * (`subir-nivel.component.sass`). Se abre desde «Añadir DG raciales» del historial
 * (`SubidaNivelPuertaService.solicitar(id, 'dgRacial')`) en su pestaña, «DG raciales: <nombre>».
 */
@Component({
    selector: 'app-anadir-dg-raciales',
    standalone: true,
    imports: [CommonModule, ComparacionAvanceDgComponent, ConjurosDelNivelComponent, CreacionAvanceDgComponent, MatButtonModule, MatIconModule, PasosSesionComponent,
        RepartoRangosComponent, TiradaDeDgsComponent],
    templateUrl: './anadir-dg-raciales.component.html',
    styleUrls: ['../subir-nivel/subir-nivel.component.sass'],
    providers: [NuevoPersonajeService],
})
export class AnadirDgRacialesComponent implements OnInit, OnDestroy {
    @Input() idPersonaje = 0;
    /** Lo que hace la pestaña al terminar o cancelar (la cierra). */
    @Input() alTerminar: (() => void) | null = null;

    @ViewChild('modalHost', { read: ViewContainerRef }) modalHost?: ViewContainerRef;

    cargando = true;
    guardando = false;
    error = '';
    paso: PasoDgRacial = 'dgs';
    pasos: PasoDgRacial[] = pasosDeLaOpcion(null);
    /** Se ha empezado a elegir lo que dan sus DG nuevos (después del paso «DG»). */
    tomados = false;

    pj: Personaje | null = null;
    entrada: PersonajeCreateRequestDto | null = null;
    sesion: SesionPersonaje | null = null;
    /** Hasta dónde puede avanzar (`avanceDgDisponible` de la ficha de la sesión). */
    disponible: AvanceDgDisponiblePersonaje | null = null;
    /** Las opciones para el selector (las de `disponible`, con la forma de `Avance_dg`). */
    avanceDg: AvanceDgRaza | null = null;

    /** Los DG que se miran y su opción. */
    dgsElegidos: number | null = null;
    opcion: OpcionAvanceDgDisponible | null = null;
    /** Su raza con los DG de ahora y con los elegidos (cuando llega), como las da la API. */
    private actual: Raza | null = null;
    nueva: Raza | null = null;
    cargandoNueva = false;
    errorNueva: string | null = null;
    filas: FilaAvanceDg[] = [];
    caracteristicas: ParAvanceDg[] = [];
    loQueElige: ParAvanceDg[] = [];
    avisos: string[] = [];

    tiradasPermitidas = 1;
    /** Las tiradas de sus DG nuevos (cada una, todos a la vez) y la que se queda (`app-tirada-de-dgs`). */
    tiradas: TiradasDeDgs = SIN_TIRADAS;
    pg: PgPlantilla | null = null;
    cambios: CambioPlantilla[] = [];

    private antes: PersonajeCreateRequestDto | null = null;
    private pjAntes: Personaje | null = null;
    private carasRacialAntes = 0;
    private modConAntes = 0;
    private tomado: NivelDeDragonTomado | null = null;
    private peticionNueva = 0;
    /** La cuenta con la que se abrió: lo que llega después de cerrarla o de cambiar de cuenta se descarta. */
    private readonly cuenta: MismaCuenta;
    private readonly selectores = new HuecoDeSelectores(() => this.modalHost);

    constructor(
        public svc: NuevoPersonajeService,
        auth: Auth,
        private sesionesSvc: SesionesService,
        private puerta: SubidaNivelPuertaService,
        private campanaSvc: CampanaService,
        private motor: MotorDesdeFichaService,
        private razaSvc: RazaService,
    ) {
        this.cuenta = new MismaCuenta(auth);
    }

    ngOnInit(): void {
        void this.cargar();
    }

    ngOnDestroy(): void {
        this.cuenta.destruir();
        this.selectores.cerrar();
    }

    /** Ya tiene los DG máximos de su avance: sin pasos ni selector. */
    get alMaximo(): boolean {
        return !!this.disponible && this.disponible.opciones.length < 1;
    }

    get dgsNuevos(): number {
        return Math.max(0, toInt(this.opcion?.dgsAnadidos));
    }

    get carasNuevos(): number {
        return Math.max(0, toInt(this.disponible?.dado));
    }

    /** «VD 4» y, con unos DG elegidos, «VD 4 → 6». */
    get textoVd(): string {
        const ahora = this.pj?.vd ?? null;
        const antes = ahora === null ? '—' : textoVd(ahora);
        return this.opcion && this.opcion.vd !== null && this.opcion.vd !== ahora ? `VD ${antes} → ${textoVd(this.opcion.vd)}` : `VD ${antes}`;
    }

    /** «Ahora: 4 DG · Mediano · VD 4». */
    get notaAhora(): string {
        const vd = this.pj?.vd ?? null;
        return ['Ahora: ' + `${toInt(this.disponible?.dgs)} DG`, `${this.pj?.Tamano_efectivo?.nombre ?? this.actual?.Tamano?.Nombre ?? ''}`.trim(), vd === null ? '' : `VD ${textoVd(vd)}`]
            .filter((t) => !!t).join(' · ');
    }

    /** La raza con los DG elegidos, si ya llegó y es la de esos DG. */
    private get nuevaElegida(): Raza | null {
        return !this.cargandoNueva && this.nueva && toInt(this.nueva.Avance?.Dgs) === this.dgsElegidos ? this.nueva : null;
    }

    get puedeContinuarDgs(): boolean {
        return !!this.opcion && this.opcion.admitida && !!this.nuevaElegida && !!this.actual;
    }

    get puedeSeguirPg(): boolean {
        return this.dgsNuevos < 1 || this.tiradas.elegida !== null;
    }

    get textoCalculando(): string {
        return this.cargandoNueva && this.dgsElegidos ? `Calculando el avance a ${this.dgsElegidos} DG` : '';
    }

    /** El texto de cada paso en la fila de pasos (`app-pasos-sesion`), con su número. */
    readonly etiquetaPaso = (paso: PasoDgRacial): string => {
        const nombres: Record<PasoDgRacial, string> = {
            dgs: 'DG', incremento: 'Incremento', pg: 'Puntos de golpe', habilidades: 'Habilidades', dotes: 'Dotes', conjuros: 'Conjuros',
            resumen: 'Resumen',
        };
        return `${this.pasos.indexOf(paso) + 1} · ${nombres[paso]}`;
    };

    // --- Carga -------------------------------------------------------------------------------------------------------

    private async cargar(): Promise<void> {
        this.cargando = true;
        this.error = '';
        this.cuenta.fijar();
        try {
            const leida = await this.motor.cargarSesionDeJuego(this.svc, this.idPersonaje, () => this.cuenta.sigue(), {
                sinPermiso: 'Solo su dueño o el máster de su campaña pueden añadirle DG raciales.',
                sinSesion: 'Para añadir DG raciales hace falta una sesión de juego abierta: ábrela desde el historial.',
            });
            if (!leida)
                return;
            const { cargada } = leida;
            this.sesion = cargada.sesion;
            this.entrada = cargada.entrada;
            this.pj = cargada.pj;
            const disponible = cargada.pj?.AvanceDgDisponible ?? null;
            if (!disponible)
                throw new Error('Su raza no avanza por DG: solo un PNJ cuya raza avanza puede añadir DG raciales.');
            this.disponible = disponible;
            this.avanceDg = avanceDgDelSelector(disponible);
            if (this.alMaximo)
                return;
            this.tiradasPermitidas = await tiradasPermitidasDe(this.entrada, this.campanaSvc);
            if (!this.cuenta.sigue())
                return;
            await this.preparar();
        } catch (error: any) {
            this.error = `${error?.message ?? ''}`.trim() || 'No se han podido preparar los DG raciales.';
        } finally {
            this.cargando = false;
        }
    }

    /** El motor con su ficha y su raza con los DG de ahora, de vuelta al paso «DG». */
    private async preparar(): Promise<void> {
        await this.motor.hidratar(this.svc, this.pj!, this.entrada!);
        this.antes = this.motor.cuerpoDelMotor(this.svc, this.entrada!);
        this.pjAntes = JSON.parse(JSON.stringify(this.svc.PersonajeCreacion));
        this.carasRacialAntes = this.svc.carasDadoGolpeRacial();
        this.modConAntes = modConstitucionQueCuenta(this.svc.PersonajeCreacion);
        this.actual ??= await this.razaConDgs(null);
        this.tomado = null;
        this.tomados = false;
        this.paso = 'dgs';
        this.pasos = pasosDeLaOpcion(this.opcion);
    }

    /**
     * Su raza con unos DG (`null`, los de ahora), como la da la API: la avanzada (`GET /razas/{id}/avance-dg/{dgs}`) o, con
     * una raza mutada, la combinada sobre su base avanzada (`GET /razas/{id}/sobre/{idBase}?dgsAvance=`, con el momento en
     * que se adquiere la mutada). Sin avanzar y sin raza mutada, la del motor (la del catálogo).
     */
    private async razaConDgs(dgs: number | null): Promise<Raza> {
        const idRaza = toInt(this.entrada?.personaje?.idRaza);
        const idBase = toInt(this.entrada?.personaje?.idRazaBase);
        const ahora = toInt(this.entrada?.personaje?.dgsRacialesAvance);
        if (idBase > 0 && idBase !== idRaza) {
            const momento = esRazaMutadaAdquirible(this.svc.RazaSeleccionada) ? MOMENTO_DESPUES : null;
            return this.razaSvc.getRazaSobreBase(idRaza, idBase, null, momento, dgs ?? (ahora > 0 ? ahora : null));
        }
        if (dgs !== null)
            return this.razaSvc.getRazaAvanzada(idRaza, dgs);
        const delMotor = this.svc.RazaSeleccionada;
        if (!delMotor)
            throw new Error('No se ha podido leer su raza.');
        return JSON.parse(JSON.stringify(delMotor));
    }

    // --- El paso «DG» ------------------------------------------------------------------------------------------------

    /** Mira esos DG: pide su raza con ellos a la API y pinta lo que cambia (lo de la petición más reciente). */
    async elegir(dgs: number): Promise<void> {
        const opcion = this.disponible?.opciones.find((o) => o.dgs === dgs) ?? null;
        if (!opcion || this.tomados)
            return;
        const peticion = ++this.peticionNueva;
        this.dgsElegidos = dgs;
        this.opcion = opcion;
        this.pasos = pasosDeLaOpcion(opcion);
        this.loQueElige = loQueEligeDespues(opcion, this.carasNuevos);
        this.nueva = null;
        this.errorNueva = null;
        this.cargandoNueva = true;
        this.pintar();
        try {
            const nueva = await this.razaConDgs(dgs);
            if (peticion !== this.peticionNueva || !this.cuenta.sigue())
                return;
            this.nueva = nueva;
        } catch (error) {
            if (peticion !== this.peticionNueva)
                return;
            const porDefecto = `No se ha podido calcular el avance a ${dgs} DG.`;
            // La frase de la API si la trae (un error suyo lleva su código); si no (sin red, sin respuesta), la nuestra.
            this.errorNueva = codigoDeError(error) ? mensajeDeError(error, porDefecto) : porDefecto;
        } finally {
            if (peticion === this.peticionNueva) {
                this.cargandoNueva = false;
                this.pintar();
            }
        }
    }

    reintentar(): void {
        if (this.dgsElegidos !== null)
            void this.elegir(this.dgsElegidos);
    }

    /** Lo que cambia frente a la ficha de ahora, lo del tamaño y los avisos, con la raza ya elegida. */
    private pintar(): void {
        const nueva = this.nuevaElegida;
        const actual = this.actual;
        this.filas = nueva && actual ? filasDelAvanceEnLaSesion(actual, nueva, this.pj?.vd, this.opcion?.vd) : [];
        this.caracteristicas = nueva ? caracteristicasDelAvanceDg(nueva.Avance, actual?.Avance ?? null) : [];
        this.avisos = nueva ? avisosDelAvanceDg(nueva.Avance) : [];
    }

    /** «Continuar» del paso «DG»: el motor pasa a la raza con esos DG y salen los pasos que le tocan. */
    async continuar(): Promise<void> {
        const nueva = this.nuevaElegida;
        if (!this.puedeContinuarDgs || !nueva || !this.actual || !this.opcion)
            return;
        this.tomado = this.svc.tomarAvanceDg(this.actual, nueva, this.opcion.dgs);
        if (!this.tomado) {
            this.error = 'No se ha podido pasar su raza a esos DG.';
            return;
        }
        this.error = '';
        this.tomados = true;
        this.pasos = [
            'dgs',
            ...(this.svc.getAumentosCaracteristicaPendientes().length > 0 ? ['incremento' as const] : []),
            'pg',
            'habilidades',
            ...(this.svc.getDotesPendientes().some((d) => d.estado === 'pendiente') ? ['dotes' as const] : []),
            ...(this.svc.hayLanzamientoRacialPendiente() ? ['conjuros' as const] : []),
            'resumen',
        ];
        await this.siguiente();
    }

    // --- Los pasos de después ----------------------------------------------------------------------------------------

    async siguiente(): Promise<void> {
        await this.entrar(this.pasos[this.pasos.indexOf(this.paso) + 1] ?? 'resumen');
    }

    private async entrar(paso: PasoDgRacial): Promise<void> {
        this.paso = paso;
        if (paso === 'incremento') {
            await resolverIncrementoPendiente(this.svc, this.selectores, 'Incremento de característica por sus DG nuevos');
            await this.siguiente();
        } else if (paso === 'pg')
            this.calcularPg();
        else if (paso === 'habilidades') {
            // Con la Inteligencia ya elegida (el incremento va antes): los de sus DG nuevos.
            if (!this.svc.iniciarDistribucionHabilidadesDelNivelDeDragon(this.tomado!))
                await this.saltar(paso);
        } else if (paso === 'dotes') {
            if (await resolverDotesPendientes(this.svc, this.selectores))
                await this.siguiente();
        } else if (paso === 'conjuros') {
            this.svc.iniciarSesionLanzamientoRacial('clases');
            if (!this.svc.getConjurosSesionActual().activa)
                await this.saltar(paso);
        } else if (paso === 'resumen')
            this.prepararResumen();
    }

    /** Un paso que al final no tiene nada que elegir: se quita y se sigue con el de después. */
    private async saltar(paso: PasoDgRacial): Promise<void> {
        const i = this.pasos.indexOf(paso);
        this.pasos = this.pasos.filter((p) => p !== paso);
        await this.entrar(this.pasos[i] ?? 'resumen');
    }

    // PG
    alTirar(estado: TiradasDeDgs): void {
        this.tiradas = estado;
        this.calcularPg();
    }

    private get tiradasElegidas(): number[] {
        return tiradaElegidaDe(this.tiradas);
    }

    /** Los PG adicionales de su tipo que cambian con el tamaño (el constructo, MM, pág. 315). */
    private get pgPorTamano(): number {
        return toInt(this.nuevaElegida?.Pg_adicionales) - toInt(this.actual?.Pg_adicionales);
    }

    /**
     * Sus PG, como en el nivel de dragón: los de antes (con la Constitución de su tamaño nuevo en todos sus DG, que es
     * retroactiva) y los de sus DG nuevos (cada uno con su tirada y su Constitución, al menos 1), y lo que cambian los PG
     * adicionales de su tipo con el tamaño.
     */
    private calcularPg(): void {
        if (!this.entrada)
            return;
        const clase = (id: number) => this.svc.carasDadoGolpeDeClase(this.svc.claseDelCatalogo(id));
        const modCon = modConstitucionQueCuenta(this.svc.PersonajeCreacion);
        const pg = puntosGolpeTrasPlantilla({
            entrada: this.entrada,
            dgsAntes: toInt(this.pj?.Nivel_personaje),
            modConAntes: this.modConAntes,
            modConDespues: modCon,
            carasClaseAntes: clase,
            carasClaseDespues: clase,
            carasRacialAntes: this.carasRacialAntes,
            carasRacialDespues: this.svc.carasDadoGolpeRacial(),
            tiradasNuevas: this.tiradasElegidas,
            modConNuevos: modCon,
        });
        this.pg = { ...pg, total: Math.max(1, pg.total + this.pgPorTamano) };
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

    // --- El resumen y el guardado --------------------------------------------------------------------------------------

    private prepararResumen(): void {
        this.calcularPg();
        this.cambios = cambiosDelAvanceDg({
            antes: this.pjAntes!,
            despues: this.svc.PersonajeCreacion,
            actual: this.actual!,
            nueva: this.nuevaElegida!,
            opcion: this.opcion!,
            vdAntes: this.pj?.vd,
            pg: this.pg,
            tiradas: this.tiradasElegidas,
            pgPorTamano: this.pgPorTamano,
        });
    }

    /** La `entrada` con lo que cambia el motor, sus PG y sus DG raciales nuevos. */
    private fichaParaGuardar(): PersonajeCreateRequestDto {
        const ficha = fichaConLoDelMotor({
            entrada: this.entrada!,
            antes: this.antes!,
            despues: this.motor.cuerpoDelMotor(this.svc, this.entrada!),
            puntosGolpe: this.pg?.total ?? toInt(this.entrada?.personaje.puntosGolpe),
        });
        ficha.personaje.dgsRacialesAvance = toInt(this.opcion?.dgs);
        return ficha;
    }

    async guardar(): Promise<void> {
        if (this.guardando || !this.opcion || !this.sesion || !this.tomados || !this.puedeSeguirPg)
            return;
        this.guardando = true;
        this.error = '';
        try {
            await this.sesionesSvc.anadirDgRaciales(this.idPersonaje, {
                dgs: this.opcion.dgs,
                pg: { tiradas: this.tiradasElegidas },
                ficha: this.fichaParaGuardar(),
                version: this.sesion.version,
            });
            if (!this.cuenta.sigue())
                return;
            this.puerta.subidaHecha(this.idPersonaje);
            this.alTerminar?.();
        } catch (error: any) {
            if (!this.cuenta.sigue())
                return;
            this.error = `${error?.message ?? ''}`.trim() || 'No se han podido añadir los DG raciales.';
            if (`${error?.field ?? ''}`.startsWith('pg'))
                this.paso = 'pg';
        } finally {
            this.guardando = false;
        }
    }

    /** «Empezar de nuevo»: se pierde lo elegido después del paso «DG», y se vuelve a él con los DG que se miraban. */
    async descartar(): Promise<void> {
        if (!await confirmarEmpezarDeNuevo('Empezar de nuevo', 'Se pierde lo que has elegido con estos DG.'))
            return;
        this.tiradas = SIN_TIRADAS;
        this.pg = null;
        this.cambios = [];
        this.error = '';
        try {
            await this.preparar();
        } catch (error: any) {
            this.error = `${error?.message ?? ''}`.trim() || 'No se han podido preparar los DG raciales.';
        }
    }

    cancelar(): void {
        this.alTerminar?.();
    }
}

/**
 * Las opciones de `avanceDgDisponible` con la forma de `Avance_dg`, para el selector de la creación (sin los DG de ahora):
 * cada total por encima, con su tamaño, el VD del PNJ con ellos y, con una raza mutada, si la mutación lo admite.
 */
export function avanceDgDelSelector(disponible: AvanceDgDisponiblePersonaje): AvanceDgRaza {
    return {
        Dgs_base: toInt(disponible.dgs),
        Tamano_base: null,
        Vd_base: null,
        Rangos_dg: [],
        Opciones: disponible.opciones.map((o) => ({
            Dgs: o.dgs,
            Tamano: o.tamano ? { Id: o.tamano.id, Nombre: o.tamano.nombre } : null,
            Vd: o.vd,
            Admitida: o.admitida,
            Motivo: o.motivo,
        })),
    };
}
