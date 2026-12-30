// Keep PDF.js and its worker/font resources together in the public directory.
// No third-party CDN or document upload is required at runtime.
export const vendorURL =
  typeof document !== "undefined"
    ? new URL("vendor/", new URL(import.meta.env.BASE_URL, location.origin))
        .href
    : new URL("../../public/vendor/", import.meta.url).href;
export const pdfjs = await import(/* @vite-ignore */ vendorURL + "pdf.min.mjs");
pdfjs.GlobalWorkerOptions.workerSrc = vendorURL + "pdf.worker.min.mjs";
