import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NavegacionRolService } from 'src/app/services/navegacion-rol.service';
import { SesionesService } from 'src/app/services/sesiones.service';
import { SubidaNivelPuertaService } from 'src/app/services/subida-nivel-puerta.service';
import { crearGrupo, GrupoDeMentira } from 'src/testing/como-esta';
import { GrupoCampanaComponent } from './grupo-campana.component';

describe('GrupoCampanaComponent', () => {
    let fixture: ComponentFixture<GrupoCampanaComponent>;
    let navegacion: jasmine.SpyObj<NavegacionRolService>;
    const elemento = (): HTMLElement => fixture.nativeElement;
    const limpio = (e: Element | null | undefined): string => (e?.textContent ?? '').replace(/\s+/g, ' ').trim();
    const textos = (selector: string): string[] => Array.from(elemento().querySelectorAll(selector)).map(limpio);
    const asentar = async (): Promise<void> => {
        for (let vuelta = 0; vuelta < 3; vuelta++) {
            await new Promise((r) => setTimeout(r, 5));
            await fixture.whenStable();
            fixture.detectChanges();
        }
    };
    const pulsar = async (nombre: string): Promise<void> => {
        Array.from(document.querySelectorAll<HTMLButtonElement>('button')).filter((b) => (b.getAttribute('aria-label') ?? limpio(b)) === nombre).at(-1)!.click();
        await asentar();
    };
    const escribir = async (valor: string): Promise<void> => {
        const campo = elemento().querySelector<HTMLInputElement>('input[name=cantidad]')!;
        campo.value = valor;
        campo.dispatchEvent(new Event('input'));
        await asentar();
    };
    const crear = async (grupo: GrupoDeMentira, con: Record<string, unknown> = {}): Promise<void> => {
        navegacion = jasmine.createSpyObj('NavegacionRolService', ['abrir']);
        TestBed.configureTestingModule({
            providers: [
                { provide: SesionesService, useValue: grupo }, { provide: NavegacionRolService, useValue: navegacion },
                { provide: SubidaNivelPuertaService, useValue: { subidaHecha: () => undefined } },
            ],
        });
        fixture = TestBed.createComponent(GrupoCampanaComponent);
        fixture.componentRef.setInput('idCampana', 7);
        Object.entries(con).forEach(([clave, valor]) => fixture.componentRef.setInput(clave, valor));
        fixture.detectChanges();
        await asentar();
    };

    it('cada uno con sus clases, lo gastado y, si se desangra, resaltado; los PNJ, aparte', async () => {
        await crear(crearGrupo());
        expect(textos('.grupo__quien')).toEqual([
            'BrannGuerrero 13', 'SiraPícara 13', 'TeoExplorador 13', 'AldricPaladín 13 · Sin sesión abierta', 'KorvekBárbaro 7',
        ]);
        expect(textos('.grupo__gastado')).toEqual(['', '', '3 conjuros', '2 aptitudes', '']);
        expect(textos('.grupo__mal .grupo__quien')).toEqual(['TeoExplorador 13']);
        expect(elemento().querySelectorAll('table').length).toBe(2);
        await pulsar('Brann');
        expect(navegacion.abrir).toHaveBeenCalledOnceWith({ clase: 'personaje', id: 1 });
    });

    it('sin nadie, invita; archivada, se mira y no se toca; con una API anterior, sin daño ni cura', async () => {
        const invitar = jasmine.createSpy();
        await crear(new GrupoDeMentira([]), { alInvitar: invitar });
        await pulsar('Invitar jugadores');
        expect(invitar).toHaveBeenCalled();

        TestBed.resetTestingModule();
        await crear(crearGrupo(), { archivada: true });
        expect(elemento().querySelectorAll('.como-boton').length).toBe(0);

        TestBed.resetTestingModule();
        await crear(new GrupoDeMentira(crearGrupo().personajes.map(({ clases: _, ...p }) => p)));
        expect(textos('.grupo__botones button')).toEqual(['Descansar']);
        expect(elemento().querySelector('[aria-label="Daño a Brann"]')).toBeNull();
    });

    it('el daño de uno, con su cuenta, y se deshace', async () => {
        const grupo = crearGrupo();
        await crear(grupo);
        await pulsar('Daño a Brann');
        await escribir('14');
        expect(textos('.apuntar__queda')[0]).toContain('115 → 101');
        await pulsar('Apuntar');
        expect(elemento().querySelector('app-ventana-apuntar')).toBeNull();
        expect(textos('.como-puntos__cifra')[0]).toContain('101');
        await pulsar('Deshacer');
        expect(textos('.como-puntos__cifra')[0]).toContain('115');
    });

    it('daño a varios: si falla uno, los demás se quedan y se repite solo con él', async () => {
        const grupo = crearGrupo();
        await crear(grupo);
        await pulsar('Apuntar a varios');
        await pulsar('Brann');
        await pulsar('Sira');
        await escribir('14');
        expect(textos('app-apuntar-a-varios .como-linea')).toEqual(['Brann 115 → 101', 'Sira 12 → −2']);
        grupo.de.get(2)!.fallos = [new Error('sin red')];
        await pulsar('Apuntar (2)');
        expect(textos('app-como-ha-quedado [role=alert]')).toEqual(['Falta Sira: no se ha podido guardar.']);
        await pulsar('Reintentar con Sira');
        expect(grupo.de.get(1)!.apuntados.length).toBe(1);
        expect(grupo.de.get(2)!.apuntados.length).toBe(1);
        expect(elemento().querySelector('app-apuntar-a-varios')).toBeNull();
    });

    it('descansa el grupo: quien se desangra, no; los PNJ, si se marcan; a quien no tiene sesión se le abre', async () => {
        const grupo = crearGrupo();
        await crear(grupo);
        await pulsar('Descansar');
        const filas = textos('.descansa');
        expect(filas[2]).toBe('TeoSe desangra: no puede descansar−4');
        expect(filas[3]).toBe('AldricSe abre su sesión 454 → 67');
        await pulsar('Descansar (3)');
        expect([1, 2, 3, 4, 5].map((id) => grupo.de.get(id)!.apuntados.length)).toEqual([1, 1, 0, 1, 0]);
        expect(grupo.de.get(4)!.abierta).toBe(4);
    });
});
