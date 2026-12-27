import { Component } from '@angular/core';
import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { FICHA_DETALLE_COMPONENTES } from 'src/app/components/detalles/ficha';
import { TextoManualComponent } from 'src/app/components/shared/texto-manual/texto-manual.component';
import { Personaje } from 'src/app/interfaces/personaje';
import { CREACION_MARCO_COMPONENTES, FaltaPaso, PasoCreacionId, hayVentanaDeCreacionAbierta, lineaPersonajeCreacion, modeloTuPersonaje, pasoCreacionDeLaPestana, pasosCreacionVisibles, textoContinuarCreacion } from '.';

@Component({
    template: `
        <app-creacion-marco>
            <app-creacion-cabecera [paso]="paso" [conVentajas]="conVentajas" [conConjuros]="conConjuros" [nombre]="nombre"
                linea="Humano · Guerrero 5" [oficial]="oficial" (verFicha)="vecesFicha = vecesFicha + 1"></app-creacion-cabecera>
            <app-ficha-franja [datos]="franja" titulo="En este paso"></app-ficha-franja>
            <app-creacion-cuerpo [lateral]="lateral">
                <div creacionTarea class="tarea">La tarea</div>
                <div creacionLateral class="lateral">Lo que miras</div>
            </app-creacion-cuerpo>
            <input id="lejos"><p id="fila"><input class="en-la-fila"></p>
            <app-creacion-pie nota="Un paso hecho no se puede deshacer." [falta]="falta"><button type="button" class="seguir">Continuar</button></app-creacion-pie>
        </app-creacion-marco>
        <app-creacion-ventana *ngIf="ventana" titulo="Elige una dote" subtitulo="Dote adicional de guerrero" [cerrable]="cerrable" [falta]="falta"
            (cerrar)="vecesCerrar = vecesCerrar + 1">
            <p class="cuerpo">Lista</p>
            <button ventanaSecundaria type="button" class="secundaria">Omitir</button>
            <button ventanaPrincipal type="button" class="principal">Elegir</button>
        </app-creacion-ventana>`,
    standalone: false
})
class PasoDePruebaComponent {
    paso: PasoCreacionId = 'habilidades';
    conVentajas = true;
    conConjuros = false;
    nombre = '';
    oficial: boolean | null = true;
    lateral = true;
    franja = [{ etiqueta: 'Puntos por repartir', valor: 12, detalle: 'de 32' }];
    ventana = false;
    cerrable = true;
    falta: FaltaPaso | null = null;
    vecesFicha = 0;
    vecesCerrar = 0;
}

