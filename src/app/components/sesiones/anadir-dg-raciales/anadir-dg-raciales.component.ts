import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { ComparacionAvanceDgComponent, ParAvanceDg } from 'src/app/components/detalles/comparacion-avance-dg/comparacion-avance-dg.component';
import { CreacionAvanceDgComponent } from 'src/app/components/nuevo-personaje/marco/creacion-avance-dg.component';
import { ConjurosDelNivelComponent } from 'src/app/components/sesiones/conjuros-del-nivel/conjuros-del-nivel.component';
import { DgsNuevosEnSesion, PasoDeDgsNuevos } from 'src/app/components/sesiones/dgs-nuevos-en-sesion';
import { NOMBRES_DE_PASOS_DEL_MOTOR, tiradasPermitidasDe } from 'src/app/components/sesiones/pasos-con-selectores';
import { PasosSesionComponent } from 'src/app/components/sesiones/pasos-sesion/pasos-sesion.component';
import { FaltaRepartoComponent } from 'src/app/components/sesiones/reparto-rangos/falta-reparto.component';
import { RepartoRangosComponent } from 'src/app/components/sesiones/reparto-rangos/reparto-rangos.component';
import { TiradaDeDgsComponent } from 'src/app/components/sesiones/tirada-de-dgs/tirada-de-dgs.component';
import { AvanceDgDisponiblePersonaje, OpcionAvanceDgDisponible } from 'src/app/interfaces/personaje';
import { AvanceDgRaza, Raza } from 'src/app/interfaces/raza';
import { NuevoPersonajeService } from 'src/app/services/nuevo-personaje.service';
import { esRazaMutadaAdquirible, MOMENTO_DESPUES } from 'src/app/services/utils/adquirir-raza-mutada';
import { avisosDelAvanceDg } from 'src/app/services/utils/avance-dg';
import { caracteristicasDelAvanceDg, FilaAvanceDg } from 'src/app/services/utils/avance-dg-comparacion';
import { cambiosDelAvanceDg, filasDelAvanceEnLaSesion, loQueEligeDespues, pasosDeLaOpcion } from 'src/app/services/utils/avance-dg-sesion';
import { codigoDeError, mensajeDeError } from 'src/app/services/utils/error-api';
import { toInt } from 'src/app/services/utils/normalizacion';
import { textoVd } from 'src/app/services/utils/tipo-personaje';

export type PasoDgRacial = 'dgs' | PasoDeDgsNuevos;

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
 * (`SubidaNivelPuertaService.solicitar(id, 'dgRacial')`) en su pestaña, «DG raciales: <nombre>». Lo común con el nivel de dragón, en `DgsNuevosEnSesion`.
 */
@Component({
    selector: 'app-anadir-dg-raciales',
    standalone: true,
    imports: [CommonModule, ComparacionAvanceDgComponent, ConjurosDelNivelComponent, CreacionAvanceDgComponent, MatButtonModule, MatIconModule, PasosSesionComponent,
        FaltaRepartoComponent, RepartoRangosComponent, TiradaDeDgsComponent],
    templateUrl: './anadir-dg-raciales.component.html',
    styleUrls: ['../subir-nivel/subir-nivel.component.sass'],
    providers: [NuevoPersonajeService],
})
export class AnadirDgRacialesComponent extends DgsNuevosEnSesion<PasoDgRacial> {
    paso: PasoDgRacial = 'dgs';
    pasos: PasoDgRacial[] = pasosDeLaOpcion(null);
    /** Se ha empezado a elegir lo que dan sus DG nuevos (después del paso «DG»). */
    tomados = false;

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

    private peticionNueva = 0;

    protected readonly nombresDePasos: Record<PasoDgRacial, string> = { ...NOMBRES_DE_PASOS_DEL_MOTOR, dgs: 'DG' };
    protected readonly noSePrepara = 'No se han podido preparar los DG raciales.';
    protected readonly noSeGuarda = 'No se han podido añadir los DG raciales.';
    protected readonly seEmpiezaDeNuevo = 'Se pierde lo que has elegido con estos DG.';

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

    get textoCalculando(): string {
        return this.cargandoNueva && this.dgsElegidos ? `Calculando el avance a ${this.dgsElegidos} DG` : '';
    }

    // --- Carga -------------------------------------------------------------------------------------------------------

    protected async cargar(): Promise<void> {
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
            this.error = mensajeDeError(error, this.noSePrepara);
        } finally {
            this.cargando = false;
        }
    }

    /** El motor con su ficha y su raza con los DG de ahora, de vuelta al paso «DG». */
    protected async preparar(): Promise<void> {
        await this.fotoDelMotor();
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
        this.pasos = ['dgs', ...this.pasosTrasTomar(true)];
        await this.siguiente();
    }

    // --- PG, resumen y guardado --------------------------------------------------------------------------------------

    /** Lo que cambian los PG adicionales de su tipo con el tamaño (el constructo, MM, pág. 315). */
    protected override get pgAdicionales(): number {
        return toInt(this.nuevaElegida?.Pg_adicionales) - toInt(this.actual?.Pg_adicionales);
    }

    protected prepararResumen(): void {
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
            pgPorTamano: this.pgAdicionales,
        });
    }

    protected puedeGuardar(): boolean {
        return !!this.opcion && this.tomados;
    }

    /** La ficha con lo que cambia el motor, sus PG y sus DG raciales nuevos. */
    protected enviar(): Promise<unknown> {
        const ficha = this.fichaDelMotor();
        ficha.personaje.dgsRacialesAvance = toInt(this.opcion?.dgs);
        return this.sesionesSvc.anadirDgRaciales(this.idPersonaje, {
            dgs: this.opcion!.dgs,
            pg: { tiradas: this.tiradasElegidas },
            ficha,
            version: this.sesion!.version,
        });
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
