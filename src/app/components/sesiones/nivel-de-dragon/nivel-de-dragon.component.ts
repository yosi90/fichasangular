import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { ConjurosDelNivelComponent } from 'src/app/components/sesiones/conjuros-del-nivel/conjuros-del-nivel.component';
import { DgsNuevosEnSesion, PasoDeDgsNuevos } from 'src/app/components/sesiones/dgs-nuevos-en-sesion';
import { NOMBRES_DE_PASOS_DEL_MOTOR, tiradasPermitidasDe } from 'src/app/components/sesiones/pasos-con-selectores';
import { PasosSesionComponent } from 'src/app/components/sesiones/pasos-sesion/pasos-sesion.component';
import { FaltaRepartoComponent } from 'src/app/components/sesiones/reparto-rangos/falta-reparto.component';
import { RepartoRangosComponent } from 'src/app/components/sesiones/reparto-rangos/reparto-rangos.component';
import { TiradaDeDgsComponent } from 'src/app/components/sesiones/tirada-de-dgs/tirada-de-dgs.component';
import { NivelDeDragonPersonaje } from 'src/app/interfaces/personaje';
import { PersonajeCreateRequestDto } from 'src/app/interfaces/personajes-api';
import { Raza } from 'src/app/interfaces/raza';
import { ExperienciaPersonaje } from 'src/app/interfaces/sesiones';
import { NuevoPersonajeService } from 'src/app/services/nuevo-personaje.service';
import { cambiosDelNivelDeDragon, nepTrasElNivelDeDragon } from 'src/app/services/utils/nivel-de-dragon';
import { toInt } from 'src/app/services/utils/normalizacion';
import { textoDelNivelDeDragon } from 'src/app/services/utils/razas-por-edades';
import { formatoPx } from 'src/app/services/utils/sesiones-texto';
import { mensajeDeError } from 'src/app/services/utils/error-api';

export type PasoNivelDeDragon = PasoDeDgsNuevos;

/**
 * El nivel de dragón (dragones, tanda 6; *Draconomicón*, págs. 142-144; contrato: `personajes.md`, «El avance de edad», y
 * `SESIONES_FRONT.md`, «El avance de edad de los dragones»): cuando una raza por edades ha cumplido la edad de su paso
 * siguiente (`categoriaEdad.nivelDeDragon.pendiente`), su siguiente nivel pasa a ese paso en lugar de subir una clase. Usa el
 * motor de la creación en su propia instancia (`MotorDesdeFichaService`), con su raza a su edad y a la siguiente
 * (`NuevoPersonajeService.tomarNivelDeDragon`), y los pasos que dispara con los selectores de la creación: el incremento y
 * las dotes por sus DG totales, sus PG (una tirada por DG nuevo, nunca al máximo), sus rangos (los de sus DG nuevos y los
 * retroactivos de su Inteligencia nueva), los conjuros de su lanzamiento racial si sube, y el resumen antes de guardar
 * (`POST /personajes/{id}/niveles/dragon`). Las piezas y el aspecto son los de la plantilla adquirida y la subida
 * (`subir-nivel.component.sass`). Se abre desde «Nivel de dragón» de la ficha o del panel de la sesión
 * (`SubidaNivelPuertaService.solicitar(id, 'dragon')`) en su pestaña. Lo común con los DG raciales, en `DgsNuevosEnSesion`.
 */
@Component({
    selector: 'app-nivel-de-dragon',
    standalone: true,
    imports: [CommonModule, ConjurosDelNivelComponent, MatButtonModule, MatIconModule, PasosSesionComponent, FaltaRepartoComponent, RepartoRangosComponent, TiradaDeDgsComponent],
    templateUrl: './nivel-de-dragon.component.html',
    styleUrls: ['../subir-nivel/subir-nivel.component.sass'],
    providers: [NuevoPersonajeService],
})
export class NivelDeDragonComponent extends DgsNuevosEnSesion<PasoNivelDeDragon> {
    paso: PasoNivelDeDragon = 'pg';
    pasos: PasoNivelDeDragon[] = ['pg', 'resumen'];

    experiencia: ExperienciaPersonaje | null = null;
    /** El paso que toma (`categoriaEdad.nivelDeDragon` de la ficha de la sesión). */
    nivel: NivelDeDragonPersonaje | null = null;

    /** Su raza a su edad y a la del paso nuevo, como las da la API. */
    private razas: { actual: Raza; nueva: Raza; } | null = null;

    protected readonly nombresDePasos: Record<PasoNivelDeDragon, string> = NOMBRES_DE_PASOS_DEL_MOTOR;
    protected readonly noSePrepara = 'No se ha podido preparar el nivel de dragón.';
    protected readonly noSeGuarda = 'No se ha podido subir el nivel de dragón.';
    protected readonly seEmpiezaDeNuevo = 'Se pierde lo que has elegido con este nivel.';

    get dgsNuevos(): number {
        return Math.max(0, toInt(this.nivel?.dgsNuevos));
    }

    get carasNuevos(): number {
        return Math.max(0, toInt(this.nivel?.dado));
    }