describe('El marco de la creación', () => {
    let fixture: ComponentFixture<PasoDePruebaComponent>;
    let host: PasoDePruebaComponent;
    const el = (): HTMLElement => fixture.nativeElement;
    /** Cada paso de la fila como «estado nombre» («hecho Raza», «actual 6 Habilidades», «falta 7 Equipo»). */
    const pasos = (): string[] => Array.from(el().querySelectorAll('.creacion-paso')).map((li) => {
        const estado = ['hecho', 'actual', 'falta'].find((e) => li.classList.contains(`creacion-paso--${e}`));
        const circulo = (li.querySelector('.creacion-paso__circulo')?.textContent ?? '').trim();
        const nombre = (li.querySelector('.creacion-paso__nombre')?.textContent ?? '').trim();
        return `${estado} ${estado === 'hecho' ? '' : circulo + ' '}${nombre}`.replace(/\s+/g, ' ');
    });

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            declarations: [PasoDePruebaComponent, ...CREACION_MARCO_COMPONENTES, ...FICHA_DETALLE_COMPONENTES, TextoManualComponent],
            imports: [MatIconModule, MatTooltipModule],
        }).compileComponents();
        fixture = TestBed.createComponent(PasoDePruebaComponent);
        host = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('la cabecera dice el paso, el nombre (o «Sin nombre todavía»), la línea y la etiqueta, y abre la ficha', () => {
        const cabecera = el().querySelector('.creacion-cabecera')!;
        expect(cabecera.textContent).toContain('Nuevo personaje · Paso 6 de 7');
        expect(el().querySelector('.creacion-cabecera__nombre--vacio')?.textContent).toContain('Sin nombre todavía');
        expect(cabecera.textContent).toContain('Humano · Guerrero 5');
        expect(cabecera.textContent).toContain('Oficial');
        host.nombre = 'Brenna';
        host.oficial = false;
        fixture.detectChanges();
        expect(el().querySelector('.creacion-cabecera__nombre')?.textContent).toContain('Brenna');
        expect(cabecera.textContent).toContain('Homebrew');
        (Array.from(cabecera.querySelectorAll('button')).find((b) => b.textContent?.includes('Ver la ficha')) as HTMLButtonElement).click();
        expect(host.vecesFicha).toBe(1);
    });

    it('la fila de pasos: hechos con ✓, el actual con su número y aria-current, y los que faltan', () => {
        expect(pasos()).toEqual([
            'hecho Raza', 'hecho Básicos', 'hecho Plantillas', 'hecho Ventajas', 'hecho Clases', 'actual 6 Habilidades', 'falta 7 Equipo',
        ]);
        expect(el().querySelector('.creacion-paso--hecho .creacion-paso__circulo mat-icon')?.textContent).toContain('check');
        const actual = el().querySelector('[aria-current="step"]')!;
        expect(actual.textContent).toContain('Habilidades');
        expect(el().querySelectorAll('.creacion-paso--hecho').length).toBe(5);
    });

    it('los pasos que no se aplican no salen y la cuenta no los cuenta', () => {
        host.conVentajas = false;
        host.conConjuros = true;
        host.paso = 'conjuros';
        fixture.detectChanges();
        expect(pasos()).toEqual(['hecho Raza', 'hecho Básicos', 'hecho Plantillas', 'hecho Clases', 'hecho Habilidades', 'actual 6 Conjuros', 'falta 7 Equipo']);
        expect(el().textContent).toContain('Paso 6 de 7');
    });

    it('en el móvil, la fila se resume en «Paso 6 de 7 · Habilidades» y una barra accesible', () => {
        expect(el().querySelector('.creacion-cabecera__paso-nombre')?.textContent).toContain('· Habilidades');
        const barra = el().querySelector('[role="progressbar"]')!;
        expect(barra.getAttribute('aria-valuenow')).toBe('6');
        expect(barra.getAttribute('aria-valuemax')).toBe('7');
        expect(barra.getAttribute('aria-valuetext')).toBe('Paso 6 de 7: Habilidades');
        expect(barra.querySelectorAll('.creacion-progreso__tramo--hecho').length).toBe(5);
        expect(barra.querySelectorAll('.creacion-progreso__tramo--actual').length).toBe(1);
    });

    it('no se puede volver atrás ni saltar: los pasos no son botones ni enlaces', () => {
        const fila = el().querySelector('.creacion-pasos')!;
        expect(fila.querySelectorAll('button, a, [tabindex]').length).toBe(0);
    });

    it('la franja, el cuerpo en dos columnas y el pie con una nota y la acción', () => {
        expect(el().querySelector('.ficha-franja')?.textContent).toContain('Puntos por repartir');
        expect(el().querySelector('.creacion-cuerpo__tarea .tarea')).not.toBeNull();
        expect(el().querySelector('.creacion-cuerpo__lateral .lateral')).not.toBeNull();
        expect(el().querySelector('.creacion-pie__nota')?.textContent).toContain('Un paso hecho no se puede deshacer.');
        expect(el().querySelector('.creacion-pie__acciones .seguir')).not.toBeNull();
        host.lateral = false;
        host.franja = [];
        fixture.detectChanges();
        expect(el().querySelector('.creacion-cuerpo--sin-lateral')).not.toBeNull();
        // Un paso sin cifras no pinta la franja.
        expect(el().querySelector('.ficha-franja')).toBeNull();
    });

    it('la ventana de elección: título, subtítulo, ✕ solo si se puede cerrar, y el pie con la secundaria y la principal', () => {
        host.ventana = true;
        fixture.detectChanges();
        const ventana = el().querySelector('[role="dialog"]')!;
        expect(ventana.getAttribute('aria-modal')).toBe('true');
        expect(ventana.querySelector('h2')?.textContent).toContain('Elige una dote');
        expect(ventana.textContent).toContain('Dote adicional de guerrero');
        const lados = ventana.querySelectorAll('.creacion-ventana__pie-lado');
        expect(lados[0].querySelector('.secundaria')).not.toBeNull();
        expect(lados[1].querySelector('.principal')).not.toBeNull();
        (ventana.querySelector('[aria-label="Cerrar"]') as HTMLButtonElement).click();
        expect(host.vecesCerrar).toBe(1);
        host.cerrable = false;
        fixture.detectChanges();
        expect(ventana.querySelector('[aria-label="Cerrar"]')).toBeNull();
    });

    it('lo que falta para seguir sale en el pie en lugar de la nota y lleva a su fila; en la ventana, también', () => {
        host.falta = { texto: 'Elige el extra de Interpretar 1.', destino: 'fila' };
        host.ventana = true;
        fixture.detectChanges();
        expect(el().querySelector('.creacion-pie__nota')).toBeNull();
        expect(el().querySelector('.creacion-ventana__falta')?.textContent).toContain('Elige el extra de Interpretar 1.');
        document.body.appendChild(el());
        (el().querySelector('.creacion-pie__falta button') as HTMLButtonElement).click();
        expect(document.activeElement).toBe(el().querySelector('.en-la-fila'));

        // Sin un sitio al que llevar, es solo el texto.
        host.falta = { texto: 'Tienes demasiadas ventajas: quita alguna.' };
        fixture.detectChanges();
        expect(el().querySelector('.creacion-pie__falta')?.textContent).toContain('quita alguna');
        expect(el().querySelector('.creacion-pie__falta button')).toBeNull();

        host.falta = null;
        fixture.detectChanges();
        expect(el().querySelector('.creacion-pie__nota')).not.toBeNull();
    });

    it('mientras hay una ventana de elección abierta, se sabe (la ficha flotante se apaga)', () => {
        expect(hayVentanaDeCreacionAbierta()).toBeFalse();
        host.ventana = true;
        fixture.detectChanges();
        expect(hayVentanaDeCreacionAbierta()).toBeTrue();
        host.ventana = false;
        fixture.detectChanges();
        expect(hayVentanaDeCreacionAbierta()).toBeFalse();
    });
});

