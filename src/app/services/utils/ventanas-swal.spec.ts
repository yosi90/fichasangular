import Swal from 'sweetalert2';
import { CLASE_VENTANA_SWAL, opcionesDeVentanaSwal } from './ventanas-swal';

describe('ventanas-swal', () => {
    afterEach(() => {
        Swal.close();
        document.documentElement.removeAttribute('data-tema');
        document.documentElement.removeAttribute('data-modo');
    });

    it('pone la clase del tema y «Cancelar» a la izquierda en todas', () => {
        const opciones = opcionesDeVentanaSwal({ icon: 'warning', title: 'Cerrar', showCancelButton: true });
        expect(opciones.customClass?.popup).toBe(CLASE_VENTANA_SWAL);
        expect(opciones.reverseButtons).toBeTrue();
        expect(opciones.heightAuto).toBeFalse();
        expect(opciones.scrollbarPadding).toBeFalse();
        expect(opciones.target).toBe(document.body);
        // Ni colores de botón ni foco en «Cancelar» por defecto: eso lo pide cada llamada que destruye algo.
        expect(opciones.confirmButtonColor).toBeUndefined();
        expect(opciones.cancelButtonColor).toBeUndefined();
        expect(opciones.focusCancel).toBeUndefined();
    });

    it('los botones, en español si la llamada no dice otra cosa', () => {
        const porDefecto = opcionesDeVentanaSwal({ showCancelButton: true });
        expect(porDefecto.confirmButtonText).toBe('Aceptar');
        expect(porDefecto.cancelButtonText).toBe('Cancelar');
        const propios = opcionesDeVentanaSwal({ confirmButtonText: 'Sí, sácame de aquí', cancelButtonText: 'Seguir' });
        expect(propios.confirmButtonText).toBe('Sí, sácame de aquí');
        expect(propios.cancelButtonText).toBe('Seguir');
    });

    it('lo de la llamada manda, y su clase de la ventana se suma a la común', () => {
        const opciones = opcionesDeVentanaSwal({
            focusCancel: true,
            reverseButtons: false,
            customClass: { popup: ['otra', CLASE_VENTANA_SWAL], title: 'titulo' },
        });
        expect(opciones.focusCancel).toBeTrue();
        expect(opciones.reverseButtons).toBeFalse();
        expect(opciones.customClass).toEqual({ popup: `${CLASE_VENTANA_SWAL} otra`, title: 'titulo' });
    });

    it('a un toast no le pone `heightAuto`, que no lo admite', () => {
        const opciones = opcionesDeVentanaSwal({ toast: true, title: 'Guardado' });
        expect('heightAuto' in opciones).toBeFalse();
        expect(opciones.customClass?.popup).toBe(CLASE_VENTANA_SWAL);
    });

    it('en la ventana de verdad: «Cancelar» a la izquierda, el foco en él si destruye algo, y los valores del tema', async () => {
        void Swal.fire(opcionesDeVentanaSwal({
            icon: 'warning',
            title: 'Cerrar nuevo personaje',
            text: 'Se perderán los datos.',
            showCancelButton: true,
            confirmButtonText: 'Sí, cerrar todo',
            cancelButtonText: 'Cancelar',
            focusCancel: true,
            showClass: { popup: '' },
            hideClass: { popup: '' },
        }));
        await new Promise((resolver) => setTimeout(resolver, 0));

        const popup = Swal.getPopup()!;
        const confirmar = Swal.getConfirmButton()!;
        const cancelar = Swal.getCancelButton()!;
        expect(popup.classList).toContain(CLASE_VENTANA_SWAL);
        expect(cancelar.getBoundingClientRect().left).toBeLessThan(confirmar.getBoundingClientRect().left);
        expect(document.activeElement).toBe(cancelar);

        // A en oscuro (`:root`): la superficie de los diálogos, el rosa de la acción con el blanco encima y el ámbar del
        // aviso; nada del morado ni del blanco de SweetAlert2.
        expect(getComputedStyle(popup).backgroundColor).toBe('rgb(66, 66, 66)');
        expect(getComputedStyle(confirmar).backgroundColor).toBe('rgb(194, 24, 91)');
        expect(getComputedStyle(confirmar).color).toBe('rgb(255, 255, 255)');
        expect(getComputedStyle(cancelar).backgroundColor).toBe('rgba(0, 0, 0, 0)');
        expect(getComputedStyle(Swal.getIcon()!).borderTopColor).toBe('rgb(240, 180, 90)');

        // C en claro: el papel, el granate de la acción con su texto y el ámbar oscuro (sin la transición de los botones,
        // para leer el color final).
        popup.style.setProperty('--swal2-action-button-transition', 'none');
        document.documentElement.setAttribute('data-tema', 'c');
        document.documentElement.setAttribute('data-modo', 'claro');
        expect(getComputedStyle(popup).backgroundColor).toBe('rgb(251, 245, 230)');
        expect(getComputedStyle(confirmar).backgroundColor).toBe('rgb(140, 28, 46)');
        expect(getComputedStyle(confirmar).color).toBe('rgb(255, 246, 227)');
        expect(getComputedStyle(Swal.getIcon()!).borderTopColor).toBe('rgb(138, 90, 0)');
    });

    it('sin `focusCancel`, el foco empieza en la acción', async () => {
        void Swal.fire(opcionesDeVentanaSwal({
            title: 'Reabrir la sesión',
            showCancelButton: true,
            confirmButtonText: 'Reabrir',
            showClass: { popup: '' },
            hideClass: { popup: '' },
        }));
        await new Promise((resolver) => setTimeout(resolver, 0));
        expect(document.activeElement).toBe(Swal.getConfirmButton());
    });
});
