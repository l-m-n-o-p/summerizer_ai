export const maxDocumentBytes = 3 * 1024 * 1024;

export function validateDocument(file) {
    if (!file || !/\.(pdf|doc|docx)$/i.test(file.name)) return 'Choose a PDF, DOC, or DOCX file.';
    if (!file.size) return 'This file is empty.';
    if (file.size > maxDocumentBytes) return 'Choose a file up to 3 MB.';
    return '';
}

export async function documentPayload(file) {
    const bytes = new Uint8Array(await file.arrayBuffer());
    const chunks = [];
    for (let index = 0; index < bytes.length; index += 0x8000) {
        chunks.push(String.fromCharCode(...bytes.subarray(index, index + 0x8000)));
    }
    return { name: file.name, content: btoa(chunks.join('')) };
}
