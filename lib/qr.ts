import QRCode from "qrcode";

/** QR payload is only the family UUID — never personal data. */
export async function generateQrDataUrl(familyId: string): Promise<string> {
  return QRCode.toDataURL(familyId, {
    errorCorrectionLevel: "M",
    margin: 2,
    width: 320,
    color: {
      dark: "#0f172a",
      light: "#ffffff",
    },
  });
}

export function downloadQrDataUrl(dataUrl: string, filename: string) {
  const link = document.createElement("a");
  link.href = dataUrl;
  link.download = filename;
  link.click();
}

export function printQrDataUrl(dataUrl: string, title: string) {
  const win = window.open("", "_blank", "width=400,height=500");
  if (!win) return;
  win.document.write(`<!DOCTYPE html>
<html>
<head><title>${title}</title>
<style>
  body { font-family: system-ui, sans-serif; text-align: center; padding: 24px; }
  img { width: 280px; height: 280px; }
  h1 { font-size: 16px; margin: 16px 0 4px; }
  p { font-size: 13px; color: #555; margin: 0; }
</style>
</head>
<body>
  <img src="${dataUrl}" alt="QR" />
  <h1>${title}</h1>
  <script>window.onload = () => { window.print(); }</script>
</body>
</html>`);
  win.document.close();
}
