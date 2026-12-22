import test from "node:test";
import assert from "node:assert/strict";
import { inspectGifBuffer } from "./cli.mjs";

function makeGif(frames = 2, withComment = true) {
  const parts = [
    Buffer.from("GIF89a", "ascii"),
    Buffer.from([0x10, 0x00, 0x10, 0x00, 0x80, 0x00, 0x00]),
    Buffer.from([0xff, 0xff, 0xff, 0x00, 0x00, 0x00]),
    Buffer.from([0x21, 0xff, 0x0b]),
    Buffer.from("NETSCAPE2.0", "ascii"),
    Buffer.from([0x03, 0x01, 0x00, 0x00, 0x00])
  ];
  if (withComment) {
    parts.push(Buffer.from([0x21, 0xfe, 0x04]), Buffer.from("test", "ascii"), Buffer.from([0x00]));
  }
  for (let i = 0; i < frames; i++) {
    parts.push(Buffer.from([0x21, 0xf9, 0x04, 0x00, 0x14, 0x00, 0x00, 0x00]));
    parts.push(Buffer.from([0x2c, 0, 0, 0, 0, 1, 0, 1, 0, 0, 2, 2, 0x44, 0x01, 0x00]));
  }
  parts.push(Buffer.from([0x3b]));
  return Buffer.concat(parts);
}

test("1. parses animated GIF89a with NETSCAPE2.0 and comments", () => {
  const r = inspectGifBuffer(makeGif(3, true));
  assert.equal(r.version, "GIF89a");
  assert.equal(r.frameCount, 3);
  assert.equal(r.animated, true);
  assert.equal(r.hasNetscapeLoop, true);
  assert.equal(r.commentCount, 1);
  assert.equal(r.hasTrailer, true);
});

test("2. classifies single-frame GIF as static", () => {
  const r = inspectGifBuffer(makeGif(1, false));
  assert.equal(r.frameCount, 1);
  assert.equal(r.animated, false);
  assert.equal(r.commentCount, 0);
});

test("3. rejects non-GIF buffers", () => {
  assert.throws(() => inspectGifBuffer(Buffer.from("PNG_NOT_A_GIF_BUFFER_12345")), /Invalid GIF/);
});