    get nepDespues(): number {
        return this.nivel ? nepTrasElNivelDeDragon(toInt(this.experiencia?.nivel), this.pj?.CategoriaEdad, this.nivel) : toInt(this.experiencia?.nivel);
    }

    /** «muy joven, 11 DG, ajuste +5». */
    get textoDelPaso(): string {
        return this.nivel ? textoDelNivelDeDragon(this.nivel) : '';
    }

    px(valor: number): string {
        return formatoPx(valor);
    }

    // --- Carga -------------------------------------------------------------------------------------------------------

    protected async cargar(): Promise<void> {
        this.cargando = true;
        this.error = '';
        this.cuenta.fijar();
        try {
            const leida = await this.motor.cargarSesionDeJuego(this.svc, this.idPersonaje, () => this.cuenta.sigue(), {
                sinPermiso: 'Solo su dueño o el máster de su campaña pueden subirle de nivel.',
                sinSesion: 'Para subir de nivel hace falta una sesión de juego abierta: ábrela desde el historial.',
            }, {
                alLeer: (historial) => this.experiencia = historial.experiencia,
                exigir: (historial) => historial.experiencia?.puedeSubir ? null : 'Aún no le llegan los PX para el siguiente nivel.',
            });
            if (!leida)
                return;
            const { cargada } = leida;
            this.sesion = cargada.sesion;
            this.entrada = cargada.entrada;
            this.pj = cargada.pj;
            const nivel = cargada.pj?.CategoriaEdad?.nivelDeDragon ?? null;
            if (!nivel?.pendiente)
                throw new Error(nivel
                    ? `Aún no le toca un nivel de dragón: llega a los ${toInt(nivel.edad)} años. El máster apunta su cumpleaños en la sesión.`
                    : 'No le queda ningún nivel de dragón: sus niveles siguientes son de clase.');
            this.nivel = nivel;
            this.tiradasPermitidas = await tiradasPermitidasDe(this.entrada, this.campanaSvc);
            this.razas = await this.razasDeLosPasos(this.entrada, nivel.idPasoEdad);
            if (!this.cuenta.sigue())
                return;
            await this.preparar();
        } catch (error: any) {
            this.error = mensajeDeError(error, this.noSePrepara);
        } finally {
            this.cargando = false;
        }
    }

    /**
     * Su raza a su edad y a la del paso nuevo, como las da la API: la raza a esa edad (`GET /razas/{id}/pasos-edad/{idPaso}`)
     * o, con una raza mutada sobre una base por edades, la combinada a esa edad (`GET /razas/{id}/sobre/{idBase}`).
     */
    private async razasDeLosPasos(entrada: PersonajeCreateRequestDto, idPasoNuevo: number): Promise<{ actual: Raza; nueva: Raza; }> {
        const idRaza = toInt(entrada.personaje?.idRaza);
        const idBase = toInt(entrada.personaje?.idRazaBase);
        const aSuEdad = (idPaso: number) => idBase > 0 && idBase !== idRaza
            ? this.razaSvc.getRazaSobreBase(idRaza, idBase, idPaso)
            : this.razaSvc.getRazaEnPasoEdad(idRaza, idPaso);
        const [actual, nueva] = await Promise.all([aSuEdad(toInt(entrada.personaje?.idPasoEdad)), aSuEdad(idPasoNuevo)]);
        return { actual, nueva };
    }

    /** El motor con su ficha, pasado al paso nuevo, y los pasos que le tocan. */
    protected async preparar(): Promise<void> {
        await this.fotoDelMotor();
        this.tomado = this.svc.tomarNivelDeDragon(this.razas!.actual, this.razas!.nueva);
        if (!this.tomado)
            throw new Error('No se ha podido pasar su raza a la edad nueva.');
        this.pasos = this.pasosTrasTomar(this.dgsNuevos > 0 || this.tomado.modInteligenciaTrasLaCategoria > this.tomado.modInteligenciaAntes);
        await this.entrar(this.pasos[0]);
    }

    // --- El resumen y el guardado --------------------------------------------------------------------------------------

    protected prepararResumen(): void {
        this.calcularPg();
        this.cambios = cambiosDelNivelDeDragon({
            antes: this.pjAntes!,
            despues: this.svc.PersonajeCreacion,
            nivel: this.nivel!,
            pg: this.pg,
            tiradas: this.tiradasElegidas,
            experiencia: this.experiencia,
            nepDespues: this.nepDespues,
        });
    }

    protected puedeGuardar(): boolean {
        return !!this.nivel;
    }

    /** La ficha con lo que cambia el motor y el paso nuevo (lo único de `personaje` que cambia, con los PG). */
    protected enviar(): Promise<unknown> {
        const ficha = this.fichaDelMotor();
        ficha.personaje.idPasoEdad = toInt(this.nivel?.idPasoEdad);
        return this.sesionesSvc.subirNivelDeDragon(this.idPersonaje, {
            idPasoEdad: this.nivel!.idPasoEdad,
            pg: { tiradas: this.tiradasElegidas },
            ficha,
            version: this.sesion!.version,
        });
    }
}
