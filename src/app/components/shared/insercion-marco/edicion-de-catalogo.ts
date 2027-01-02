import { BehaviorSubject, Observable, catchError, defaultIfEmpty, filter, from, map, of, switchMap, take, takeUntil } from 'rxjs';
import { ElementoDeCatalogo } from 'src/app/services/utils/error-catalogo';
import { normalizarTexto, toInt } from 'src/app/services/utils/normalizacion';
import { avisarErrorAlCargar, delCatalogo, textoSinPermisos } from './avisos-insercion';
import { ModoInsercion, confirmarCierreConCambios } from './insercion-marco.component';

export interface OpcionesEdicionDeCatalogo<T> {
    /** El nombre del catálogo (`services/utils/nombres-de-catalogo.ts`). */
    nombre: ElementoDeCatalogo;
    /** El `modo` del formulario (`crear` o `editar`), leído cada vez. */
    modo: () => ModoInsercion;
    /** El id de la entrada que se modifica (el `@Input` del formulario), leído cada vez. */
    id: () => unknown;
    /** El `GET` fresco de la entrada (la guía: no hidratar con la fila del listado). */
    obtener: (id: number) => Observable<T>;
    /**
     * Lo que hay que esperar, ya con la entrada, antes de rellenar el formulario: los catálogos de los que depende el cuerpo
     * (los nombres de las filas, el alineamiento que se resuelve, los extras…), para que guardar sin tocar nada mande lo
     * mismo que llegó. Si falla, se rellena igual. Para una lista fija de catálogos, `CatalogosPendientes`.
     */
    antesDeHidratar?: (entrada: T) => Observable<unknown> | Promise<unknown>;
    /** Rellena el formulario con la entrada. Al terminar, el formulario llama a `tomarPuntoDePartida()`. */
    hidratar: (entrada: T) => void;
    /** La foto del formulario para saber si hay cambios (normalmente, el cuerpo que se mandaría en `JSON`). */
    foto: () => string;
    destruir$: Observable<void>;
    /** Si no se puede traer la entrada. Sin él, el aviso de siempre («No se pudo cargar la clase»). */
    alFallar?: (error: unknown) => void;
}

/**
 * Cómo estaba un alta cuando se empezó a tocar, para saber si se pierde algo al cerrarla. Se toma al primer toque y no al
 * abrirla: hasta entonces, los catálogos que van llegando ponen sus valores por defecto.
 */
export class PartidaDelAlta {
    private inicial: string | null = null;

    constructor(private readonly foto: () => string) { }

    empezar(): void {
        this.inicial ??= this.ahora();
    }

    /** Ya está creada: el formulario vuelve a estar vacío. */
    olvidar(): void {
        this.inicial = null;
    }

    get hayCambios(): boolean {
        return this.inicial !== null && this.ahora() !== this.inicial;
    }

    /** A medias, un formulario puede no tener aún un cuerpo que mandar. */
    private ahora(): string {
        try {
            return this.foto();
        } catch {
            return '';
        }
    }
}

/**
 * Lo común del modo «Modificar» de una inserción (guía de modificaciones de catálogo): la misma pantalla que el alta,
 * con la entrada cargada por su `GET`, «Guardar cambios», saber si hay cambios sin guardar y preguntar antes de cerrar
 * la pestaña con cambios. También los textos del marco que cambian entre crear y modificar.
 *
 * Cada formulario la crea con lo suyo y la llama desde `ngOnInit` y `ngOnChanges` (`cargarSiHaceFalta`), al final de
 * su hidratación (`tomarPuntoDePartida`) y al reiniciarse tras un alta (`olvidar`).
 */
export class EdicionDeCatalogo<T> {
    /** Mientras se trae la entrada: el marco dice «Cargando …» y la acción principal espera. */
    cargando = false;
    private fotoInicial = '';
    private ultimoIdCargado = 0;
    private readonly alta: PartidaDelAlta;

    constructor(private readonly opciones: OpcionesEdicionDeCatalogo<T>) {
        this.alta = new PartidaDelAlta(() => opciones.foto());
    }

    get editando(): boolean {
        return this.opciones.modo() === 'editar';
    }

    /** El id de la entrada, entero (0 si no hay uno válido). */
    get id(): number {
        const valor = Number(this.opciones.id());
        return Number.isFinite(valor) ? Math.trunc(valor) : 0;
    }

    /**
     * Si otra entrada del catálogo ya tiene ese nombre (sin tildes, mayúsculas ni espacios de sobra): el aviso de la web antes del 409
     * `nombre_duplicado`. Al modificar, la propia no cuenta, como en la API.
     */
    nombreOcupado(existentes: readonly { Id?: unknown; Nombre?: string | null; }[], nombre: string): boolean {
        const objetivo = normalizarTexto(nombre, true);
        if (objetivo.length < 1)
            return false;
        const propia = this.editando ? this.id : 0;
        return existentes.some((entrada) => toInt(entrada?.Id, 0) !== propia && normalizarTexto(entrada?.Nombre ?? '', true) === objetivo);
    }

