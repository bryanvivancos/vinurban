import QRCode from "qrcode";
import { jsPDF } from "jspdf";
import { format } from "date-fns";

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

/** One QR per A4 page, owner name centered below. */
export async function downloadAllQrsPdf(
  families: { qr_code: string; owner_name: string }[]
) {
  if (!families.length) {
    throw new Error("No hay familias para exportar");
  }

  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const qrSize = 80;
  const x = (pageW - qrSize) / 2;
  const y = (pageH - qrSize) / 2 - 10;

  for (let i = 0; i < families.length; i++) {
    if (i > 0) doc.addPage();

    const family = families[i];
    const dataUrl = await generateQrDataUrl(family.qr_code);
    doc.addImage(dataUrl, "PNG", x, y, qrSize, qrSize);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(14);
    doc.setTextColor(15, 23, 42);

    const nameLines = doc.splitTextToSize(family.owner_name, pageW - 40);
    doc.text(nameLines, pageW / 2, y + qrSize + 12, {
      align: "center",
    });
  }

  doc.save(`qrs-familias-${format(new Date(), "yyyy-MM-dd")}.pdf`);
}