describe('Las reglas del marco de la creación', () => {
    it('el paso que se ve sale de la pestaña interna; la tienda es «Equipo»', () => {
        expect(pasoCreacionDeLaPestana(0, { enTienda: false, eligiendoDotesSinConjuros: false })).toBe('raza');
        expect(pasoCreacionDeLaPestana(5, { enTienda: false, eligiendoDotesSinConjuros: false })).toBe('habilidades');
        expect(pasoCreacionDeLaPestana(6, { enTienda: false, eligiendoDotesSinConjuros: false })).toBe('conjuros');
        expect(pasoCreacionDeLaPestana(6, { enTienda: false, eligiendoDotesSinConjuros: true })).toBe('clases');
        expect(pasoCreacionDeLaPestana(4, { enTienda: true, eligiendoDotesSinConjuros: false })).toBe('equipo');
    });

    it('el botón dice a qué paso sigue, salvo donde depende del nivel', () => {
        const todos = { conVentajas: true, conConjuros: false };
        expect(textoContinuarCreacion('basicos', todos)).toBe('Continuar: Plantillas');
        expect(textoContinuarCreacion('plantillas', todos)).toBe('Continuar: Ventajas');
        expect(textoContinuarCreacion('plantillas', { ...todos, conVentajas: false })).toBe('Continuar: Clases');
        expect(textoContinuarCreacion('habilidades', todos)).toBe('Continuar');
    });

    it('«Formación» (Magic of Incarnum) sale antes de «Equipo» solo si puede moldear, y lleva a la tienda', () => {
        const opciones = { conVentajas: true, conConjuros: false };
        expect(pasosCreacionVisibles(opciones).map((p) => p.id)).not.toContain('formacion');
        expect(pasosCreacionVisibles({ ...opciones, conFormacion: true }).map((p) => p.id).slice(-2)).toEqual(['formacion', 'equipo']);
        expect(pasoCreacionDeLaPestana(4, { enTienda: false, enFormacion: true, eligiendoDotesSinConjuros: false })).toBe('formacion');
        expect(pasoCreacionDeLaPestana(4, { enTienda: true, enFormacion: true, eligiendoDotesSinConjuros: false })).toBe('equipo');
        expect(textoContinuarCreacion('formacion', { ...opciones, conFormacion: true })).toBe('Continuar: Equipo');
    });

    it('la línea de la cabecera', () => {
        expect(lineaPersonajeCreacion({ Raza: { Nombre: '' } } as unknown as Personaje)).toBe('Elige la raza');
        const pj = { Raza: { Nombre: 'Humano' }, desgloseClases: [{ Nombre: 'Guerrero', Nivel: 5 }], Alineamiento: 'Neutral bueno' } as unknown as Personaje;
        expect(lineaPersonajeCreacion(pj)).toBe('Humano · Guerrero 5 · Neutral bueno');
    });

    it('«Tu personaje» solo enseña lo que ya tiene', () => {
        const sinGenerar = { Fuerza: 10, Destreza: 10, Constitucion: 10, Inteligencia: 10, Sabiduria: 10, Carisma: 10,
            ModFuerza: 0, ModDestreza: 0, ModConstitucion: 0, ModInteligencia: 0, ModSabiduria: 0, ModCarisma: 0,
            Correr: 30, Ataque_base: '', Vida: 0, Ca: 0, Dotes: [] } as unknown as Personaje;
        const vacio = modeloTuPersonaje(sinGenerar);
        expect(vacio.casillas).toEqual([]);
        expect(vacio.pares.map((p) => p.nombre)).toEqual(['Velocidad']);
        const generado = modeloTuPersonaje({ ...sinGenerar, Fuerza: 16, ModFuerza: 3, Vida: 12, Ca: 15, Ataque_base: '+1',
            Dotes: [{ Nombre: 'Soltura con un arma', Extra: 'Espada larga', Origen: '' }] } as unknown as Personaje);
        expect(generado.casillas[0]).toEqual(jasmine.objectContaining({ abreviatura: 'FUE', valor: '16', modificador: '+3' }));
        expect(generado.pares.map((p) => p.nombre)).toEqual(['Puntos de golpe', 'Clase de armadura', 'Iniciativa', 'Ataque base', 'Fortaleza', 'Reflejos', 'Voluntad', 'Velocidad']);
        expect(generado.dotes.map((d) => d.texto)).toEqual(['Soltura con un arma (Espada larga)']);
        // Con lo que suman sus aptitudes a la velocidad en tierra (el monje 3), solo si la tiene.
        expect(modeloTuPersonaje({ ...sinGenerar, Correr_aptitudes: 10 } as Personaje).pares.find((p) => p.nombre === 'Velocidad')?.valor).toBe("40'");
        expect(modeloTuPersonaje({ ...sinGenerar, Correr: 0, Correr_aptitudes: 10 } as Personaje).pares.map((p) => p.nombre)).toEqual([]);
    });
});

