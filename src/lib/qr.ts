import QRCode from "qrcode";

/** QR code as an inline SVG string (ink on transparent), sized by its container. */
export async function qrSvg(text: string): Promise<string> {
  return QRCode.toString(text, {
    type: "svg",
    margin: 1,
    errorCorrectionLevel: "M",
    color: { dark: "#1c1410", light: "#0000" },
  });
}
