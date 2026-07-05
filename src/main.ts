// we're forced to do this in a parser an
let parser = new Worker(new URL("parser.ts", import.meta.url), { type: "module" })
document.querySelector('input[type=file]')?.addEventListener('change', (evt) => {
  const files = (evt.target as HTMLInputElement).files;
  if (files.length > 0) {
    parser.postMessage(files.item(0))
  }
})
