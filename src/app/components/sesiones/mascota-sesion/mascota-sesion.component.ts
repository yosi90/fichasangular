import { CommonModule } from '@angular/common';
import { Component, Input, OnDestroy, OnInit, ViewChild, ViewContainerRef } from '@angular/core';
import { Auth } from '@angular/fire/auth';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { firstValueFrom } from 'rxjs';
import Swal from 'sweetalert2';
import { HuecoDeSelectores } from 'src/app/components/sesiones/hueco-selectores';
import { MismaCuenta } from 'src/app/components/sesiones/misma-cuenta';
import { NivelQuePierdeComponent } from 'src/app/components/sesiones/nivel-que-pierde/nivel-que-pierde.component';
import { resolverLoQueEligeElCompanero } from 'src/app/components/sesiones/pasos-con-selectores';
import { RepartoRangosComponent } from 'src/app/components/sesiones/reparto-rangos/reparto-rangos.component';
import { elegirCompaneroEnElSelector, elegirFamiliarEnElSelector, elegirMonturaEnElSelector } from 'src/app/components/sesiones/selector-de-mascota';
import { textosDelSelectorDeMontura } from 'src/app/components/nuevo-personaje/selector-companero-modal/selector-companero-modal.component';
import { construirCatalogoMonturasDesdeMonstruos, MonturaDelPersonaje } from 'src/app/services/utils/montura-reglas';
import { CompaneroMonstruoDetalle, FamiliarMonstruoDetalle } from 'src/app/interfaces/monstruo';
import { Personaje } from 'src/app/interfaces/personaje';
import { PersonajeCreateRequestDto } from 'src/app/interfaces/personajes-api';
import {
    CausaMascotaPerdida, CosteDeLaMascota, EventoSesionDto, ExperienciaPersonaje, MascotaPerdida, SalvacionMascota, SesionPersonaje,
    TipoDeMascota,
} from 'src/app/interfaces/sesiones';
import { MonstruoService } from 'src/app/services/monstruo.service';
import { MotorDesdeFichaService } from 'src/app/services/motor-desde-ficha.service';
import { NuevoPersonajeService } from 'src/app/services/nuevo-personaje.service';
import { SesionesService } from 'src/app/services/sesiones.service';
import { AccionMascota, SubidaNivelPuertaService } from 'src/app/services/subida-nivel-puerta.service';
import { daDotePorNivelDePersonaje, daIncrementoPorNivelDePersonaje } from 'src/app/services/utils/clase-niveles';
import { construirCatalogoCompanerosDesdeMonstruos, entradasDelSelectorCompanero } from 'src/app/services/utils/companero-reglas';
import { construirCatalogoFamiliaresDesdeMonstruos, entradasDelSelectorFamiliar } from 'src/app/services/utils/familiar-reglas';
import { fichaSinLaMascota, FilaDeLaMascota, filasDeLasMascotas } from 'src/app/services/utils/mascota-al-dia';
import {
    causasDePerder, claseDeLaMontura, costeDeLaMascota, fortalezaDelPersonaje, mascotaDeLaFicha, nombrePropioDeLaMascota, perdidaDeLaMascota, pxTrasLaSalvacion, TEXTOS_MASCOTA, textosDeLaMascota,
    TextosMascotaEnLaSesion, tirarFortaleza,
} from 'src/app/services/utils/mascota-sesion';
import { toInt } from 'src/app/services/utils/normalizacion';
import {
    caracteristicaMasAlta, caracteristicasDelIncrementoPerdido, clasesQuePuedenPerder, doteDeLaClave, dotesQuePuedePerder, FilaPerdida,
    indiceDelNivelQueSePierde, ordenPorConocer,
} from 'src/app/services/utils/perder-nivel';
import { filasDeLaPerdidaConTodo, perdidaDeUnNivelConTodo } from 'src/app/services/utils/perdida-con-todo';
import { textoPrecio } from 'src/app/services/utils/equipo-texto';
import { formatoPx } from 'src/app/services/utils/sesiones-texto';

type PasoObtener = 'inicio' | 'rangos' | 'resumen';