@Component({
    template: `
        <app-creacion-cuerpo [lateral]="!!mirada">
            <div creacionTarea class="tarea"><button type="button" class="fila" (click)="mirada = 'Elfo'">Elfo</button></div>
            <div creacionLateral>
                <app-creacion-vista-previa *ngIf="mirada" titulo="La raza que miras" [clave]="mirada" (cerrar)="mirada = null">
                    <p class="detalle">{{mirada}}</p>
                </app-creacion-vista-previa>
            </div>
        </app-creacion-cuerpo>`,
    standalone: false
})
class VistaPreviaDePruebaComponent {
    mirada: string | null = null;
}

describe('La vista previa de la creación', () => {
    let fixture: ComponentFixture<VistaPreviaDePruebaComponent>;
    const el = (): HTMLElement => fixture.nativeElement;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            declarations: [VistaPreviaDePruebaComponent, ...CREACION_MARCO_COMPONENTES, ...FICHA_DETALLE_COMPONENTES, TextoManualComponent],
            imports: [MatIconModule, MatTooltipModule],
        }).compileComponents();
        fixture = TestBed.createComponent(VistaPreviaDePruebaComponent);
        document.body.appendChild(fixture.nativeElement);
        fixture.detectChanges();
    });

    afterEach(() => fixture.nativeElement.remove());

    it('sin nada abierto no hay columna derecha: la lista ocupa todo el ancho', () => {
        expect(el().querySelector('.creacion-cuerpo')?.classList).toContain('creacion-cuerpo--sin-lateral');
        expect(el().querySelector('app-creacion-vista-previa')).toBeNull();
    });

    it('al pulsar una fila se abre, recibe el foco y se cierra con su ✕', fakeAsync(() => {
        (el().querySelector('.fila') as HTMLButtonElement).click();
        fixture.detectChanges();
        tick();

        const vista = el().querySelector('#creacion-vista-previa') as HTMLElement;
        expect(el().querySelector('.creacion-cuerpo')?.classList).not.toContain('creacion-cuerpo--sin-lateral');
        expect(vista.getAttribute('aria-label')).toBe('La raza que miras');
        expect(el().querySelector('.detalle')?.textContent).toBe('Elfo');
        expect(document.activeElement).toBe(vista);

        (el().querySelector('.creacion-vista-previa__cerrar') as HTMLButtonElement).click();
        fixture.detectChanges();
        expect(el().querySelector('app-creacion-vista-previa')).toBeNull();
        expect(el().querySelector('.creacion-cuerpo')?.classList).toContain('creacion-cuerpo--sin-lateral');
    }));
});

