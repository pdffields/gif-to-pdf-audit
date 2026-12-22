#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

export function inspectGifBuffer(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 14) {
    throw new Error("Input too short to be a valid GIF.");
  }
  const version = buf.subarray(0, 6).toString("ascii");
  if (version !== "GIF87a" && version !== "GIF89a") {
    throw new Error(`Invalid GIF header "${version}".`);
  }
  const width = buf.readUInt16LE(6);
  const height = buf.readUInt16LE(8);
  const packed = buf[10];
  const hasGct = (packed & 0x80) !== 0;
  const gctColors = hasGct ? 1 << ((packed & 0x07) + 1) : 0;

  let pos = 13 + (hasGct ? gctColors * 3 : 0);
  let frameCount = 0;
  let totalDelayCs = 0;
  let hasNetscapeLoop = false;
  let commentCount = 0;
  let hasTrailer = false;

  const skipSubBlocks = () => {
    while (pos < buf.length) {
      const sz = buf[pos++];
      if (sz === 0) break;
      pos += sz;
    }
  };

  let guard = 0;
  while (pos < buf.length && guard++ < 50_000) {
    const b = buf[pos++];
    if (b === 0x3b) {
      hasTrailer = true;
      break;
    } else if (b === 0x2c) {
      if (pos + 9 > buf.length) break;
      const lpacked = buf[pos + 8];
      pos += 9;
      if ((lpacked & 0x80) !== 0) {
        const lctColors = 1 << ((lpacked & 0x07) + 1);
        pos += lctColors * 3;
      }
      if (pos < buf.length) pos++;
      skipSubBlocks();
      frameCount++;
    } else if (b === 0x21) {
      if (pos >= buf.length) break;
      const label = buf[pos++];
      if (label === 0xf9 && pos + 6 <= buf.length && buf[pos] === 4) {
        totalDelayCs += buf.readUInt16LE(pos + 2);
        pos += 6;
      } else if (label === 0xff && pos + 12 <= buf.length && buf[pos] === 11) {
        const appId = buf.subarray(pos + 1, pos + 12).toString("ascii");
        if (appId === "NETSCAPE2.0") hasNetscapeLoop = true;
        pos += 12;
        skipSubBlocks();
      } else if (label === 0xfe) {
        commentCount++;
        skipSubBlocks();
      } else {
        skipSubBlocks();
      }
    } else {
      break;
    }
  }

  return {
    version,
    width,
    height,
    gctColors,
    frameCount,
    animated: frameCount > 1,
    totalDurationSeconds: Number((totalDelayCs / 100).toFixed(2)),
    hasNetscapeLoop,
    commentCount,
    hasTrailer,
    bytes: buf.length
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const file = process.argv[2];
  if (!file) {
    console.error("Usage: node cli.mjs <file.gif>");
    process.exit(1);
  }
  console.log(JSON.stringify(inspectGifBuffer(fs.readFileSync(path.resolve(file))), null, 2));
}
