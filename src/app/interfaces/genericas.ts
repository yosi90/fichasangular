export interface Clave_valor {
    Clave: number,
    Valor: string
}

export interface Id_nombre {
    Id: number,
    Nombre: string
}

/**
 * Las competencias que da una raza o una aptitud (`Raza.Competencias`, `Especial.Competencias`), con la forma de las de la
 * clase: cada elemento `{ Id, Nombre }`. Se leen con `leerCompetencias`.
 */
export interface Competencias {
    Armas: Id_nombre[];
    Armaduras: Id_nombre[];
    Grupos_arma: Id_nombre[];
    Grupos_armadura: Id_nombre[];
}