@Component({
    template: `
        <div class="caja" style="display: flex; width: 800px; height: 420px">
            <app-creacion-marco>
                <app-creacion-cuerpo [lateral]="true">
                    <div creacionTarea class="tarea">La lista</div>
                    <div creacionLateral>
                        <app-creacion-vista-previa titulo="La raza que miras" clave="elfo">
                            <div class="datos" style="height: 1200px">Los datos de la ficha</div>
                        </app-creacion-vista-previa>
                    </div>
                </app-creacion-cuerpo>
                <app-creacion-pie nota="Elígela con «Elegir y continuar».">
                    <button type="button">Abrir su ficha completa</button>
                    <button type="button">Elegir Elfo y continuar</button>
                </app-creacion-pie>
            </app-creacion-marco>
        </div>`,
    standalone: false
})
class VistaPreviaApiladaDePruebaComponent { }

describe('La vista previa con la creación apilada', () => {
    let fixture: ComponentFixture<VistaPreviaApiladaDePruebaComponent>;
    const el = (): HTMLElement => fixture.nativeElement;
    const caja = (selector: string): DOMRect => (el().querySelector(selector) as HTMLElement).getBoundingClientRect();

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            declarations: [VistaPreviaApiladaDePruebaComponent, ...CREACION_MARCO_COMPONENTES, ...FICHA_DETALLE_COMPONENTES, TextoManualComponent],
            imports: [MatIconModule, MatTooltipModule],
        }).compileComponents();
        fixture = TestBed.createComponent(VistaPreviaApiladaDePruebaComponent);
        document.body.appendChild(fixture.nativeElement);
        fixture.detectChanges();
    });

    afterEach(() => fixture.nativeElement.remove());

    it('el pie no tapa los datos: va pegado abajo mientras se lee y, al final, detrás de la vista previa', () => {
        // En el móvil la vista previa es una hoja con el pie fijo: esto es la creación apilada de 700 px para arriba.
        if (window.matchMedia('(max-width: 699.98px)').matches) {
            pending('La ventana de las pruebas mide menos de 700 px.');
            return;
        }
        const desplazable = el().querySelector('app-ficha-detalle.creacion > .ficha') as HTMLElement;
        const pie = el().querySelector('.creacion-pie') as HTMLElement;

        expect(getComputedStyle(el().querySelector('.creacion-cuerpo') as HTMLElement).gridTemplateColumns.split(' ').length).toBe(1);
        expect(caja('.creacion-cuerpo').bottom).toBeGreaterThanOrEqual(caja('app-creacion-vista-previa').bottom - 1);
        expect(getComputedStyle(pie).position).toBe('sticky');
        expect(Math.abs(caja('.creacion-pie').bottom - desplazable.getBoundingClientRect().bottom)).toBeLessThan(1);

        desplazable.scrollTop = desplazable.scrollHeight;
        expect(caja('.creacion-pie').top).toBeGreaterThanOrEqual(caja('app-creacion-vista-previa').bottom);
    });
});