/**
 * La mascota fuera del reciclaje (contrato: `personajes.md`, «La mascota fuera del reciclaje»; SESIONES_FRONT, «La mascota
 * fuera del reciclaje»), en su pestaña, desde el panel de la sesión abierta:
 * - **perder** (`mascota_perdida`): el compañero se libera o muere; el familiar muere o se abandona, con la salvación de
 *   Fortaleza que apunta quien juega («Tirar» es una ayuda: d20 + Fortaleza) y los PX que pierde (los de su aptitud por cada
 *   nivel de las clases que se lo dan, la mitad si la supera). Si le bajan del nivel que le dan sus PX, la ficha sin el último
 *   nivel que ganó (la regla de «Perder un nivel» con la causa `experiencia`) y sin el familiar;
 * - **obtener** (`mascota_obtenida`): otra con el hueco vacío, con el selector de la creación y, del compañero, lo que elige
 *   con sus DG adicionales (rangos, mejoras, dotes y trucos); el familiar cuesta sus po (o las paga otro) y, si el último
 *   murió o se abandonó, confirmar el año y un día.
 * Usa el motor de la creación en su propia instancia (`MotorDesdeFichaService`).
 */
@Component({
    selector: 'app-mascota-sesion',
    standalone: true,
    imports: [CommonModule, MatButtonModule, MatIconModule, NivelQuePierdeComponent, RepartoRangosComponent],
    templateUrl: './mascota-sesion.component.html',
    styleUrls: ['../subir-nivel/subir-nivel.component.sass'],
    providers: [NuevoPersonajeService],
})
export class MascotaSesionComponent implements OnInit, OnDestroy {
    @Input() idPersonaje = 0;
    @Input() accion: AccionMascota = 'perder';
    @Input() mascota: TipoDeMascota = 'familiar';
    /** Lo que hace la pestaña al terminar o cancelar (la cierra). */
    @Input() alTerminar: (() => void) | null = null;

    @ViewChild('modalHost', { read: ViewContainerRef }) modalHost?: ViewContainerRef;

    cargando = true;
    guardando = false;
    eligiendo = false;
    error = '';
    pj: Personaje | null = null;
    sesion: SesionPersonaje | null = null;
    experiencia: ExperienciaPersonaje | null = null;
    entrada: PersonajeCreateRequestDto | null = null;
    perdida: MascotaPerdida | null = null;
    /** Lo que le costaría perderla u obtenerla, calculado por la API (`mascotas` de la sesión). */
    coste: CosteDeLaMascota | null = null;

    // Perder
    causa: CausaMascotaPerdida = 'muerte';
    salvacion: SalvacionMascota | null = null;
    tirada: { d20: number; total: number; } | null = null;
    concepto = '';
    idClaseElegida: number | null = null;
    /** Sin su registro, la característica del incremento que pierde con el nivel (la elige el jugador). */
    incrementoElegido: number | null = null;
    doteElegida = '';
    filasPerdida: FilaPerdida[] = [];
    impedimento = '';
    private fichaSinNivel: PersonajeCreateRequestDto | null = null;

    // Obtener
    paso: PasoObtener = 'inicio';
    plazoCumplido = false;
    poPagadasPorOtro = false;
    filasObtener: FilaDeLaMascota[] = [];
    nombreElegido = '';
    private cuerpo: PersonajeCreateRequestDto | null = null;

    private readonly cuenta: MismaCuenta;
    private readonly selectores = new HuecoDeSelectores(() => this.modalHost);

    constructor(
        public svc: NuevoPersonajeService,
        auth: Auth,
        private sesionesSvc: SesionesService,
        private puerta: SubidaNivelPuertaService,
        private motor: MotorDesdeFichaService,
        private monstruoSvc: MonstruoService,
    ) {
        this.cuenta = new MismaCuenta(auth);
    }

    ngOnInit(): void {
        this.causa = causasDePerder(this.mascota)[0].valor;
        void this.cargar();
    }

    ngOnDestroy(): void {
        this.cuenta.destruir();
        this.selectores.cerrar();
    }

