import { Caracteristica } from './caracteristica';
import { PersonajeParteDto, PersonajeTotalDto } from './personajes-api';

/** El bonificador inherente de una característica y el objeto que se lo dio (`bonificadoresInherentes`, API 1.94.0). */
export interface BonificadorInherente {
    nombre: string;
    valor: number;
    origen: string;
}

/** Lo que da lo que lleva puesto a lo que la ficha guarda como suyo (`equipoPuesto`, API 1.91.0). */
export interface EquipoPuesto {
    /** Solo las que cambia. */
    caracteristicas: Partial<Record<Caracteristica, { propia: number; total: number; modificador: number; desglose: PersonajeParteDto[]; }>>;
    puntosGolpe: PersonajeTotalDto | null;
    /** Los pies que suma a la velocidad en tierra. */
    velocidad: number;
    ataque: PersonajeParteDto[];
    dano: PersonajeParteDto[];
    /** «3/-». */
    reduccionesDano: { valor: string; origen: string; }[];
}
