// Classic ZIP, stored entries. The PNGs already contain compressed data.
(() => {
  const encoder = new TextEncoder();
  const table = Uint32Array.from({length: 256}, (_, n) => {
    for (let i = 0; i < 8; i++) n = (n >>> 1) ^ ((n & 1) ? 0xedb88320 : 0);
    return n;
  });

  window.StickerZip = class StickerZip {
    constructor() {
      this.files = [];
      this.directory = [];
      this.offset = 0;
      this.directorySize = 0;
    }

    async add(filename, blob) {
      const name = encoder.encode(filename);
      const bytes = new Uint8Array(await blob.arrayBuffer());
      const next = this.offset + 30 + name.length + bytes.length;
      const dirSize = this.directorySize + 46 + name.length;
      if (name.length > 65535 || this.directory.length >= 65534 ||
          next + dirSize + 22 >= 0xffffffff) throw new RangeError('超出 ZIP 格式限制');

      let crc = 0xffffffff;
      for (const byte of bytes) crc = (crc >>> 8) ^ table[(crc ^ byte) & 255];

      const now = new Date();
      const local = new DataView(new ArrayBuffer(30 + name.length));
      local.setUint32(0, 0x04034b50, true);
      local.setUint16(4, 20, true);
      local.setUint16(6, 0x0800, true); // UTF-8 names
      local.setUint16(10, now.getHours() << 11 | now.getMinutes() << 5 | now.getSeconds() >> 1, true);
      local.setUint16(12, (now.getFullYear() - 1980) << 9 | (now.getMonth() + 1) << 5 | now.getDate(), true);
      local.setUint32(14, ~crc, true);
      local.setUint32(18, bytes.length, true);
      local.setUint32(22, bytes.length, true);
      local.setUint16(26, name.length, true);
      new Uint8Array(local.buffer).set(name, 30);

      const central = new DataView(new ArrayBuffer(46 + name.length));
      central.setUint32(0, 0x02014b50, true);
      central.setUint16(4, 20, true);
      new Uint8Array(central.buffer).set(new Uint8Array(local.buffer, 4, 26), 6);
      central.setUint32(42, this.offset, true);
      new Uint8Array(central.buffer).set(name, 46);

      this.files.push(local, blob);
      this.directory.push(central);
      this.offset = next;
      this.directorySize = dirSize;
    }

    finish() {
      const end = new DataView(new ArrayBuffer(22));
      end.setUint32(0, 0x06054b50, true);
      end.setUint16(8, this.directory.length, true);
      end.setUint16(10, this.directory.length, true);
      end.setUint32(12, this.directorySize, true);
      end.setUint32(16, this.offset, true);
      return new Blob([...this.files, ...this.directory, end], {type: 'application/zip'});
    }
  };
})();
