import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FICHA_DETALLE_COMPONENTES } from 'src/app/components/detalles/ficha';
import { DescripcionEquipoComponent } from 'src/app/components/shared/descripcion-equipo/descripcion-equipo.component';
import { TextoManualComponent } from 'src/app/components/shared/texto-manual/texto-manual.component';
import { EntradaEquipo } from 'src/app/interfaces/equipo';
import { ManualDetalleNavigationService } from 'src/app/services/manual-detalle-navigation.service';
import { UserService } from 'src/app/services/user.service';
import {
    normalizeConjuntoObjetos,
    normalizeEncantamiento,
    normalizeMaterial,
    normalizeMunicion,
    normalizeObjeto,
} from 'src/app/services/utils/equipo-mapper';
import {
    crearArmaEspecificaApi,
    crearBarajaApi,
    crearConjuntoApi,
    crearEncantamientoApi,
    crearMaterialApi,
    crearMunicionApi,
    crearObjetoApi,
    crearObjetoGenericoApi,
} from 'src/testing/equipo-api';
import { textoPrecio } from 'src/app/services/utils/equipo-texto';
import { DetallesEquipoComponent } from './detalles-equipo.component';
import { lectorFicha, limpio } from 'src/testing/ficha-detalle';

describe('DetallesEquipoComponent', () => {
    let fixture: ComponentFixture<DetallesEquipoComponent>;
    let component: DetallesEquipoComponent;
    let manualNav: jasmine.SpyObj<ManualDetalleNavigationService>;
    const elemento = (): HTMLElement => fixture.nativeElement as HTMLElement;
    const { texto, tipoCabecera, etiquetasDatos, valor, titulos, enlace, bloque, lateral } = lectorFicha(elemento);
    /** Las filas de la tabla de un bloque, con sus celdas separadas por « · ». */
    const filas = (titulo: string): string[] => Array.from(bloque(titulo)?.querySelectorAll('tr') ?? [])
        .map((tr) => Array.from(tr.querySelectorAll('th, td')).map((celda) => limpio(celda)).join(' · '));

    /** La cuenta: con el permiso `objetos`, según la prueba. */
    let conPermisoObjetos = false;
    const usuario = { can: (recurso: string, accion: string) => conPermisoObjetos && recurso === 'objetos' && accion === 'create' };

    beforeEach(async () => {
        conPermisoObjetos = false;
        manualNav = jasmine.createSpyObj<ManualDetalleNavigationService>('ManualDetalleNavigationService', ['abrirDetalleManual']);
        await TestBed.configureTestingModule({
            declarations: [DetallesEquipoComponent, TextoManualComponent, DescripcionEquipoComponent, ...FICHA_DETALLE_COMPONENTES],
            providers: [
                { provide: ManualDetalleNavigationService, useValue: manualNav },
                { provide: UserService, useValue: usuario },
            ],
            schemas: [NO_ERRORS_SCHEMA],
        }).compileComponents();
        fixture = TestBed.createComponent(DetallesEquipoComponent);
        component = fixture.componentInstance;
    });

    function mostrar(entrada: EntradaEquipo): void {
        component.entrada = entrada;
        fixture.detectChanges();
    }

    it('la tabla de tirada de un mazo: cada carta con su carta de juego y su palo, su color y lo que hace al salir', () => {
        mostrar({ tipo: 'objeto', item: normalizeObjeto(crearBarajaApi()) });

        expect(titulos()).toContain('Tabla de tirada');
        const tabla = bloque('Tabla de tirada');
        expect(limpio(tabla!.querySelector('.tirada-resumen')!)).toBe('Mazo de 4 · pág. 278');
        expect(filas('Tabla de tirada')).toEqual([
            'Carta · Carta de juego · Carta del tarot · Efecto · Al salir',
            'Caballero (Buena) · J♥Valet de corazones · Sota de espadas · Efecto de Caballero. · ',
            'Bufón (Buena) · 🃏Comodín (sin extra) · XII. El Colgado · Efecto de Bufón. · Se descarta · Puede sacar 2 más',
            'Loco (Mala) · 🃏Comodín (con extra) · 0. El Loco · Efecto de Loco. · Se descarta · Hay que sacar 1 más',
            'Mazmorra (Mala) · A♠As de picas · Cuatro de espadas · Efecto de Mazmorra. · No se saca más',
        ]);
        // El color de la carta sale de si es buena o mala; el tarot, sin símbolo, va sin dato pequeño.
        const cartas = Array.from(tabla!.querySelectorAll('.tirada-carta'));
        expect(cartas.map((carta) => [limpio(carta), carta.classList.contains('good') ? 'good' : carta.classList.contains('bad') ? 'bad' : ''])).toEqual([
            ['J♥', 'good'], ['🃏', 'good'], ['🃏', 'bad'], ['A♠', 'bad'],
        ]);
    });

    it('una tabla de dado lleva su rango, y sin equivalencias la valoración va en su columna', () => {
        mostrar({ tipo: 'objeto', item: normalizeObjeto(crearObjetoApi({
            Tablas_tirada: [{
                Id: 2, Nombre: 'Bolsa gris', Descripcion: null, Pagina: 253, Tipo: 'dado', Dados: 1, Caras: 100,
                Resultados: [
                    { Id: 1, Minimo: 1, Maximo: 30, Nombre: 'Murciélago', Descripcion: 'Uno.', Valoracion: 'neutra', Se_retira: false,
                        Tiradas_extra: 0, Tiradas_extra_obligatorias: false, Termina: false, Equivalencias: [] },
                    { Id: 2, Minimo: 31, Maximo: 100, Nombre: 'Rata', Descripcion: 'Otro.', Valoracion: null, Se_retira: true,
                        Tiradas_extra: 1, Tiradas_extra_obligatorias: false, Termina: false, Equivalencias: [] },
                ],
            }],
        })) });

        // La página es la del objeto: no se repite.
        expect(limpio(bloque('Bolsa gris')!.querySelector('.tirada-resumen')!)).toBe('1d100');
        expect(filas('Bolsa gris')).toEqual([
            'Tirada · Resultado · Valoración · Efecto · Al salir',
            '1–30 · Murciélago (Neutra) · Neutra · Uno. · ',
            '31–100 · Rata ·  · Otro. · No se repite · Puede tirar 1 más',
        ]);
    });

    it('sin tablas de tirada no sale el bloque', () => {
        mostrar({ tipo: 'objeto', item: normalizeObjeto(crearObjetoApi()) });
        expect(component.tablasTirada).toEqual([]);
        expect(titulos()).not.toContain('Tabla de tirada');
    });

    it('el lápiz «Modificar» sale con el permiso objetos y alguien que lo escuche, y da la entrada con su tipo', () => {
        const entrada: EntradaEquipo = { tipo: 'objeto', item: normalizeObjeto(crearObjetoApi()) };
        mostrar(entrada);
        expect(component.puedeModificar).toBeFalse();
        const recibidas: EntradaEquipo[] = [];
        component.modificar.subscribe((valor: EntradaEquipo) => recibidas.push(valor));
        expect(component.puedeModificar).toBeFalse();
        conPermisoObjetos = true;
        expect(component.puedeModificar).toBeTrue();
        component.modificar.emit(component.entrada);
        expect(recibidas).toEqual([entrada]);
    });

    it('un objeto enseña su tipo, ranura, aura, modificadores y creación, sin pastillas', () => {
        mostrar({ tipo: 'objeto', item: normalizeObjeto(crearObjetoApi()) });
        expect(elemento().querySelector('.ficha-cabecera__nombre')?.textContent?.trim()).toBe('Capa de resistencia +1');
        expect(tipoCabecera()).toBe('Objeto maravilloso · Mágico');
        expect(elemento().querySelector('.ficha-cabecera__manual')?.textContent).toContain('Guía del Dungeon Master · pág. 253');
        expect(valor('Precio')).toBe(textoPrecio(1000));
        expect(valor('Ranura')).toBe('Hombros');
        expect(valor('Aura')).toBe('Débil, abjuración');
        expect(valor('Nivel de lanzador')).toBe('5');
        expect(valor('Activación')).toBe('Uso o continuo');
        expect(texto()).toContain('Salvaciones +1 (resistencia)');
        expect(titulos()).toEqual(jasmine.arrayContaining(['Descripción', 'Modificadores', 'Creación']));
        expect(valor('Coste')).toBe(textoPrecio(500));
        expect(valor('PX')).toBe('40');
        expect(enlace('Crear objeto maravilloso')).toBeTruthy();
        expect(enlace('Resistencia')).toBeTruthy();
        expect(elemento().querySelector('mat-chip')).toBeNull();
    });

    it('no enseña lo que la API da null ni lo vacío', () => {
        mostrar({ tipo: 'objeto', item: normalizeObjeto(crearObjetoApi()) });
        for (const etiqueta of ['Arma base', 'Armadura base', 'Mejora', 'Material', 'Nivel de objeto', 'Cargas', 'Usos al día', 'Para usarlo', 'Montura', 'Conjunto'])
            expect(etiquetasDatos('.ficha-datos-contenedor--tarjeta')).not.toContain(etiqueta);
        expect(valor('Otros requisitos')).toBeNull();
        expect(titulos()).not.toContain('Aptitudes especiales');
        expect(titulos()).not.toContain('Conjuros');
        expect(texto()).not.toContain('null');
    });

    it('las cargas que se recuperan cada día lo dicen; las que se gastan, solo su número', () => {
        mostrar({ tipo: 'objeto', item: normalizeObjeto(crearObjetoApi({ Cargas: 3, Cargas_se_recuperan: true })) });
        expect(valor('Cargas')).toBe('3 al día (se recuperan al amanecer)');
        mostrar({ tipo: 'objeto', item: normalizeObjeto(crearObjetoApi({ Cargas: 25 })) });
        expect(valor('Cargas')).toBe('25');
    });

    it('la descripción va con su origen y, si está traducida, con el nombre original', () => {
        mostrar({ tipo: 'objeto', item: normalizeObjeto(crearObjetoApi({ Traducido: true })) });
        expect(texto()).toContain('Una capa que protege a quien la lleva.');
        expect(texto()).toContain('Descripción propia');
        expect(texto()).toContain('Traducido: Cloak of resistance +1');
    });

    it('abre las dotes y los conjuros de la creación', () => {
        const dote = spyOn(component.doteDetallesId, 'emit');
        const conjuro = spyOn(component.conjuroDetallesId, 'emit');
        mostrar({ tipo: 'objeto', item: normalizeObjeto(crearObjetoApi()) });
        enlace('Crear objeto maravilloso').click();
        enlace('Resistencia').click();
        expect(dote).toHaveBeenCalledWith(300);
        expect(conjuro).toHaveBeenCalledWith(2);
    });

    it('los conjuros de un objeto van en una tabla, sin las columnas vacías', () => {
        const conjuro = spyOn(component.conjuroDetallesId, 'emit');
        mostrar({ tipo: 'objeto', item: normalizeObjeto(crearObjetoApi({
            Conjuros: [{ Id: 9, Nombre: 'Proyectil mágico', Nivel_lanzador: 3, Cargas_por_uso: null, Usos_por_dia: 2 }],
        })) });
        expect(filas('Conjuros')).toEqual(['Conjuro · Nivel de lanzador · Usos al día', 'Proyectil mágico · 3 · 2/día']);
        enlace('Proyectil mágico').click();
        expect(conjuro).toHaveBeenCalledWith(9);
    });

    it('un genérico de un conjuro enseña la fórmula del precio', () => {
        mostrar({ tipo: 'objeto', item: normalizeObjeto(crearObjetoGenericoApi()) });
        expect(valor('Precio')).toBe('50 po × nivel del conjuro × nivel de lanzador');
        expect(valor('Conjuros hasta el nivel')).toBe('3');
        // Las veces que suma el componente caro (`Usos_componente_caro`), en el tooltip del precio.
        expect(component.datos.find((dato) => dato.etiqueta === 'Precio')?.ayuda)
            .toBe('El conjuro de nivel 0 cuenta como ½. El conjuro se elige al comprarlo. Si el conjuro tiene un componente caro, se suma su precio.');
    });

    it('un material dice qué da a quien lleva la pieza, según a qué se aplica', () => {
        mostrar({ tipo: 'material', item: normalizeMaterial(crearMaterialApi({ Modificadores: [{
            Aplicacion: { Id: 8, Nombre: 'Armadura pesada' }, Objetivo: { Id: 12, Nombre: 'Reducción del daño' },
            Tipo_bonificador: { Id: 19, Nombre: 'Sin tipo' }, Valor: 3, Supera: '-', Condicion: null,
        }], Cambios: [7, 8].map((Id) => ({
            Aplicacion: { Id, Nombre: Id === 7 ? 'Armadura intermedia' : 'Armadura pesada' }, Penalizador: -3, Destreza_maxima: -2,
            Fallo_arcano: 10, Categoria_peso: 1, Multiplica_fallo_arcano: 2, Multiplica_peso: 1.1, Peso: 5,
        })) })) });
        expect(component.modificadores).toEqual([
            { texto: 'Armadura pesada: reducción del daño 3/-', condicional: false },
            {
                texto: 'Armadura intermedia y armadura pesada: penalizador -3, Destreza máxima -2, fallo arcano +10%, '
                    + 'fallo arcano ×2, una categoría más pesada, peso ×1,1, pesa 5 lb más',
                condicional: false,
            },
        ]);
    });

    it('un material enseña sus efectos, sus propiedades y sus costes en una tabla', () => {
        mostrar({ tipo: 'material', item: normalizeMaterial(crearMaterialApi()) });
        expect(tipoCabecera()).toBe('Material especial');
        expect(valor('Dureza')).toBe('15');
        expect(valor('Peso')).toBe('×0,5');
        expect(valor('Destreza máxima')).toBe('+2');
        expect(etiquetasDatos('.ficha-datos-contenedor--tarjeta')).not.toContain('Daño');
        expect(texto()).toContain('Cuenta como de gran calidad');
        expect(texto()).toContain('La armadura cuenta una categoría más ligera');
        expect(texto()).not.toContain('Supera la reducción de daño');
        expect(filas('Coste según a qué se aplica')).toEqual([
            'Se aplica a · Coste',
            `Armadura ligera · +${textoPrecio(1000)}`,
            `Escudo · +${textoPrecio(1000)}`,
        ]);
    });

    it('la munición enseña su lote y abre las armas que la disparan', () => {
        const emit = spyOn(component.armaDetallesId, 'emit');
        mostrar({ tipo: 'municion', item: normalizeMunicion(crearMunicionApi()) });
        expect(tipoCabecera()).toBe('Munición');
        expect(valor('Precio')).toBe('1 po las 20');
        expect(valor('Peso')).toBe('3 lb las 20');
        enlace('Arco corto').click();
        expect(emit).toHaveBeenCalledWith(48);
    });

    it('una aptitud especial enseña su bonificador, a qué se aplica y sus requisitos', () => {
        const dote = spyOn(component.doteDetallesId, 'emit');
        mostrar({ tipo: 'encantamiento', item: normalizeEncantamiento(crearEncantamientoApi()) });
        expect(tipoCabecera()).toBe('Aptitud especial');
        expect(valor('Bonificador equivalente')).toBe('+1');
        expect(valor('Se aplica a')).toBe('armas cuerpo a cuerpo');
        expect(valor('Solo armas')).toBe('perforante, cortante');
        expect(etiquetasDatos('.ficha-datos-contenedor--tarjeta')).not.toContain('Precio');
        expect(etiquetasDatos('.ficha-datos-contenedor--tarjeta')).not.toContain('Requiere antes');
        expect(titulos()).toContain('Requisitos para crearla');
        enlace('Fabricar armas y armaduras mágicas').click();
        expect(dote).toHaveBeenCalledWith(332);
    });

    it('una aptitud que pide otra antes la enlaza', () => {
        const emit = spyOn(component.equipoDetalles, 'emit');
        mostrar({ tipo: 'encantamiento', item: normalizeEncantamiento(crearEncantamientoApi({ Aptitudes_previas: [{ Id: 4, Nombre: 'Llameante' }, { Id: 6, Nombre: 'Gélida' }], Epica: true, Es_plantilla: true })) });
        expect(valor('Requiere antes una de estas')).toBe('Llameante, Gélida');
        expect(valor('Reglas')).toBe('Épicas');
        expect(Array.from(elemento().querySelectorAll('.ficha-etiqueta')).map((e) => e.textContent?.trim())).toContain('Plantilla');
        enlace('Llameante').click();
        expect(emit).toHaveBeenCalledWith({ tipo: 'encantamiento', id: 4 });
    });

    it('un conjunto abre sus piezas y enseña sus bonificaciones en una tabla', () => {
        const emit = spyOn(component.equipoDetalles, 'emit');
        mostrar({ tipo: 'conjunto', item: normalizeConjuntoObjetos(crearConjuntoApi()) });
        expect(tipoCabecera()).toBe('Conjunto de objetos');
        expect(filas('Bonificaciones del conjunto')).toEqual(['Piezas · Bonificación', '2 · +1 a las pruebas de nivel de lanzador.']);
        enlace('Capa de resistencia +1').click();
        expect(emit).toHaveBeenCalledWith({ tipo: 'objeto', id: 40 });
    });

    it('abre el manual desde la cabecera', () => {
        mostrar({ tipo: 'municion', item: normalizeMunicion(crearMunicionApi()) });
        (elemento().querySelector('button.ficha-cabecera__manual') as HTMLButtonElement).click();
        expect(manualNav.abrirDetalleManual).toHaveBeenCalledWith({ id: 54, nombre: 'Manual del jugador' });
    });

    it('un arma mágica específica enseña su arma base (que se abre), su mejora y sus aptitudes', () => {
        const arma = spyOn(component.armaDetallesId, 'emit');
        const equipo = spyOn(component.equipoDetalles, 'emit');
        mostrar({ tipo: 'objeto', item: normalizeObjeto(crearArmaEspecificaApi({ Bonificador_mejora_2: 1 })) });
        expect(tipoCabecera()).toBe('Arma mágica específica · Mágico');
        expect(etiquetasDatos('.ficha-datos-contenedor--tarjeta').slice(0, 2)).toEqual(['Arma base', 'Mejora']);
        expect(valor('Arma base')).toBe('Espada bastarda');
        expect(valor('Mejora')).toBe('+2/+1');
        expect(titulos()).toContain('Aptitudes especiales');
        expect(limpio(lateral('Aptitudes especiales')?.querySelector('ul'))).toBe('Afilada +1');
        expect(component.aptitudesObjeto[0].descripcion).toBe('Dobla el rango de amenaza.');
        enlace('Espada bastarda').click();
        enlace('Afilada').click();
        expect(arma).toHaveBeenCalledWith(33);
        expect(equipo).toHaveBeenCalledWith({ tipo: 'encantamiento', id: 1 });
    });

    it('una armadura específica abre su armadura base y su material', () => {
        const armadura = spyOn(component.armaduraDetallesId, 'emit');
        const equipo = spyOn(component.equipoDetalles, 'emit');
        mostrar({ tipo: 'objeto', item: normalizeObjeto(crearArmaEspecificaApi({
            Nombre: 'Armadura de mithril élfica', Tipo: { Id: 31, Nombre: 'Armadura mágica específica', Categoria: 'magico' },
            Arma_base: null, Armadura_base: { Id: 8, Nombre: 'Cota de mallas' }, Material: { Id: 9, Nombre: 'Mithril' }, Encantamientos: [],
            Bonificador_mejora: 1,
        })) });
        expect(etiquetasDatos('.ficha-datos-contenedor--tarjeta').slice(0, 3)).toEqual(['Armadura base', 'Mejora', 'Material']);
        expect(valor('Armadura base')).toBe('Cota de mallas');
        expect(valor('Material')).toBe('Mithril');
        expect(titulos()).not.toContain('Aptitudes especiales');
        enlace('Cota de mallas').click();
        enlace('Mithril').click();
        expect(armadura).toHaveBeenCalledWith(8);
        expect(equipo).toHaveBeenCalledWith({ tipo: 'material', id: 9 });
    });
});
