import { Clase } from 'src/app/interfaces/clase';
import { DominioDetalle } from 'src/app/interfaces/dominio';
import { Raza } from 'src/app/interfaces/raza';
import { TipoCriatura } from 'src/app/interfaces/tipo_criatura';
import { normalizeClase } from '../clase.service';
import { NuevoPersonajeService } from '../nuevo-personaje.service';
import { normalizeRazaApi } from './raza-mapper';

// Tanda 8q de las reglas épicas (revisión del máster de la 8p, E4; contrato: `EPICOS_FRONT.md`, «Tanda 8q»).

describe('Tanda 8q: otra clase con dominios no elige los de su raza (E4)', () => {
    const TIPO = {
        Id: 1, Nombre: 'Bestia mágica', Id_tipo_dado: 1, Tipo_dado: 10, Rasgos: [], Oficial: true, Limite_inteligencia: 0,
        Come: true, Respira: true, Duerme: true,
    } as unknown as TipoCriatura;
    const CLERIGO_REF = { Id: 4, Nombre: 'Clérigo', Con_dominios: true };
    /** El lamasu (MM, pág. 169): clérigo de 7.º, dos de Bien, Curación, Ley y Saber. */
    const LAMASU: Raza = {
        ...normalizeRazaApi({
            Id: 50, Nombre: 'Lamasu',
            Lanzamiento: {
                Clase: CLERIGO_REF, Nivel: 7, Listas: [],
                Listas_a_elegir: {
                    Cantidad: 2, De_la_deidad: false,
                    Listas: [[1, 'Bien'], [2, 'Curación'], [3, 'Ley'], [4, 'Saber']].map(([Id, Nombre]) => ({ Tipo: 'dominio', Id, Nombre })),
                },
            },
        }),
        Tipo_criatura: TIPO, Raciales: [], Subtipos: [], Sortilegas: [], DotesContextuales: [], Habilidades: { Base: [], Custom: [] },
        Modificadores: { Fuerza: 0, Destreza: 0, Constitucion: 0, Inteligencia: 0, Sabiduria: 0, Carisma: 0 },
        Tamano: { Id: 1, Nombre: 'Grande', Modificador: -1, Modificador_presa: 4 },
    } as unknown as Raza;
    const dominio = (Id: number, Nombre: string): DominioDetalle =>
        ({ Id, Nombre, Oficial: true, Alineamientos: [], Dotes: [], Habilidades_claseas: [], Especiales: [] });
    const CATALOGO_DOMINIOS = [dominio(1, 'Bien'), dominio(2, 'Curación'), dominio(3, 'Ley'), dominio(4, 'Saber'), dominio(5, 'Sol')];
    const clase = (Id: number, Nombre: string): Clase => normalizeClase({
        Id, Nombre, Nivel_max_claseo: 2, Tipo_dado: { Id: 1, Nombre: 'd8' }, Puntos_habilidad: { Id: 1, Valor: 2 },
        Habilidades: { Base: [], Custom: [] }, Conjuros: { Dominio: true, Dominio_cantidad: 2 },
        Desglose_niveles: [1, 2].map((Nivel) => ({
            Nivel, Ataque_base: '+0', Salvaciones: { Fortaleza: '+2', Reflejos: '+0', Voluntad: '+2' }, Especiales: [], Dotes: [],
        })),
    });
    const CLERIGO = clase(4, 'Clérigo');
    const ESPIRITISTA = clase(18, 'Espiritista');

    function crear(): NuevoPersonajeService {
        const svc = new NuevoPersonajeService();
        svc.setCatalogoTiposCriatura([TIPO]);
        svc.setCatalogoHabilidades([]);
        svc.setCatalogoClases([CLERIGO, ESPIRITISTA]);
        svc.setCatalogoDotes([]);
        svc.setCatalogoConjuros([]);
        svc.setCatalogoDominios(CATALOGO_DOMINIOS);
        svc.setCatalogoDeidades([]);
        svc.PersonajeCreacion.Alineamiento = 'Legal bueno';
        svc.seleccionarRaza(LAMASU, null, null, [1, 4]);
        svc.aplicarCaracteristicasGeneradas({ Fuerza: 10, Destreza: 10, Constitucion: 12, Inteligencia: 10, Sabiduria: 16, Carisma: 10 });
        return svc;
    }

    const nombres = (svc: NuevoPersonajeService) => svc.dominiosQuePuedeElegir(ESPIRITISTA).map((d) => d.nombre);

    it('sin niveles de clérigo, el espiritista puede elegir los de su raza', () => {
        expect(nombres(crear())).toEqual(['Bien', 'Curación', 'Ley', 'Saber', 'Sol']);
    });

    it('con un nivel de clérigo, los de su raza ya son sus dominios de clase y no se le ofrecen', () => {
        const svc = crear();
        const r = svc.aplicarSiguienteNivelClase(CLERIGO, null, null, false, null, null);
        expect(r.aplicado).withContext(`${r.razon}`).toBeTrue();
        expect(nombres(svc)).toEqual(['Curación', 'Ley', 'Sol']);
    });
});
