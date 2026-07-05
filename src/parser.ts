import { parse } from "txml";

async function parseSave(lines: ReadableStream<string>) {
  const reader = lines.getReader()

  let stack = [];
  while (true) {
    const { done, value } = await reader.read()
    if (done) break;

    if (/<\?.*\?>/.test(value)) {
      continue;
    }

    const openingTag = /<([0-9A-Za-z._]+)\s*([^/]*?)\s*>/;
    const closingTag = /<\/([0-9A-Za-z._]+)>/
    const singleLineTag = /<([0-9A-Za-z._]+)\s*(.*?)\s*\/>/;

    let result: RegExpMatchArray | null;
    if ((result = value.match(openingTag))) {
      stack.push({
        tag: result[1],
        children: [],
        settings: {}
      })
    } else if ((result = value.match(closingTag))) {
      const tag = result[1]
      if (stack.length === 0) {
        throw new Error(`received closing tag for "${tag}" with no opening tag`)
      }

      const lastTag = stack[stack.length - 1].tag
      if (tag !== lastTag) {
        throw new Error(`received closing tag for "${tag}", expected "${lastTag}"`)
      }

      stack.pop()
    } else if ((result = value.match(singleLineTag))) {
    } else {
      throw new Error(`couldn't parse: ${value}`)
    }
  }
}

// --- https://stackoverflow.com/a/78498396 --- ///
function concatArrayBuffers(chunks: Uint8Array[]): Uint8Array {
    const result = new Uint8Array(chunks.reduce((a, c) => a + c.length, 0));
    let offset = 0;
    for (const chunk of chunks) {
        result.set(chunk, offset);
        offset += chunk.length;
    }
    return result;
}

class LineSplitter extends TransformStream<Uint8Array, Uint8Array> {
    protected _buffer: Uint8Array[] = [];

    constructor() {
        super({
            transform: (chunk, controller) => {
                let index: number;
                let rest = chunk;
                while ((index = rest.indexOf(0x0a)) !== -1) {
                    controller.enqueue(concatArrayBuffers([...this._buffer, rest.slice(0, index + 1)]));
                    rest = rest.slice(index + 1);
                    this._buffer = [];
                }

                if (rest.length > 0) {
                    this._buffer.push(rest);
                }
            },
            flush: (controller) => {
                if (this._buffer.length > 0) {
                    controller.enqueue(concatArrayBuffers(this._buffer));
                }
            }
        });
    }
}
/// --- end stackoverflow code --- ///

onmessage = async (evt: MessageEvent<File>) => {
  const file = evt.data;

  // decompress w gzip
  const rawXml = file.stream()
    .pipeThrough(new DecompressionStream("gzip"))
    .pipeThrough(new LineSplitter())
    .pipeThrough(new TextDecoderStream())

  await parseSave(rawXml)
}
