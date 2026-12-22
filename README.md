# gif-to-pdf-audit

Zero-dependency Node.js CLI to audit GIF87a/GIF89a files before PDF conversion: counts animation frames, dimensions, NETSCAPE2.0 loops, delays, and hidden comment extensions.

Companion zero-upload web utility: [https://www.pdffields.com/gif-to-pdf](https://www.pdffields.com/gif-to-pdf)

## Requirements

- Node.js `>=18` (zero runtime dependencies)

## Usage

```bash
git clone https://github.com/pdffields/gif-to-pdf-audit.git
node gif-to-pdf-audit/cli.mjs <input-file>
```

## Run Tests

```bash
node --test gif-to-pdf-audit/test.mjs
```

## License

MIT License (c) 2026 PDFFields. Support: ezra@pdffields.com