    /** Los de la mascota con el nombre de la aptitud que la da (`textosDeLaMascota`), en cuanto se lee la ficha. */
    private textosConSuAptitud: TextosMascotaEnLaSesion | null = null;

    get textos(): TextosMascotaEnLaSesion {
        return this.textosConSuAptitud ?? TEXTOS_MASCOTA[this.mascota];
    }

    get causas(): ReadonlyArray<{ valor: CausaMascotaPerdida; nombre: string; }> {
        return causasDePerder(this.mascota, this.textos);
    }

    get laMascota(): CompaneroMonstruoDetalle | FamiliarMonstruoDetalle | { Nombre: string; Inactiva?: boolean; } | null {
        return mascotaDeLaFicha(this.pj, this.mascota);
    }

    get nombreDeLaMascota(): string {
        return nombrePropioDeLaMascota(this.pj, this.mascota);
    }

    get titulo(): string {
        if (this.accion === 'obtener')
            return this.textos.obtener;
        return `Perder ${this.textos.queConArticulo}`;
    }

    px(valor: number): string {
        return formatoPx(valor);
    }

    precio(valor: number): string {
        return textoPrecio(valor);
    }

    get pxActuales(): number {
        return toInt(this.experiencia?.px);
    }

    /** Los PX que le quedan tras perder el familiar (el compañero no cuesta PX). */
    get pxDespues(): number {
        return this.mascota === 'familiar' ? pxTrasLaSalvacion(this.coste, this.pxActuales, this.salvacion).px : this.pxActuales;
    }

    get bajaNivel(): boolean {
        return this.mascota === 'familiar' && pxTrasLaSalvacion(this.coste, this.pxActuales, this.salvacion).baja;
    }

    /** La CD de su salvación, de la API (`mascotas` de la sesión); `null` sin el dato. */
    get cd(): number | null {
        return this.coste?.cd ?? null;
    }

    get sinOrden(): boolean {
        return ordenPorConocer(this.entrada?.niveles);
    }

    get clases(): Array<{ id: number; nombre: string; nivel: number; }> {
        return clasesQuePuedenPerder(this.svc, this.entrada);
    }

    /** Sin su registro, si el DG que pierde daba incremento o dote (cada 4 y 1.º y cada 3), como en «Perder un nivel». */
    get pideIncremento(): boolean {
        return this.sinOrden && daIncrementoPorNivelDePersonaje(toInt(this.pj?.Nivel_personaje));
    }

    get pideDote(): boolean {
        return this.sinOrden && daDotePorNivelDePersonaje(toInt(this.pj?.Nivel_personaje));
    }

    get caracteristicas(): Array<{ id: number; nombre: string; valor: number; }> {
        return caracteristicasDelIncrementoPerdido(this.entrada);
    }

    get dotes(): Array<{ clave: string; nombre: string; }> {
        return dotesQuePuedePerder(this.pj);
    }

    /** El plazo que pide confirmar (el familiar muerto o abandonado: «un año y un día»), o `null`. */
    get plazo(): string | null {
        return this.accion === 'obtener' ? this.perdida?.esperaReemplazo ?? null : null;
    }

    // --- Carga ---------------------------------------------------------------------------------------------------------

