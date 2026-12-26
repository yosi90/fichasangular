/** Recuerda dónde está el foco antes de abrir una ventana; lo que devuelve lo lleva otra vez ahí al cerrarla, si sigue en la página. */
export function recordarFoco(): () => void {
    const antes = document.activeElement;
    return () => {
        if (antes instanceof HTMLElement && antes.isConnected)
            antes.focus();
    };
}

/** Abre un `<dialog>` como modal, si no lo está ya (o si el navegador de las pruebas no sabe). */
export function abrirDialogo(dialogo: HTMLDialogElement): void {
    if (!dialogo.open && typeof dialogo.showModal === 'function')
        dialogo.showModal();
}

/** Cierra un `<dialog>`, que avisa con su `close`; si no llegó a abrirse, avisa `siNoEstaba`. */
export function cerrarDialogo(dialogo: HTMLDialogElement, siNoEstaba: () => void): void {
    if (dialogo.open)
        dialogo.close();
    else
        siNoEstaba();
}
