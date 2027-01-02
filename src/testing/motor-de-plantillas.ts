import { Personaje } from 'src/app/interfaces/personaje';
import { PersonajeCreateRequestDto } from 'src/app/interfaces/personajes-api';
import { Plantilla } from 'src/app/interfaces/plantilla';
import { MotorDesdeFichaService } from 'src/app/services/motor-desde-ficha.service';
import { NuevoPersonajeService } from 'src/app/services/nuevo-personaje.service';
import { PersonajeService } from 'src/app/services/personaje.service';

const RAZA = { Id: 10, Nombre: 'Humano', Tipo_criatura: { Id: 1, Nombre: 'Humanoide' } };

/**
 * Un personaje guardado, sin niveles, con una plantilla, y lo que hace falta para cargarlo en el motor de la creación
 * sin sus catálogos: para las pruebas de los componentes que calculan su ficha.
 */
export function crearMotorDePlantillas(plantilla: Plantilla) {
    const personajes = new PersonajeService({ currentUser: null } as any, {} as any);
    const cuerpoDelMotor = (svc: NuevoPersonajeService, entrada: PersonajeCreateRequestDto): PersonajeCreateRequestDto =>
        MotorDesdeFichaService.prototype.cuerpoDelMotor.call({ personajeSvc: personajes } as any, svc, entrada);
    const creacion = new NuevoPersonajeService();
    creacion.agregarPlantillaSeleccion(plantilla);
    const personaje = { ...creacion.PersonajeCreacion, Nombre: 'Tordek', Campana: 'Sin campaña', Raza: RAZA, Tipo_criatura: RAZA.Tipo_criatura, Identidad_propia: undefined } as unknown as Personaje;
    const entrada = personajes.construirPayloadCreacionDesdePersonaje(personaje, { idAlineamiento: 1, idGenero: 1, idDeidad: 0 } as any);
    entrada.colecciones = { ...entrada.colecciones, plantillas: [{ idPlantilla: plantilla.Id }] };
    return {
        guardado: { personaje, entrada }, cuerpoDelMotor,
        hidratar: (svc: NuevoPersonajeService): void => svc.iniciarSubidaDesdeFicha({ personaje: JSON.parse(JSON.stringify(personaje)), entrada, raza: RAZA, plantillas: [plantilla] } as any),
    };
}