    private async cargar(): Promise<void> {
        this.cargando = true;
        this.error = '';
        this.cuenta.fijar();
        try {
            const leida = await this.motor.cargarSesionDeJuego(this.svc, this.idPersonaje, () => this.cuenta.sigue(), {
                sinPermiso: 'Solo su dueño o el máster de su campaña pueden apuntar lo de su mascota.',
                sinSesion: 'Para apuntarlo hace falta una sesión de juego abierta: ábrela desde el historial.',
            }, { alLeer: (historial) => this.experiencia = historial.experiencia });
            if (!leida)
                return;
            const { cargada } = leida;
            this.sesion = cargada.sesion;
            this.entrada = cargada.entrada;
            this.pj = cargada.pj;
            this.perdida = perdidaDeLaMascota(cargada.mascotasPerdidas, this.mascota);
            await this.motor.hidratar(this.svc, this.pj, this.entrada, cargada.nivelesPerdidos);
            if (!this.cuenta.sigue())
                return;
            if (this.mascota === 'montura')
                this.textosConSuAptitud = textosDeLaMascota(this.mascota, this.svc.getEstadoCuposMontura().fuentesMascota);
            this.coste = costeDeLaMascota(cargada.mascotas, this.mascota);
            if (this.accion === 'perder') {
                if (!this.laMascota)
                    throw new Error(`El personaje no tiene ${this.textos.que}.`);
                this.idClaseElegida = this.sinOrden ? this.clases[this.clases.length - 1]?.id ?? null : null;
                this.incrementoElegido = this.entrada ? caracteristicaMasAlta(this.entrada) : null;
                this.recalcularPerdida();
            } else if (this.laMascota) {
                throw new Error(this.mascota === 'companero'
                    ? `Ya tiene un compañero animal, «${this.nombreDeLaMascota}»: para llamar a otro, libéralo antes (Manual del jugador, pág. 35).`
                    // La de la montura, con el nombre de su aptitud (E3 de la revisión de la 8k): el siervo infernal no es una
                    // montura, y la cita del MJ es la del paladín; la página de cada aptitud no está en los datos.
                    : this.mascota === 'montura'
                        ? `Ya tiene ${this.textos.femenino ? 'una' : 'un'} ${this.textos.que}, «${this.nombreDeLaMascota}»: para llamar a ${this.textos.femenino ? 'otra, libérala' : 'otro, libéralo'} antes.`
                        : `Ya tiene un familiar, «${this.nombreDeLaMascota}»: para tener otro, abandónalo antes (Manual del jugador, pág. 45).`);
            } else if (this.cupos() < 1) {
                throw new Error(`Ninguna de sus clases le da ahora ${this.textos.femenino ? 'una' : 'un'} ${this.textos.que}.`);
            }
        } catch (error: any) {
            this.error = `${error?.message ?? ''}`.trim() || 'No se ha podido preparar la ficha.';
        } finally {
            this.cargando = false;
        }
    }

    private cupos(): number {
        const estado = this.mascota === 'companero' ? this.svc.getEstadoCuposCompanero()
            : this.mascota === 'montura' ? this.svc.getEstadoCuposMontura() : this.svc.getEstadoCuposFamiliar();
        return toInt(estado.cuposDisponibles);
    }

    // --- Perder --------------------------------------------------------------------------------------------------------

    elegirCausa(valor: string): void {
        this.causa = this.causas.find((c) => c.valor === valor)?.valor ?? this.causas[0].valor;
        this.recalcularPerdida();
    }

    elegirSalvacion(valor: SalvacionMascota): void {
        this.salvacion = valor;
        this.recalcularPerdida();
    }

    /** «Tirar»: una ayuda (d20 + su Fortaleza contra la CD); lo que cuenta es lo que se apunta. */
    tirar(): void {
        if (this.cd === null)
            return;
        const t = tirarFortaleza(fortalezaDelPersonaje(this.pj), this.cd);
        this.tirada = { d20: t.d20, total: t.total };
        this.elegirSalvacion(t.salvacion);
    }

    elegirClase(id: string): void {
        this.idClaseElegida = toInt(id) || null;
        this.recalcularPerdida();
    }

    elegirIncremento(id: string): void {
        this.incrementoElegido = toInt(id) || null;
        this.recalcularPerdida();
    }

    elegirDote(clave: string): void {
        this.doteElegida = clave;
        this.recalcularPerdida();
    }

