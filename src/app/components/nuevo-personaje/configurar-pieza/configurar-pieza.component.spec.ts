import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { normalizeArma } from 'src/app/services/arma.service';
import { textoPrecio } from 'src/app/services/utils/equipo-texto';
import { normalizeEncantamiento, normalizeEquipoCatalogos, normalizeMaterial, normalizeObjeto } from 'src/app/services/utils/equipo-mapper';
import { aptitudesAplicables, articuloDeArma, articuloDeObjeto, materialesAplicables, nuevaPieza } from 'src/app/services/utils/tienda-equipo';
import { crearArmaApi, crearEncantamientoApi, crearEquipoCatalogosApi, crearMaterialApi, crearObjetoApi, crearObjetoGenericoApi } from 'src/testing/equipo-api';
import { CreacionVentanaComponent } from '../marco/creacion-ventana.component';
import { MarcaManualPipe } from 'src/app/components/shared/listado-nombre/marca-manual.pipe';
import { ConfigurarPiezaComponent } from './configurar-pieza.component';

describe('ConfigurarPiezaComponent', () => {
    let fixture: ComponentFixture<ConfigurarPiezaComponent>;
    let component: ConfigurarPiezaComponent;
    const aplicaciones = normalizeEquipoCatalogos(crearEquipoCatalogosApi()).Aplicaciones_material;
    const espada = articuloDeArma(normalizeArma(crearArmaApi({
        Id: 30, Nombre: 'Espada larga', Precio: 15, Peso: 4, Manejo: { Id: 3, Nombre: 'A una mano' }, Tipo_dano: { Id: 3, Nombre: 'Cortante' },
    })));
    const coste = (aplicacion: number, valores: Record<string, number | null>) => ({
        Aplicacion: { Id: aplicacion, Nombre: '' }, Coste: null, Coste_por_libra: null, Multiplicador_precio: null, Coste_encantar: null, ...valores,
    });
    const materiales = [
        normalizeMaterial(crearMaterialApi({ Id: 7, Nombre: 'Adamantina', Cuenta_como_gran_calidad: true, Costes: [coste(1, { Coste: 3000 })] })),
        normalizeMaterial(crearMaterialApi({ Id: 8, Nombre: 'Hierro frío', Cuenta_como_gran_calidad: false, Costes: [coste(1, { Multiplicador_precio: 2, Coste_encantar: 2000 })] })),
        normalizeMaterial(crearMaterialApi({ Id: 3, Nombre: 'Plata alquímica', Cuenta_como_gran_calidad: false, Costes: [coste(3, { Coste: 90 })] })),
        // Solo armaduras: no sale para una espada.
        normalizeMaterial(crearMaterialApi()),
    ];
    const afilada = normalizeEncantamiento(crearEncantamientoApi());
    const iluminadora = normalizeEncantamiento(crearEncantamientoApi({ Id: 2, Nombre: 'Iluminadora', Modificador: 0, Coste: 500, Tipos_dano_requeridos: [] }));
    const velocidad = normalizeEncantamiento(crearEncantamientoApi({ Id: 3, Nombre: 'Velocidad', Modificador: 3, Tipos_dano_requeridos: [] }));
    const defensora = normalizeEncantamiento(crearEncantamientoApi({ Id: 4, Nombre: 'Defensora', Modificador: 1, Tipos_dano_requeridos: [] }));
    const solo_armaduras = normalizeEncantamiento(crearEncantamientoApi({
        Id: 5, Nombre: 'Sombra', Aplica_a: { Arma_cuerpo_a_cuerpo: false, Arma_a_distancia: false, Municion: false, Armadura: true, Escudo: false },
    }));

    function abrir(disponible = 100000): void {
        component.pieza = nuevaPieza(espada);
        component.nueva = true;
        component.materiales = materialesAplicables(espada, materiales, aplicaciones);
        component.aptitudes = aptitudesAplicables(espada, [afilada, iluminadora, velocidad, defensora, solo_armaduras]);
        component.disponible = disponible;
        component.ngOnChanges();
        fixture.detectChanges();
    }

    function lineas(): string[] {
        return component.desglose.map((l) => `${l.etiqueta}: ${l.po}`);
    }

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            declarations: [ConfigurarPiezaComponent, CreacionVentanaComponent],
            imports: [FormsModule, MarcaManualPipe],
            schemas: [NO_ERRORS_SCHEMA],
        }).compileComponents();
        fixture = TestBed.createComponent(ConfigurarPiezaComponent);
        component = fixture.componentInstance;
    });

    it('solo ofrece los materiales y las aptitudes que se aplican a la pieza', () => {
        abrir();
        expect(component.materiales.map((m) => m.material.Nombre)).toEqual(['Adamantina', 'Hierro frío', 'Plata alquímica']);
        expect(component.aptitudes.map((a) => a.Nombre)).toEqual(['Afilada', 'Iluminadora', 'Velocidad', 'Defensora']);
        const texto = fixture.nativeElement.textContent as string;
        expect(texto).toContain('Adamantina');
        expect(texto).not.toContain('Mithril');
        expect(texto).not.toContain('Sombra');
    });

    it('las mejoras de un objeto salen con el conjuro que vale, una única sustituye a otra y se van al cambiar de conjuro', () => {
        const mejora = (Id: number, idEscuela: number) => normalizeEncantamiento({
            Id, Nombre: `Gema ${Id}`, Coste: 1000, Mundana: true, Manual: { Id: 1, Nombre: 'Manual', Pagina: 1 },
            Mejora_de_objeto: { Tipos_objeto: [], Objetos: [], Conjuros: [{ Escuela: { Id: idEscuela, Nombre: 'E' } }], Suma_cd: 1, Suma_nivel_lanzador: 1, Unica: true },
        });
        component.conjuros = [{ Id: 1, Nombre: 'Uno', Escuela: { Id: 3 }, Descriptores: [], Psionico: false, Oficial: true }, { Id: 2, Nombre: 'Dos', Escuela: { Id: 4 }, Descriptores: [], Psionico: false, Oficial: true }];
        component.pieza = nuevaPieza(articuloDeObjeto(normalizeObjeto(crearObjetoGenericoApi())));
        component.aptitudes = [mejora(1, 3), mejora(2, 3), mejora(3, 4)];
        component.disponible = null;
        component.ngOnChanges();
        expect(component.delObjeto).toEqual([]);
        component.elegirConjuro('Uno');
        expect(component.delObjeto.map((m) => m.Id)).toEqual([1, 2]);
        expect(component.textoSumaDeLaMejora(component.delObjeto[0])).toBe('+1 a la CD o, sin salvación, +1 al nivel de lanzador');
        component.alternarMejoraDeObjeto(component.delObjeto[0]);
        component.alternarMejoraDeObjeto(component.delObjeto[1]);
        expect(component.borrador.aptitudes.map((m) => m.Id)).toEqual([2]);
        component.elegirConjuro('Dos');
        expect(component.borrador.aptitudes).toEqual([]);
        expect(component.delObjeto.map((m) => m.Id)).toEqual([3]);
    });

    it('las mejoras sin magia van aparte y siguen al quitar el +1', () => {
        const camara = normalizeEncantamiento(crearEncantamientoApi({ Id: 9, Nombre: 'Cámara para varita', Modificador: 0, Coste: 100, Mundana: true, Tipos_dano_requeridos: [] }));
        abrir();
        component.aptitudes = [afilada, camara];
        component.ngOnChanges();
        expect(component.disponibles).toEqual([afilada]);
        expect(component.mundanas).toEqual([camara]);
        component.alternarAptitud(camara);
        component.elegirMejora(1);
        component.alternarAptitud(afilada);
        component.elegirMejora(0);
        expect(component.borrador.aptitudes).toEqual([camara]);
        expect(component.motivo).toBeNull();
        fixture.detectChanges();
        expect(fixture.nativeElement.textContent).toContain('Mejoras sin magia');
    });

    it('un personaje épico escribe la mejora y pasa de los topes', () => {
        component.epico = true;
        abrir(3000000);
        expect(component.mejoraEscrita('99')).toBe(40);
        component.elegirMejora(8);
        component.alternarAptitud(velocidad);
        expect(component.motivo).toBeNull();
        // 11 × 11 × 2.000 × 10.
        expect(component.precio).toBe(2420315);
    });

    it('precio con material, mejora y aptitudes (Guía del DM)', () => {
        abrir();
        component.elegirMaterial(component.materiales[0]);
        component.elegirMejora(1);
        component.alternarAptitud(afilada);
        component.alternarAptitud(iluminadora);
        // Adamantina ya es de gran calidad; +1 afilada = +2: 2.000 × 4; iluminadora, 500 fijos.
        expect(lineas()).toEqual(['Espada larga: 15', 'Adamantina: 3000', 'Bonificador +2 (+1, afilada +1): 8000', 'Iluminadora: 500']);
        expect(component.precio).toBe(11515);
        expect(component.textoBoton).toBe(`Añadir la pieza · ${textoPrecio(11515)}`);
    });

    it('el hierro frío multiplica el precio y cobra encantarlo; la plata, según el manejo', () => {
        abrir();
        component.elegirMaterial(component.materiales[1]);
        component.elegirMejora(1);
        expect(lineas()).toEqual(['Espada larga (×2): 30', 'Gran calidad: 300', 'Bonificador +1 (+1): 2000', 'Encantar hierro frío: 2000']);
        component.elegirMaterial(component.materiales[2]);
        component.elegirMejora(0);
        expect(component.precio).toBe(105);
    });

    it('sin mejora no hay aptitudes, y bajar a «Sin» las quita', () => {
        abrir();
        component.alternarAptitud(afilada);
        expect(component.borrador.aptitudes).toEqual([]);
        component.elegirMejora(2);
        component.alternarAptitud(afilada);
        expect(component.total).toBe(3);
        component.elegirMejora(0);
        expect(component.borrador.aptitudes).toEqual([]);
    });

    it('una aptitud que pide otra sale al llevarla, y se va con ella', () => {
        const explosiva = normalizeEncantamiento(crearEncantamientoApi({
            Id: 9, Nombre: 'Explosiva', Tipos_dano_requeridos: [], Aptitudes_previas: [{ Id: 2, Nombre: 'Iluminadora' }],
        }));
        component.pieza = nuevaPieza(espada);
        component.materiales = [];
        component.aptitudes = [iluminadora, explosiva];
        component.disponible = 100000;
        component.ngOnChanges();
        component.elegirMejora(1);
        expect(component.disponibles).toEqual([iluminadora]);
        component.alternarAptitud(iluminadora);
        expect(component.disponibles).toEqual([iluminadora, explosiva]);
        component.alternarAptitud(explosiva);
        component.alternarAptitud(iluminadora);
        expect(component.borrador.aptitudes).toEqual([]);
    });

    it('no deja pasar de +10', () => {
        abrir(10000000);
        component.elegirMejora(5);
        component.alternarAptitud(velocidad);
        component.alternarAptitud(afilada);
        component.alternarAptitud(defensora);
        expect(component.total).toBe(10);
        expect(component.puedeGuardar).toBeTrue();
        const masDe10 = normalizeEncantamiento(crearEncantamientoApi({ Id: 6, Nombre: 'Vorpal', Modificador: 5, Tipos_dano_requeridos: [] }));
        component.alternarAptitud(masDe10);
        expect(component.total).toBe(15);
        expect(component.puedeGuardar).toBeFalse();
        expect(component.textoBoton).toBe('Pasa de +10');
    });

    it('avisa si no llega el dinero (lo que queda más lo que ya costaba)', () => {
        abrir(2000);
        component.elegirMejora(1);
        expect(component.falta).toBe(315);
        expect(component.puedeGuardar).toBeFalse();
        expect(component.textoBoton).toBe('No te llega el dinero');
        fixture.detectChanges();
        expect(fixture.nativeElement.textContent).toContain('te faltan 315 po');
    });

    it('sin objetos a medida solo deja la gran calidad', () => {
        component.politica = { objetosMagicos: true, aMedida: false, precioMaximo: null, copiarConjuros: true };
        abrir();
        expect(fixture.nativeElement.textContent).toContain('Esta campaña no permite objetos a medida');
        expect(fixture.nativeElement.querySelector('[aria-label="Material"]')).toBeNull();
    });

    it('al elegir el conjuro, se pone a su nivel más bajo con el nivel de lanzador más bajo, y al subirlo, el de ese nivel', () => {
        component.pieza = nuevaPieza(articuloDeObjeto(normalizeObjeto(crearObjetoGenericoApi())));
        component.conjuros = [{ Id: 1, Nombre: 'Curar', Escuela: { Id: 1 }, Descriptores: [], Psionico: false, Oficial: true, Niveles_lanzador_minimos: [{ Nivel: 2, Nivel_lanzador: 4 }] },
            { Id: 2, Nombre: 'Curar mente', Escuela: { Id: 1 }, Descriptores: [], Psionico: true, Oficial: true }];
        component.ngOnChanges();
        expect(component.conjurosPara('cur').map((conjuro) => conjuro.Id)).toEqual([1]);
        component.elegirConjuro('Curar');
        expect([component.borrador.nivelConjuro, component.borrador.nivelLanzador, component.nivelMasBajo, component.lanzadorMinimo]).toEqual([2, 4, 2, 4]);
        component.ponerNivelDelConjuro(3);
        expect([component.borrador.nivelConjuro, component.borrador.nivelLanzador]).toEqual([3, 5]);
    });

    it('un genérico pide su conjuro', () => {
        component.pieza = nuevaPieza(articuloDeObjeto(normalizeObjeto(crearObjetoGenericoApi())));
        component.conjuros = [{ Id: 1, Nombre: 'Curar heridas leves', Escuela: { Id: 1 }, Descriptores: [], Psionico: false, Oficial: true }, { Id: 2, Nombre: 'Curar heridas moderadas', Escuela: { Id: 1 }, Descriptores: [], Psionico: false, Oficial: true }];
        component.disponible = 1000;
        component.ngOnChanges();
        expect(component.motivo).toBe('Elige el conjuro');
        expect(component.conjurosPara('cu').length).toBe(2);
        component.elegirConjuro('Curar heridas leves');
        expect(component.borrador.idConjuro).toBe(1);
        expect(component.motivo).toBeNull();
        const guardar = spyOn(component.guardar, 'emit');
        component.onGuardar();
        expect(guardar).toHaveBeenCalledWith(jasmine.objectContaining({ idConjuro: 1, nombreConjuro: 'Curar heridas leves' }));
        component.escribirConjuro('curar heridas');
        expect(component.borrador.idConjuro).toBeNull();
    });

    it('un objeto con cargas que se gastan se puede comprar gastado: el campo Cargas y el precio en proporción (Guía del DM, pág. 199)', () => {
        const anillo = articuloDeObjeto(normalizeObjeto(crearObjetoApi({ Id: 92985, Nombre: 'Anillo de contraveneno', Precio: 6750, Cargas: 25 })));
        component.pieza = nuevaPieza(anillo);
        component.disponible = 10000;
        component.ngOnChanges();
        fixture.detectChanges();
        const campo = (): HTMLInputElement | null => fixture.nativeElement.querySelector('input[max="25"]');
        expect(campo()?.value).toBe('25');
        expect(component.precio).toBe(6750);
        component.cambiar({ cargasRestantes: component.cargasEscritas('10', 25) });
        expect(component.borrador.cargasRestantes).toBe(10);
        expect(component.precio).toBe(2700);
        expect(component.desglose[0].etiqueta).toBe('Anillo de contraveneno (10 de 25 cargas)');
        // Más de las que tiene: se queda en las suyas, que es comprarlo nuevo.
        expect(component.cargasEscritas('80', 25)).toBeNull();
        expect(component.cargasEscritas('0', 25)).toBe(1);
        // Un objeto sin cargas que se gasten no enseña el campo.
        component.pieza = nuevaPieza(espada);
        component.ngOnChanges();
        fixture.detectChanges();
        expect(campo()).toBeNull();
    });
});
