import { ComponentRef, Type, ViewContainerRef } from '@angular/core';
import { abrirReferencia, NavegacionRolService } from 'src/app/services/navegacion-rol.service';

/**
 * El hueco donde la subida de nivel, la corrección de la ficha, la adquisición de una plantilla y, para sus mascotas, la
 * propia creación (tanda 8t) abren los selectores de la creación (declarados en `AppModule`, con `createComponent`): uno cada vez, con sus entradas, y la promesa de lo que
 * emita. Los pasos que resuelven igual con él (el incremento y las dotes pendientes) están en `pasos-con-selectores.ts`.
 */
export class HuecoDeSelectores {
    private abierto: ComponentRef<unknown> | null = null;

    /** `host`: el `ViewContainerRef` del hueco (`@ViewChild('modalHost', { read: ViewContainerRef })`). */
    constructor(private readonly host: () => ViewContainerRef | undefined) { }

    /** Si hay un selector abierto (la creación lo mira para no tomar sus atajos de teclado mientras tanto). */
    get hayUnoAbierto(): boolean {
        return this.abierto !== null;
    }

    /**
     * Abre el selector `tipo` con sus entradas y resuelve con lo que emita en `aceptar` (su valor) o en `rechazar`
     * (`null`); `fijos` resuelve esas salidas con un valor. Con `cambios`, lo que emite en esas salidas (un filtro, el nombre)
     * no lo cierra: da las entradas que cambian (el selector del compañero, que vuelve a juzgar con el filtro). Con
     * `antesDeAceptar`, lo que emite en `aceptar` se confirma antes de cerrarlo (una mascota homebrew en una ficha oficial):
     * si no se confirma, el selector sigue abierto con lo elegido. Sin hueco, `null`.
     */
    abrir<T>(tipo: Type<unknown>, entradas: Record<string, unknown>, aceptar: string[], rechazar: string[],
        fijos: Record<string, unknown> = {}, cambios: Record<string, (valor: any) => Record<string, unknown>> = {},
        antesDeAceptar?: (valor: T) => boolean | Promise<boolean>): Promise<T | null> {
        this.cerrar();
        const host = this.host();
        if (!host)
            return Promise.resolve(null);
        const ref = host.createComponent(tipo);
        Object.entries(entradas).forEach(([k, v]) => ref.setInput(k, v));
        this.abierto = ref;
        return new Promise<T | null>((resolve) => {
            const terminar = (valor: T | null) => {
                this.cerrar();
                resolve(valor);
            };
            const aceptado = async (valor: T) => {
                if (!antesDeAceptar) {
                    terminar(valor);
                    return;
                }
                // Si mientras se confirmaba se abrió otro selector, este ya no está: no se cierra el nuevo.
                if (await antesDeAceptar(valor) && this.abierto === ref)
                    terminar(valor);
            };
            const instancia = ref.instance as Record<string, any>;
            aceptar.forEach((salida) => instancia[salida]?.subscribe((valor: T) => void aceptado(valor)));
            rechazar.forEach((salida) => instancia[salida]?.subscribe(() => terminar(null)));
            Object.entries(fijos).forEach(([salida, valor]) => instancia[salida]?.subscribe(() => terminar(valor as T)));
            Object.entries(cambios).forEach(([salida, entradasNuevas]) => instancia[salida]?.subscribe((valor: unknown) =>
                Object.entries(entradasNuevas(valor)).forEach(([k, v]) => ref.setInput(k, v))));
        });
    }

    /**
     * Abre en su pestaña el detalle de un monstruo (`{ Id, Nombre }`): «Ver su ficha completa» de los selectores de mascota
     * en las sesiones (tanda 8u; la creación abre el suyo). Sin hueco o sin pestañas, nada.
     */
    verMonstruo(monstruo: { Id?: unknown; Nombre?: unknown; } | null | undefined): void {
        const navegacion = this.host()?.injector.get(NavegacionRolService, null);
        abrirReferencia(navegacion, 'monstruo', monstruo);
    }

    cerrar(): void {
        this.abierto?.destroy();
        this.abierto = null;
    }
}
