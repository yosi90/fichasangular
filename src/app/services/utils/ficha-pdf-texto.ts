import { PDFDocument, PDFTextField } from 'pdf-lib';

/** Cómo se escribe lo que la fuente de la hoja no tiene y la ficha sí usa. */
const EQUIVALENTES: Record<string, string> = { '−': '-', '→': '->', '≥': '>=', '≤': '<=', '≠': '!=' };
const SALTOS = '\n\r\t';

/** El texto con letras que la fuente tiene: su equivalente, la letra sin la marca que le falta o, si no hay otra, «?». */
export function textoParaLaFuente(texto: string, letras: ReadonlySet<number>): string {
    const puede = (letra: string): boolean => SALTOS.includes(letra) || letras.has(letra.codePointAt(0)!);
    return [...texto.normalize('NFC')].map((letra) => {
        if (puede(letra))
            return letra;
        return EQUIVALENTES[letra] ?? ([...letra.normalize('NFD')].filter(puede).join('') || '?');
    }).join('');
}

/** Deja los textos de la hoja con letras de su fuente: una que no tenga impide guardarla. */
export function dejarTextosParaLaFuente(pdfDoc: PDFDocument): void {
    const form = pdfDoc.getForm();
    const letras = new Set(form.getDefaultFont().getCharacterSet());
    form.getFields().forEach((campo) => {
        if (!(campo instanceof PDFTextField))
            return;
        const texto = campo.getText() ?? '';
        const limpio = textoParaLaFuente(texto, letras);
        if (limpio !== texto)
            campo.setText(limpio);
    });
}