    /** Lo que pierde: la mascota, los PX y, si le bajan del nivel que le dan, el último nivel que ganó. */
    recalcularPerdida(): void {
        this.filasPerdida = [];
        this.impedimento = '';
        this.fichaSinNivel = null;
        const entrada = this.entrada;
        if (!entrada || !this.laMascota)
            return;
        const filas: FilaPerdida[] = [{
            que: this.textos.etiqueta,
            antes: this.nombreDeLaMascota,
            ahora: this.textos.femenino
                ? (this.causa === 'liberacion' ? 'Liberada' : 'Muerta')
                : this.causa === 'liberacion' ? 'Liberado' : this.causa === 'abandono' ? 'Abandonado' : 'Muerto',
        }];
        if (this.mascota === 'familiar') {
            if (!this.salvacion) {
                this.filasPerdida = filas;
                return;
            }
            filas.push({ que: 'PX', antes: this.px(this.pxActuales), ahora: this.px(this.pxDespues) });
        }
        if (this.bajaNivel) {
            const indice = indiceDelNivelQueSePierde(entrada.niveles, this.idClaseElegida);
            if (indice === null) {
                this.impedimento = 'Elige la clase que pierde el nivel.';
                return;
            }
            const conMascota = this.motor.cuerpoDelMotor(this.svc, entrada);
            // La misma pérdida que «Perder un nivel» (`perdidaDeUnNivelConTodo`): el nivel con lo que eligió en él, las dotes
            // que se quedan sin sus prerrequisitos y el compañero juzgado otra vez sin el nivel.
            const perdida = perdidaDeUnNivelConTodo(this.svc, this.motor, {
                entrada, indice, dgs: toInt(this.pj?.Nivel_personaje), incremento: this.sinOrden ? this.incrementoElegido : null,
                dote: this.pideDote ? doteDeLaClave(this.doteElegida) : null,
            });
            // Lo que daba el familiar al amo, del motor sin él (Alerta con su origen, sus aptitudes de amo).
            const estado = this.svc.exportarEstadoSubida();
            try {
                this.svc.quitarFamiliar();
                const sinMascota = this.motor.cuerpoDelMotor(this.svc, entrada);
                this.fichaSinNivel = fichaSinLaMascota(perdida.resultado.ficha, conMascota, sinMascota, 'familiar');
            } finally {
                this.svc.restaurarEstadoSubida(estado);
            }
            filas.push(perdida.filaDelNivel, ...filasDeLaPerdidaConTodo(this.svc, this.pj, entrada, perdida, this.fichaSinNivel));
        }
        this.filasPerdida = filas;
    }

    get puedePerder(): boolean {
        return !this.guardando && !this.impedimento && this.filasPerdida.length > 0
            && (this.mascota !== 'familiar' || !!this.salvacion) && (!this.bajaNivel || !!this.fichaSinNivel)
            && (!this.bajaNivel || !this.pideDote || !!this.doteElegida)
            && (!this.bajaNivel || !this.pideIncremento || !!this.incrementoElegido);
    }

    async perder(): Promise<void> {
        if (!this.puedePerder || !this.sesion)
            return;
        const r = await Swal.fire({
            icon: 'warning', title: this.titulo,
            text: this.bajaNivel
                ? 'Pierde la mascota, los PX y el último nivel que ganó, como se ve en la lista. Se puede deshacer mientras la sesión siga abierta.'
                : 'Pierde la mascota con lo que le daba. Se puede deshacer mientras la sesión siga abierta.',
            showCancelButton: true, confirmButtonText: 'Apuntarlo', cancelButtonText: 'Volver', focusCancel: true,
        });
        if (!r.isConfirmed)
            return;
        const concepto = this.concepto.trim();
        await this.apuntar({
            tipo: 'mascota_perdida', mascota: this.mascota, causa: this.causa,
            ...(this.mascota === 'familiar' && this.salvacion ? { salvacion: this.salvacion } : {}),
            ...(concepto ? { concepto } : {}),
            ...(this.bajaNivel && this.fichaSinNivel ? { ficha: this.fichaSinNivel } : {}),
            ...(this.bajaNivel && this.sinOrden && this.idClaseElegida ? { idClase: this.idClaseElegida } : {}),
        }, 'No se ha podido apuntar la pérdida de la mascota.');
    }

    // --- Obtener -------------------------------------------------------------------------------------------------------

