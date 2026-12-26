/** El nombre de las webs de Yosiftware que dirigen campañas de Rol, por su clave (`enlace.servicio` de la campaña). */
const NOMBRES: Readonly<Record<string, string>> = {
    cronica: 'Crónica',
};

/** Lo que apunta la web que dirige una campaña, con el permiso de su dueño (`aceptaAventura`). */
export const PERMISO_DE_LA_AVENTURA = 'Experiencia, niveles, dinero, objetos, heridas, estados y muerte. Podrás retirarlo.';

export function nombreDeLaWeb(servicio: string | null | undefined): string | null {
    return NOMBRES[`${servicio ?? ''}`.trim().toLowerCase()] ?? null;
}