@Component({
    template: `
        <div class="caja" style="display: flex; width: 800px; height: 420px">
            <app-creacion-marco>
                <app-creacion-cuerpo [lateral]="true">
                    <div creacionTarea class="tarea" style="height: 900px">La tabla del paso</div>
                    <div creacionLateral class="lateral" style="height: 300px">Tu personaje</div>
                </app-creacion-cuerpo>
                <app-creacion-pie nota="Sistema homebrew, solo con permiso del máster.">
                    <button type="button">Continuar: Clases</button>
                </app-creacion-pie>
            </app-creacion-marco>
        </div>`,
    standalone: false
})
class PasoApiladoDePruebaComponent { }

describe('Un paso con la creación apilada (el plegable y el móvil)', () => {
    let fixture: ComponentFixture<PasoApiladoDePruebaComponent>;
    const el = (): HTMLElement => fixture.nativeElement;
    const caja = (selector: string): DOMRect => (el().querySelector(selector) as HTMLElement).getBoundingClientRect();

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            declarations: [PasoApiladoDePruebaComponent, ...CREACION_MARCO_COMPONENTES, ...FICHA_DETALLE_COMPONENTES, TextoManualComponent],
            imports: [MatIconModule, MatTooltipModule],
        }).compileComponents();
        fixture = TestBed.createComponent(PasoApiladoDePruebaComponent);
        document.body.appendChild(fixture.nativeElement);
        fixture.detectChanges();
    });

    afterEach(() => fixture.nativeElement.remove());

    it('nada se pinta encima de la tarea: la lateral va debajo y el pie, detrás del cuerpo', () => {
        expect(getComputedStyle(el().querySelector('.creacion-cuerpo') as HTMLElement).gridTemplateColumns.split(' ').length).toBe(1);
        const tarea = caja('.creacion-cuerpo__tarea');
        expect(caja('.creacion-cuerpo').bottom).toBeGreaterThanOrEqual(caja('.lateral').bottom - 1);
        expect(caja('.creacion-cuerpo__lateral').top).toBeGreaterThanOrEqual(tarea.bottom - 1);
        expect(caja('.creacion-pie').top).toBeGreaterThanOrEqual(caja('.creacion-cuerpo').bottom - 1);
    });
});
