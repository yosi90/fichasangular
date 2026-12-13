import { of } from 'rxjs';
import { EspecialClaseMutationRequest } from '../interfaces/especial';
import { EspecialService, normalizeEspecial } from './especial.service';
import { simularTokenApi } from 'src/testing/simular-token-api';

describe('EspecialService', () => {
    beforeEach(() => simularTokenApi('token-123'));

    const payload: EspecialClaseMutationRequest = {
        especial: {
            nombre: 'Aura de mando',
            descripcion: 'Otorga bonificadores.',
            extra: false,
            repetible: false,
            rep_mismo_extra: false,
            rep_comb: false,
            act_extra: false,
            caracteristica: 0,
            id_caracteristica_ca: 0,
            bonificadores: {
                fuerza: 0,
                destreza: 0,
                constitucion: 0,
                inteligencia: 0,
                sabiduria: 0,
                carisma: 2,
                ca: 0,
                arm_nat: 0,
            },
            flags_extra: {
                no_aplica: true,
                da_ca: false,
                da_armadura_natural: false,
                da_rd: false,
                da_velocidad: false,
            },
            id_subtipo: 0,
            oficial: true,
            otorga_dote: false,
            otorga_familiar: true,
            otorga_companero: false,
            otorga_montura: false,
            otorga_enemigo_predilecto: false,
        },
        extras: [{ id_extra: 4, orden: 1 }],
        habilidades: [{ id_habilidad: 8, id_extra: -1, rangos: 2 }],
    };

    function createService() {
        const auth = {
            currentUser: {
                getIdToken: jasmine.createSpy('getIdToken').and.resolveTo('token-123'),
            },
        };
        const http = jasmine.createSpyObj('HttpClient', ['post', 'put']);
        const context = {
            run: jasmine.createSpy('run').and.returnValue(Promise.resolve()),
        };
        const service = new EspecialService(auth as any, {} as any, http as any, context as any);
        return { service, http, context };
    }

    it('crea especial con Bearer, sin uid en body y sin escribir la caché de la RTDB (la renueva la API)', async () => {
        const { service, http, context } = createService();
        http.post.and.returnValue(of({
            message: 'Creado',
            idEspecial: 77,
            especial: {
                Id: 77,
                Nombre: 'Aura de mando',
                Descripcion: 'Otorga bonificadores.',
                Oficial: true,
                Extra: false,
                Repetible: false,
                Repite_mismo_extra: false,
                Repite_combinacion: false,
                Activa_extra: false,
                Caracteristica: { Id: 0, Nombre: '' },
                Bonificadores: { Fuerza: 0, Destreza: 0, Constitucion: 0, Inteligencia: 0, Sabiduria: 0, Carisma: 2, CA: 0, Armadura_natural: 0 },
                Flags_extra: { No_aplica: true, Da_CA: false, Da_armadura_natural: false, Da_RD: false, Da_velocidad: false },
                Subtipo: { Id: 0, Nombre: '' },
                Extras: [],
                Habilidades: [],
            },
        }));

        const response = await service.crearEspecial(payload);

        expect(http.post).toHaveBeenCalledWith(
            jasmine.stringMatching(/clases\/habilidades\/add$/),
            payload,
            { headers: { Authorization: 'Bearer token-123' } },
        );
        expect(JSON.stringify(http.post.calls.mostRecent().args[1])).not.toContain('uid');
        expect(context.run).not.toHaveBeenCalled();
        expect(response.idEspecial).toBe(77);
        expect(response.especial.Nombre).toBe('Aura de mando');
    });

    it('actualiza especial con PUT y normaliza id_especial legacy de respuesta', async () => {
        const { service, http } = createService();
        http.put.and.returnValue(of({
            message: 'Actualizado',
            id_especial: 77,
            especial: {
                Id: 77,
                Nombre: 'Aura de mando superior',
                Descripcion: '',
                Oficial: false,
                Extra: false,
                Repetible: false,
                Repite_mismo_extra: false,
                Repite_combinacion: false,
                Activa_extra: false,
                Caracteristica: { Id: 0, Nombre: '' },
                Bonificadores: {},
                Flags_extra: {},
                Subtipo: {},
                Extras: [],
                Habilidades: [],
            },
        }));

        const response = await service.actualizarEspecial(77, payload);

        expect(http.put).toHaveBeenCalledWith(
            jasmine.stringMatching(/clases\/habilidades\/77$/),
            payload,
            { headers: { Authorization: 'Bearer token-123' } },
        );
        expect(response.idEspecial).toBe(77);
        expect(response.especial.Oficial).toBeFalse();
    });

    it('lee lo que otorga el especial en la creación (Otorga_dote, Otorga_familiar, Otorga_companero, Otorga_enemigo_predilecto)', () => {
        expect(normalizeEspecial({ Id: 5, Otorga_dote: true, Otorga_familiar: false, Otorga_companero: 1, Otorga_enemigo_predilecto: true })).toEqual(jasmine.objectContaining({
            Otorga_dote: true,
            Otorga_familiar: false,
            Otorga_companero: true,
            Otorga_enemigo_predilecto: true,
        }));
        expect(normalizeEspecial({ Id: 5 })).toEqual(jasmine.objectContaining({
            Otorga_dote: false,
            Otorga_familiar: false,
            Otorga_companero: false,
            Otorga_enemigo_predilecto: false,
        }));
    });

    it('lee si da PG, cómo se suma su grado y si su RD se apila (tanda 8a); sin dato, nada', () => {
        expect(normalizeEspecial({ Id: 5, Flags_extra: { Da_PG: true }, Grado: { Sumable: true, Id_especial: null }, Rd_se_apila: true }))
            .toEqual(jasmine.objectContaining({
                Flags_extra: jasmine.objectContaining({ Da_PG: true }),
                Grado: { Sumable: true, Id_especial: null, Adicional: 0 },
                Rd_se_apila: true,
            }));
        expect(normalizeEspecial({ Id: 6, Grado: { Sumable: false, Id_especial: 5 } }).Grado).toEqual({ Sumable: false, Id_especial: 5, Adicional: 0 });
        // Los grados de más sobre las filas que sustituye (la Forma salvaje menguada; caché `especiales` 15, tanda 8d).
        expect(normalizeEspecial({ Id: 8, Grado: { Sumable: false, Id_especial: 5, Adicional: 1 } }).Grado).toEqual({ Sumable: false, Id_especial: 5, Adicional: 1 });
        expect(normalizeEspecial({ Id: 7 })).toEqual(jasmine.objectContaining({
            Flags_extra: jasmine.objectContaining({ Da_PG: false }),
            Grado: { Sumable: false, Id_especial: null, Adicional: 0 },
            Rd_se_apila: false,
        }));
    });

    it('lee el manual en el que viene el especial, con la página que puede faltar (tanda 8l); sin dato, ninguno', () => {
        expect(normalizeEspecial({ Id: 5, Manual: { Id: 1, Nombre: 'Manual del jugador 1', Pagina: 55 } }).Manual)
            .toEqual({ Id: 1, Nombre: 'Manual del jugador 1', Pagina: 55 });
        expect(normalizeEspecial({ Id: 5, Manual: { Id: 1, Nombre: 'Manual del jugador 1', Pagina: null } }).Manual?.Pagina).toBeNull();
        expect(normalizeEspecial({ Id: 5, Manual: null }).Manual).toBeNull();
        expect(normalizeEspecial({ Id: 5 }).Manual).toBeNull();
    });

    it('sin especial en la respuesta, lo que otorga sale del cuerpo enviado', async () => {
        const { service, http } = createService();
        http.post.and.returnValue(of({ message: 'Creado', idEspecial: 78 }));

        const response = await service.crearEspecial(payload);

        expect(response.especial).toEqual(jasmine.objectContaining({ Otorga_dote: false, Otorga_familiar: true, Otorga_companero: false }));
    });
});

