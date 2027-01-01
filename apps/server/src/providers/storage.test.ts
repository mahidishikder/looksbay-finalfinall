import { describe, expect, it } from "vitest";
import { scanZipBuffer, validateImageMagicBytes } from "./storage.provider.js";

function buildZip(entries: { name: string; data: string }[]): Buffer {
  const localParts: Buffer[] = [];
  const centralParts: Buffer[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBuf = Buffer.from(entry.name, "utf8");
    const dataBuf = Buffer.from(entry.data, "utf8");

    const local = Buffer.alloc(30 + nameBuf.length);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(nameBuf.length, 26);
    nameBuf.copy(local, 30);

    const central = Buffer.alloc(46 + nameBuf.length);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(nameBuf.length, 28);
    central.writeUInt32LE(offset, 42);
    nameBuf.copy(central, 46);

    localParts.push(local, dataBuf);
    centralParts.push(central);
    offset += local.length + dataBuf.length;
  }

  const centralBuf = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralBuf.length, 12);
  eocd.writeUInt32LE(offset, 16);

  return Buffer.concat([...localParts, centralBuf, eocd]);
}

describe("storage security checks", () => {
  it("accepts clean ZIP archives", async () => {
    const zip = buildZip([{ name: "index.html", data: "<h1>Hello</h1>" }]);
    await expect(scanZipBuffer(zip)).resolves.toBeUndefined();
  });

  it("rejects path traversal entries in ZIP", async () => {
    const zip = buildZip([{ name: "../etc/passwd", data: "bad" }]);
    await expect(scanZipBuffer(zip)).rejects.toThrow(/unsafe|invalid relative path/i);
  });

  it("rejects executable payloads in ZIP", async () => {
    const zip = buildZip([{ name: "installer.exe", data: "MZ" }]);
    await expect(scanZipBuffer(zip)).rejects.toThrow(/prohibited executable/i);
  });

  it("validates allowed image signatures and rejects SVG/text", () => {
    const pngHeader = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);
    expect(() => validateImageMagicBytes(pngHeader)).not.toThrow();

    const svgBytes = Buffer.from("<svg xmlns='http://www.w3.org/2000/svg'></svg>");
    expect(() => validateImageMagicBytes(svgBytes)).toThrow();
  });
});
