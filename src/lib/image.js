// Réduit une photo sur l'appareil du joueur avant l'envoi (cible : 150 à 300 Ko, chiffres lisibles).
const TARGET_MAX = 300 * 1024;
function toBlob(canvas, quality) {
    return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Compression impossible'))), 'image/jpeg', quality));
}
export async function loadImage(file) {
    if ('createImageBitmap' in window) {
        try {
            return await createImageBitmap(file, { imageOrientation: 'from-image' });
        }
        catch {
            /* on retente avec <img> */
        }
    }
    const url = URL.createObjectURL(file);
    try {
        const img = new Image();
        img.src = url;
        await img.decode();
        return img;
    }
    finally {
        URL.revokeObjectURL(url);
    }
}
export async function compressImage(file) {
    if (!file.type.startsWith('image/'))
        throw new Error("Ce fichier n'est pas une image.");
    return compressSource(await loadImage(file));
}
/** Même réduction, à partir d'une image déjà chargée ou recadrée. */
export async function compressSource(img) {
    const w0 = img.width;
    const h0 = img.height;
    let maxSide = 1920;
    let quality = 0.85;
    for (let attempt = 0; attempt < 12; attempt++) {
        const scale = Math.min(1, maxSide / Math.max(w0, h0));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(w0 * scale);
        canvas.height = Math.round(h0 * scale);
        const ctx = canvas.getContext('2d');
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const blob = await toBlob(canvas, quality);
        if (blob.size <= TARGET_MAX)
            return blob;
        if (quality > 0.6)
            quality -= 0.08;
        else
            maxSide = Math.round(maxSide * 0.82);
    }
    throw new Error('Photo trop lourde, même après réduction.');
}
