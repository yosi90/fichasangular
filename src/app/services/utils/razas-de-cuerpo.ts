import { Personaje } from 'src/app/interfaces/personaje';
import { Raza } from 'src/app/interfaces/raza';
import { esRazaMutada } from './raza-mutacion';
import { categoriasEdadOrdenadas, razaPorEdades } from './razas-por-edades';
import { motivoRazaSoloPnj } from './tipo-personaje';

/** Las razas del catálogo de las que puede ser un cuerpo, por su nombre: ni mutadas ni de las que cambian con la edad. Lo demás lo comprueba la API. */
export function razasDeCuerpo(razas: readonly Raza[], pj: Pick<Personaje, 'tipo'> | null | undefined): Raza[] {
    return razas.filter((raza) => !esRazaMutada(raza) && !razaPorEdades(raza) && categoriasEdadOrdenadas(raza).length < 1
        && motivoRazaSoloPnj(raza, pj?.tipo) === null).sort((a, b) => a.Nombre.localeCompare(b.Nombre, 'es'));
}

/** La lista con una raza que ya viene puesta, aunque no sea de las que se ofrecen. */
export function conLaRaza(razas: Raza[], raza: { id: number; nombre: string; }): Raza[] {
    return razas.some((r) => r.Id === raza.id) ? razas : [{ Id: raza.id, Nombre: raza.nombre } as Raza, ...razas];
}