    /** Trae la entrada y rellena el formulario, una vez por id: al abrirlo y si cambia el id que recibe. */
    cargarSiHaceFalta(): void {
        if (!this.editando)
            return;
        const id = this.id;
        if (id <= 0 || this.cargando || this.ultimoIdCargado === id)
            return;

        this.cargando = true;
        this.opciones.obtener(id)
            .pipe(
                take(1),
                switchMap((entrada) => this.esperarAntesDeHidratar(entrada).pipe(map(() => entrada))),
                takeUntil(this.opciones.destruir$),
            )
            .subscribe({
                next: (entrada) => {
                    this.opciones.hidratar(entrada);
                    this.ultimoIdCargado = id;
                    this.cargando = false;
                },
                error: (error) => {
                    this.cargando = false;
                    if (this.opciones.alFallar)
                        this.opciones.alFallar(error);
                    else
                        void avisarErrorAlCargar(this.opciones.nombre, error);
                },
            });
    }

    private esperarAntesDeHidratar(entrada: T): Observable<unknown> {
        const espera = this.opciones.antesDeHidratar?.(entrada);
        if (!espera)
            return of(undefined);
        return from(espera).pipe(take(1), defaultIfEmpty(undefined), catchError(() => of(undefined)));
    }

    /** Lo que hay ahora en el formulario pasa a ser «sin cambios» (tras hidratar y tras guardar). */
    tomarPuntoDePartida(): void {
        this.fotoInicial = this.opciones.foto();
    }

    /** Tras un alta, el formulario vuelve a estar vacío: se olvida la entrada cargada. */
    olvidar(): void {
        this.fotoInicial = '';
        this.ultimoIdCargado = 0;
        this.alta.olvidar();
    }

    /** Se va a tocar el formulario: en un alta, cómo está ahora es de lo que se parte. */
    empezar(): void {
        if (!this.editando)
            this.alta.empezar();
    }

    /** Si se ha cambiado algo de la entrada que se modifica. */
    get hayCambios(): boolean {
        if (!this.editando || this.cargando)
            return false;
        return this.opciones.foto() !== this.fotoInicial;
    }

    /** Antes de cerrar la pestaña: con cambios, la pregunta de siempre. `true` si se puede cerrar. */
    async confirmarSalida(): Promise<boolean> {
        if (!(this.editando ? this.hayCambios : this.alta.hayCambios))
            return true;
        return confirmarCierreConCambios(delCatalogo(this.opciones.nombre));
    }

    /** «Crear idioma» / «Guardar cambios»; mientras guarda, «Creando idioma…» / «Guardando cambios…» (con «…», como el marco). */
    textoAccion(guardando: boolean): string {
        if (guardando)
            return this.editando ? 'Guardando cambios…' : `Creando ${this.opciones.nombre.singular}…`;
        return this.editando ? 'Guardar cambios' : `Crear ${this.opciones.nombre.singular}`;
    }

    /** `[cargando]` del marco: «Cargando idioma…» mientras se trae la entrada; si no, nada. */
    get textoCargando(): string {
        return this.cargando ? `Cargando ${this.opciones.nombre.singular}…` : '';
    }

    /**
     * `[avisoPermisos]` del marco: sin permiso, «No tienes permisos para modificar idiomas.» (o «crear»); con permiso o
     * mientras se trae la entrada, nada.
     */
    avisoPermisos(puedeGuardar: boolean): string {
        return this.cargando || puedeGuardar ? '' : textoSinPermisos(this.opciones.nombre, this.editando);
    }
}

/** Trae un catálogo de opciones y lo entrega al llegar (`cargadorDeCatalogos`). */
export type CargarCatalogo = <T>(fuente: Observable<T> | undefined, alLlegar: (valor: T) => void) => void;

/**
 * Lo que trae los catálogos de las opciones de un formulario (los manuales, las clases, los chakras…) mientras viva
 * (`destruir$`). Si uno falla, su lista se queda como estaba: su buscador sale vacío y el formulario sigue.
 */
export function cargadorDeCatalogos(destruir$: Observable<void>): CargarCatalogo {
    return (fuente, alLlegar) => {
        fuente?.pipe(takeUntil(destruir$)).subscribe({ next: alLlegar, error: () => undefined });
    };
}

/**
 * Los catálogos que un formulario espera antes de rellenar una entrada al modificarla (`antesDeHidratar` de
 * `EdicionDeCatalogo`): cada uno se marca al llegar (o al fallar), y `listos$` avisa cuando ya están todos.
 */
export class CatalogosPendientes<K extends string> {
    private readonly pendientes: Set<K>;
    private readonly todos = new BehaviorSubject<boolean>(false);

    constructor(catalogos: readonly K[]) {
        this.pendientes = new Set(catalogos);
        if (this.pendientes.size < 1)
            this.todos.next(true);
    }

    /** El catálogo ha llegado (o ha fallado): con todos, `listos$` avisa. */
    marcar(catalogo: K): void {
        this.pendientes.delete(catalogo);
        if (this.pendientes.size < 1 && !this.todos.value)
            this.todos.next(true);
    }

    /** Emite una vez cuando ya han llegado todos (en seguida, si ya estaban). */
    get listos$(): Observable<void> {
        return this.todos.pipe(filter((listos) => listos), take(1), map(() => undefined));
    }
}
