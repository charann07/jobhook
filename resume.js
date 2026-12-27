// Reads the words in a PDF or Word resume, inside the browser. The file is never uploaded.
async function readResume(file) {
  if (/\.docx$/i.test(file.name)) return readDocx(await file.arrayBuffer());
  if (!/\.pdf$/i.test(file.name)) throw new Error("Choose a PDF or .docx file.");
  const pdfjs = await import("./lib/pdf.min.mjs");
  pdfjs.GlobalWorkerOptions.workerSrc = "lib/pdf.worker.min.mjs";
  const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer(), isEvalSupported: false }).promise;
  const pages = [];
  for (let n = 1; n <= pdf.numPages; n++) {
    let text = "", y = null;
    for (const item of (await (await pdf.getPage(n)).getTextContent()).items) {
      if (item.str === undefined) continue;
      if (y !== null && Math.abs(item.transform[5] - y) > 2 && !text.endsWith("\n")) text += "\n"; // moved to a new line
      text += item.str + (item.hasEOL ? "\n" : "");
      if (item.str.trim()) y = item.transform[5];
    }
    pages.push(text);
  }
  return pages.join("\n");
}

// A .docx file is a zip. Find word/document.xml in it and keep the text.
async function readDocx(buffer) {
  const view = new DataView(buffer), decode = b => new TextDecoder().decode(b);
  let end = buffer.byteLength - 22;
  while (end >= 0 && view.getUint32(end, true) !== 0x06054b50) end--;
  if (end < 0) throw new Error("This Word file couldn't be read.");
  let at = view.getUint32(end + 16, true);
  for (let n = view.getUint16(end + 10, true); n > 0; n--) {
    const size = view.getUint32(at + 20, true), nameSize = view.getUint16(at + 28, true), start = view.getUint32(at + 42, true);
    if (decode(new Uint8Array(buffer, at + 46, nameSize)) === "word/document.xml") {
      const from = start + 30 + view.getUint16(start + 26, true) + view.getUint16(start + 28, true);
      const data = new Uint8Array(buffer, from, size);
      const xml = view.getUint16(at + 10, true) === 0 ? decode(data)
        : await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).text();
      const text = xml.replace(/<\/w:p>/g, "\n").replace(/<w:(tab|br)\b[^>]*>/g, " ").replace(/<[^>]+>/g, "");
      return text.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&");
    }
    at += 46 + nameSize + view.getUint16(at + 30, true) + view.getUint16(at + 32, true);
  }
  throw new Error("This Word file couldn't be read.");
}
