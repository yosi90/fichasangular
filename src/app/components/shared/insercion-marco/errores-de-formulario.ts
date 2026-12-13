import { AbstractControl, ValidationErrors } from '@angular/forms';
import { ProfileApiError } from 'src/app/interfaces/user-account';
import { mensajeDeError } from 'src/app/services/utils/error-api';

/** Un campo de una inserción: su etiqueta (la de «N cambios: Nombre, Tamaño…») y el paso en el que está. */
export interface CampoDeFormulario {
    etiqueta: string;
    paso: number;
}

/** Los campos de una inserción, por su clave: los controles del formulario y las listas (`dotes`, `prerrequisitos`…). */
export type CamposDeFormulario = Readonly<Record<string, CampoDeFormulario>>;

/**
 * Los campos de una inserción sin pasos (todos en el paso 0), de pares `[clave, etiqueta]`: la ventaja, el equipo, la fusión,
 * el tipo de criatura…
 */
export function camposSinPasos(pares: readonly (readonly [string, string])[]): CamposDeFormulario {
    return Object.fromEntries(pares.map(([clave, etiqueta]) => [clave, { etiqueta, paso: 0 }]));
}

/** Validador de un número entero (o vacío, `{ entero: true }` si no lo es): lo único que la web comprueba de los números
 * de la plantilla y el monstruo; lo demás lo valida la API. */
export function entero(control: AbstractControl): ValidationErrors | null {
    const valor = control.value;
    if (valor === null || valor === undefined || valor === '')
        return null;
    return Number.isInteger(Number(valor)) ? null : { entero: true };
}

/**
 * El campo del formulario al que apunta el `field` de un error de la API: con la raíz `plantilla`,
 * «plantilla.nombre» → `nombre`, «dotes[0].dg» → `dotes`, «prerrequisitos.dg[0].cantidad» → `prerrequisitos`.
 * Las claves de `campos` pueden ser rutas (la clase, cuyo cuerpo anida: `Conjuros.Libro.Iniciales`): vale la más larga
 * con la que empieza el `field`, sin los índices («Conjuros.Libro.Iniciales» antes que «Conjuros»).
 * `null` si no es ninguno de `campos`.
 */
export function campoDeErrorApi(field: string | null | undefined, campos: CamposDeFormulario, raiz: string | null): string | null {
    const texto = `${field ?? ''}`.trim();
    if (texto.length < 1)
        return null;
    let partes = texto.split('.').map((parte) => parte.replace(/\[\d+\]$/, ''));
    if (raiz !== null && partes[0] === raiz)
        partes = partes.slice(1);
    for (let cuantas = partes.length; cuantas > 0; cuantas--) {
        const campo = partes.slice(0, cuantas).join('.');
        if (campos[campo])
            return campo;
    }
    return null;
}

/** El error de la API en un campo, con lo que valía el campo entonces (para quitarlo en cuanto se corrige). */
export interface ErrorDeCampo {
    campo: string;
    mensaje: string;
    firma: string;
}

export interface OpcionesErroresDeFormulario {
    campos: CamposDeFormulario;
    /** La clave del objeto principal del cuerpo del alta (`plantilla` en `{ plantilla: {…}, dotes: […] }`), o `null`. */
    raiz: string | null;
    /** El control de un campo, si es un control del formulario (las listas no lo son). */
    control: (campo: string) => AbstractControl | null | undefined;
    /** Lo que vale ahora un campo, en texto, para saber si se ha corregido. */
    firma: (campo: string) => string;
    /** Lleva al paso de un campo. */
    irAPaso: (paso: number) => void;
}

/**
 * Los errores de una inserción como los enseña la plantilla (guía de inserciones, «Validación, permisos y guardado»):
 * el error global en el `bloque-error` del marco (`[error]`) y, si la API dice en qué campo (`field`), también en ese
 * campo (su `mat-error` con la clave `api`, o el texto de su tarjeta), saltando a su paso. El error de un campo se va
 * solo en cuanto se cambia su valor (`seguirCambios`, en cada cambio del formulario).
 */
export class ErroresDeFormulario {
    /** El error global, para `[error]` del marco. */
    global = '';
    /** El campo que la API ha dicho que falla. */
    campo: ErrorDeCampo | null = null;

    constructor(private readonly opciones: OpcionesErroresDeFormulario) { }

    limpiar(): void {
        this.global = '';
        this.campo = null;
    }

    /** El error de un alta o una edición: global y, si la API lo da, en su campo y su paso. */
    mostrar(error: unknown, porDefecto: string): void {
        const campo = error instanceof ProfileApiError ? campoDeErrorApi(error.field, this.opciones.campos, this.opciones.raiz) : null;
        const mensaje = mensajeDeError(error, porDefecto);
        if (campo)
            this.marcar(campo, mensaje);
        else
            this.global = mensaje;
    }

    /**
     * Un error en un campo de `campos`, como uno de la API: global, en ese campo y en su paso. Lo usa también lo que la web
     * comprueba antes de mandar (la API lo comprobaría igual: la página sin su manual del especial).
     */
    marcar(campo: string, mensaje: string): void {
        this.global = mensaje;
        this.campo = { campo, mensaje, firma: this.opciones.firma(campo) };
        this.opciones.irAPaso(this.opciones.campos[campo].paso);
        // En un campo del formulario, el error es suyo: se va solo al cambiar su valor (la validación vuelve a correr).
        const control = this.opciones.control(campo);
        if (control) {
            control.setErrors({ ...(control.errors ?? {}), api: mensaje });
            control.markAsTouched();
        }
    }

    /** En cada cambio del formulario: el error de la API en un campo se va en cuanto se corrige ese campo. */
    seguirCambios(): void {
        if (this.campo && this.opciones.firma(this.campo.campo) !== this.campo.firma)
            this.campo = null;
    }

    /** Antes de mandar: lleva al paso del primer campo (en el orden de `campos`) que no es válido. */
    irAlPrimerError(): void {
        const campo = Object.keys(this.opciones.campos).find((clave) => this.opciones.control(clave)?.invalid);
        if (campo)
            this.opciones.irAPaso(this.opciones.campos[campo].paso);
    }

    /** El mensaje de la API de un campo que no es un control (una lista), o `null`. */
    mensajeDe(campo: string): string | null {
        return this.campo?.campo === campo ? this.campo.mensaje : null;
    }

    /** El texto del `mat-error` de un control: el de la API si lo ha dado para él (clave `api`); si no, `porDefecto`. */
    textoDe(campo: string, porDefecto: string): string {
        return `${this.opciones.control(campo)?.errors?.['api'] ?? porDefecto}`;
    }
}
