import { Overlay } from '@angular/cdk/overlay';
import { ComponentPortal } from '@angular/cdk/portal';
import { AsyncPipe, NgForOf, NgIf } from '@angular/common';
import { Component, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { ChatFloatingService } from 'src/app/services/chat-floating.service';
import { opcionesDeVentanaSwal } from 'src/app/services/utils/ventanas-swal';
import Swal from 'sweetalert2';
import { ChatFloatingHostComponent } from './chat-floating-host.component';

/** La ventana «Chats», sobre toda la pantalla: lo que quede debajo del chat no se puede pulsar. */
@Component({
    selector: 'app-chat-floating-list-window',
    standalone: true,
    template: '',
    host: { style: 'position: fixed; inset: 0; z-index: 1501; pointer-events: auto' },
})
class VentanaChatsComponent { }

@Component({ standalone: true, template: '<button type="button" class="del-dialogo" style="width: 200px; height: 80px">Elegir</button>' })
class DialogoComponent { }

const VENTANAS_DEL_MARCO = ['<div class="creacion-ventana-fondo"></div>', '<section class="selector-overlay"></section>',
    '<div class="selector-dialog-backdrop"></div>', '<app-tienda-sesion></app-tienda-sesion>', '<app-nuevo-tesoro></app-nuevo-tesoro>'];

describe('ChatFloatingHostComponent: las capas', () => {
    let fixture: ComponentFixture<ChatFloatingHostComponent>;

    beforeEach(() => {
        TestBed.configureTestingModule({
            declarations: [ChatFloatingHostComponent],
            imports: [AsyncPipe, NgForOf, NgIf, VentanaChatsComponent],
            schemas: [CUSTOM_ELEMENTS_SCHEMA],
            providers: [{ provide: ChatFloatingService, useValue: {
                init: () => undefined, bubbles$: of([]),
                listWindow$: of({ open: true, mode: 'window', restoredPlacement: null, minimizedPlacement: null, zIndex: 1501, updatedAt: 0 }),
            } }],
        });
        fixture = TestBed.createComponent(ChatFloatingHostComponent);
        fixture.detectChanges();
    });

    afterEach(() => {
        Swal.close();
        document.querySelectorAll('.swal2-container').forEach((resto) => resto.remove());
    });

    const capaDelChat = () => Number(getComputedStyle(fixture.nativeElement).zIndex);

    function loQueSePulsaEn(elemento: Element): Element | null {
        const caja = elemento.getBoundingClientRect();
        return document.elementFromPoint(caja.left + caja.width / 2, caja.top + caja.height / 2);
    }

    it('el chat tapa el contenido', () => {
        const contenido = document.createElement('button');
        contenido.style.cssText = 'position: fixed; top: 0; left: 0; width: 100px; height: 40px; z-index: 3';
        document.body.append(contenido);
        expect(loQueSePulsaEn(contenido)?.tagName).toBe('APP-CHAT-FLOATING-LIST-WINDOW');
        contenido.remove();
    });

    it('un aviso de SweetAlert2 queda por encima del chat y se puede contestar', () => {
        void Swal.fire(opcionesDeVentanaSwal({ title: '¿Aplicar?', showCancelButton: true, showClass: { popup: '', backdrop: '' }, hideClass: { popup: '', backdrop: '' } }));
        expect(loQueSePulsaEn(Swal.getConfirmButton()!)).toBe(Swal.getConfirmButton());
        expect(loQueSePulsaEn(Swal.getCancelButton()!)).toBe(Swal.getCancelButton());
    });

    it('lo del overlay de la CDK (el buscador, los menús, las listas) queda por encima del chat', () => {
        const overlay = TestBed.inject(Overlay);
        const ref = overlay.create({ positionStrategy: overlay.position().global().centerHorizontally().top('100px') });
        ref.attach(new ComponentPortal(DialogoComponent)).changeDetectorRef.detectChanges();
        const boton = ref.overlayElement.querySelector('.del-dialogo')!;
        expect(loQueSePulsaEn(boton)).toBe(boton);
        ref.dispose();
    });

    it('con una ventana del marco abierta en la pestaña que se ve, el marco sube por encima del chat', () => {
        const marco = document.createElement('div');
        marco.className = 'marco';
        document.body.append(marco);
        const pestana = (activa: boolean, contenido: string) =>
            `<div class="mat-mdc-tab-body${activa ? ' mat-mdc-tab-body-active' : ''}">${contenido}</div>`;
        const capa = (cuerpos: string) => {
            marco.innerHTML = `<div id="base"><app-tab-control><div class="mat-mdc-tab-group"><div class="mat-mdc-tab-body-wrapper">${cuerpos}</div></div></app-tab-control></div>`;
            return getComputedStyle(marco).zIndex;
        };
        // La creación lleva sus propias pestañas: la de dentro sigue activa aunque la suya no se vea.
        const enSuPestanaDeDentro = (ventana: string) => pestana(true, ventana);

        expect(capa(pestana(true, 'nada abierto'))).toBe('auto');
        for (const ventana of VENTANAS_DEL_MARCO) {
            expect(Number(capa(pestana(true, enSuPestanaDeDentro(ventana))))).withContext(ventana).toBeGreaterThan(capaDelChat());
            // En otra pestaña, la ventana no se ve: el chat sigue encima.
            expect(capa(pestana(true, '') + pestana(false, enSuPestanaDeDentro(ventana)))).withContext(ventana).toBe('auto');
        }
        marco.remove();
    });
});