    /** El selector de la creación (las listas a su nivel efectivo de ahora); del compañero, después lo que elige con sus DG. */
    async elegirMascota(): Promise<void> {
        if (this.eligiendo || !this.pj)
            return;
        this.eligiendo = true;
        this.error = '';
        try {
            const monstruos = await firstValueFrom(this.monstruoSvc.getMonstruosMascota(this.mascota));
            const registrada = this.mascota === 'companero'
                ? await this.elegirCompanero(construirCatalogoCompanerosDesdeMonstruos(monstruos ?? []))
                : this.mascota === 'montura'
                    ? await this.elegirMontura(construirCatalogoMonturasDesdeMonstruos(monstruos ?? []))
                    : await this.elegirFamiliar(construirCatalogoFamiliaresDesdeMonstruos(monstruos ?? []));
            if (!registrada)
                return;
            if (this.mascota === 'companero' && this.svc.iniciarDistribucionHabilidadesCompanero('clases')) {
                this.paso = 'rangos';
                return;
            }
            if (this.mascota === 'companero')
                await resolverLoQueEligeElCompanero(this.svc, this.selectores);
            this.prepararResumen();
        } catch (error: any) {
            this.error = `${error?.message ?? ''}`.trim() || 'No se ha podido cargar la lista de criaturas.';
        } finally {
            this.eligiendo = false;
        }
    }

    async cerrarRangos(): Promise<void> {
        if (!this.svc.puedeCerrarDistribucionHabilidades())
            return;
        this.svc.cerrarDistribucionHabilidades();
        this.eligiendo = true;
        try {
            await resolverLoQueEligeElCompanero(this.svc, this.selectores);
        } finally {
            this.eligiendo = false;
        }
        this.prepararResumen();
    }

    private get conHomebrew(): boolean {
        return this.pj?.Oficial === false;
    }

    private async elegirCompanero(catalogo: CompaneroMonstruoDetalle[]): Promise<boolean> {
        const estado = this.svc.getEstadoCuposCompanero();
        const elegido = await elegirCompaneroEnElSelector(this.selectores, {
            titulo: TEXTOS_MASCOTA.companero.obtener, cuposDisponibles: Math.max(0, toInt(estado.cuposDisponibles)), homebrew: this.conHomebrew,
            catalogo,
            entradas: (filtros) => entradasDelSelectorCompanero({
                companeros: catalogo, estado, alineamientoPersonaje: `${this.pj?.Alineamiento ?? ''}`.trim(), incluirHomebrew: filtros.incluirHomebrew,
                dotesPersonaje: this.svc.idsDotesDelPersonaje(), nivelSeleccionado: filtros.nivelSeleccionado,
            }),
        });
        if (!elegido)
            return false;
        const r = this.svc.registrarCompaneroSeleccionado(elegido.criatura, elegido.nombre);
        if (!r.registrado)
            throw new Error(r.razon || 'No se ha podido poner el compañero animal.');
        this.nombreElegido = `${elegido.nombre || elegido.criatura.Nombre || ''}`.trim();
        return true;
    }

    /** La montura, con el selector del compañero y sus textos (tanda 8k); lo que elige con sus DG queda pendiente. */
    private async elegirMontura(catalogo: MonturaDelPersonaje[]): Promise<boolean> {
        const estado = this.svc.getEstadoCuposMontura();
        this.svc.setCatalogoMonturas(catalogo);
        const elegido = await elegirMonturaEnElSelector(this.selectores, {
            titulo: this.textos.obtener, cuposDisponibles: Math.max(0, toInt(estado.cuposDisponibles)), homebrew: this.conHomebrew,
            textos: textosDelSelectorDeMontura(this.textos.que, !!this.textos.femenino, claseDeLaMontura(estado.fuentesMascota)),
            catalogo,
            entradas: (filtros) => this.svc.entradasDelSelectorDeMontura(catalogo, filtros.incluirHomebrew),
        });
        if (!elegido)
            return false;
        const r = this.svc.registrarMonturaSeleccionada(elegido.criatura, elegido.nombre);
        if (!r.registrado)
            throw new Error(r.razon || 'No se ha podido poner la montura.');
        this.nombreElegido = `${elegido.nombre || elegido.criatura.Nombre || ''}`.trim();
        return true;
    }

