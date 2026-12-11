export const studentDocumentMimeTypes = [
    'image/png',
    'image/jpeg',
    'image/gif',
    'image/webp',
];
export function studentDocumentUploadError(file: {
    mimeType?: string | null;
    size?: number;
}) {
    if (!file.mimeType || !studentDocumentMimeTypes.includes(file.mimeType))
        return 'Choose a PNG, JPEG, GIF or WebP image. PDF is not supported for personal documents.';
    if (!file.size || !Number.isFinite(file.size) || file.size < 0)
        return 'Could not verify the file size. Please choose the image again.';
    if (file.size > 5 * 1024 * 1024)
        return 'Document images must be 5 MB or smaller.';
    return null;
}
