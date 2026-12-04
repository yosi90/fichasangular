export interface ConjuroCatalogItem {
    Id: number;
    Nombre: string;
    /** Solo los descriptores (`GET /descriptores`, caché `descriptores_conjuros`): las dotes sin las que no se usa un
     * conjuro con él ([Incarnum] pide Moldear conjuros de incarnum). */
    Dotes_requeridas?: { Id: number; Nombre: string; }[];
    /** Solo los descriptores (caché `descriptores_conjuros` 3): el componente de alineamiento de un descriptor de
     * alineamiento (Bueno, Maligno, Legal, Caótico); `null` en los demás. */
    Actitud?: { Id: number; Nombre: string; } | null;
}

export interface SubdisciplinaCatalogItem extends ConjuroCatalogItem {
    id_disciplina: number;
}