    private async elegirFamiliar(catalogo: FamiliarMonstruoDetalle[]): Promise<boolean> {
        const estado = this.svc.getEstadoCuposFamiliar();
        const elegido = await elegirFamiliarEnElSelector(this.selectores, {
            titulo: TEXTOS_MASCOTA.familiar.obtener, cuposDisponibles: Math.max(0, toInt(estado.cuposDisponibles)), homebrew: this.conHomebrew,
            catalogo,
            entradas: (filtros) => entradasDelSelectorFamiliar({
                familiares: catalogo, estado, alineamientoPersonaje: `${this.pj?.Alineamiento ?? ''}`.trim(),
                plantillaSeleccionada: filtros.plantillaSeleccionada, incluirHomebrew: filtros.incluirHomebrew,
                dotesPersonaje: this.svc.idsDotesDelPersonaje(),
            }),
        });
        if (!elegido)
            return false;
        const r = this.svc.registrarFamiliarSeleccionado(elegido.criatura, elegido.nombre);
        if (!r.registrado)
            throw new Error(r.razon || 'No se ha podido poner el familiar.');
        this.nombreElegido = `${elegido.nombre || elegido.criatura.Nombre || ''}`.trim();
        return true;
    }

    private prepararResumen(): void {
        if (!this.entrada)
            return;
        this.cuerpo = this.motor.cuerpoDelMotor(this.svc, this.entrada);
        this.filasObtener = filasDeLasMascotas(this.entrada, this.cuerpo, {}, this.svc.nombresDeLoQueEligeLaMascota());
        this.paso = 'resumen';
    }

    get puedeObtener(): boolean {
        const bloque = this.mascota === 'companero' ? this.cuerpo?.companero
            : this.mascota === 'montura' ? this.cuerpo?.montura : this.cuerpo?.familiar;
        return this.paso === 'resumen' && !this.guardando && !!bloque && (!this.plazo || this.plazoCumplido)
            && (this.mascota !== 'familiar' || this.poPagadasPorOtro || (this.coste?.poObtener ?? 0) <= this.saldo);
    }

    get saldo(): number {
        return Number(this.pj?.Dinero?.po ?? 0);
    }

    async obtener(): Promise<void> {
        if (!this.puedeObtener || !this.cuerpo)
            return;
        const concepto = this.concepto.trim();
        const bloque = this.mascota === 'companero' ? { companero: this.cuerpo.companero }
            : this.mascota === 'montura' ? { montura: this.cuerpo.montura } : { familiar: this.cuerpo.familiar };
        await this.apuntar({
            tipo: 'mascota_obtenida', mascota: this.mascota, ...bloque,
            ...(this.plazo ? { plazoCumplido: this.plazoCumplido } : {}),
            ...(this.mascota === 'familiar' && this.poPagadasPorOtro ? { poPagadasPorOtro: true } : {}),
            ...(concepto ? { concepto } : {}),
        }, `No se ha podido apuntar ${this.textos.queConArticulo} ${this.textos.femenino ? 'nueva' : 'nuevo'}.`);
    }

    /** Vuelve a empezar con la ficha guardada. */
    async empezarDeNuevo(): Promise<void> {
        this.selectores.cerrar();
        this.paso = 'inicio';
        this.filasObtener = [];
        this.cuerpo = null;
        await this.cargar();
    }

    // --- Guardar -------------------------------------------------------------------------------------------------------

    private async apuntar(evento: EventoSesionDto, frase: string): Promise<void> {
        if (!this.sesion)
            return;
        this.guardando = true;
        this.error = '';
        try {
            await this.sesionesSvc.apuntar(this.idPersonaje, this.sesion, evento);
            if (!this.cuenta.sigue())
                return;
            this.puerta.subidaHecha(this.idPersonaje);
            this.alTerminar?.();
        } catch (error: any) {
            if (this.cuenta.sigue())
                this.error = `${error?.message ?? ''}`.trim() || frase;
        } finally {
            this.guardando = false;
        }
    }

    cancelar(): void {
        this.alTerminar?.();
    }
}
