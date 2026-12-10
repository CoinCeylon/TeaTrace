import QRCode from "qrcode";
import { appUrl } from "./url";

export function verifyUrl(code: string) {
  return appUrl(`/verify/${code}`);
}

export async function qrSvg(code: string, opts: { margin?: number; dark?: string } = {}): Promise<string> {
  return QRCode.toString(verifyUrl(code), {
    type: "svg",
    errorCorrectionLevel: "M",
    margin: opts.margin ?? 1,
    color: { dark: opts.dark ?? "#0a1f17", light: "#ffffff00" },
  });
}

export async function qrPng(code: string, width = 1024): Promise<Buffer> {
  return QRCode.toBuffer(verifyUrl(code), { errorCorrectionLevel: "M", margin: 2, width, color: { dark: "#0a1f17", light: "#ffffff" } });
}
