/* Browser-only document rendering with a small, dependency-free PDF writer.
 * The PDF contains high-resolution page images, retaining glyphs rendered by
 * the browser. For selectable text, use the separate Print / Save as PDF option.
 */
const PDF_WIDTH = 595.28;
const PDF_HEIGHT = 841.89;

function pdfFromJpegPages(pages) {
    if (!pages.length) throw new Error('No PDF pages');
    const encoder = new TextEncoder();
    const chunks = [];
    const offsets = [0];
    let length = 0;
    function write(data) {
        const bytes = typeof data === 'string' ? encoder.encode(data) : data;
        chunks.push(bytes);
        length += bytes.length;
    }
    function object(id, parts) {
        offsets[id] = length;
        write(`${id} 0 obj\n`);
        for (const part of parts) write(part);
        write('\nendobj\n');
    }
    write('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
    object(1, ['<< /Type /Catalog /Pages 2 0 R >>']);
    object(2, [`<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => `${3 + i * 3} 0 R`).join(' ')}] >>`]);
    pages.forEach(({ jpeg, width, height }, i) => {
        const id = 3 + i * 3;
        const content = encoder.encode(`q\n${PDF_WIDTH} 0 0 ${PDF_HEIGHT} 0 0 cm\n/PageImage Do\nQ\n`);
        object(id, [`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PDF_WIDTH} ${PDF_HEIGHT}] /Resources << /XObject << /PageImage ${id + 1} 0 R >> >> /Contents ${id + 2} 0 R >>`]);
        object(id + 1, [`<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`, jpeg, '\nendstream']);
        object(id + 2, [`<< /Length ${content.length} >>\nstream\n`, content, '\nendstream']);
    });
    const start = length;
    write(`xref\n0 ${offsets.length}\n0000000000 65535 f \n`);
    for (let i = 1; i < offsets.length; i++) write(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
    write(`trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${start}\n%%EOF\n`);
    const result = new Uint8Array(length);
    let pos = 0;
    for (const bytes of chunks) { result.set(bytes, pos); pos += bytes.length; }
    return result;
}

function wrapPdfText(ctx, text, maxWidth) {
    const lines = [];
    // Retain line breaks and split unbroken strings without dropping characters.
    for (const paragraph of text.replace(/\r\n?/g, '\n').split('\n')) {
        let line = '';
        for (const word of paragraph.split(/\s+/).filter(Boolean)) {
            if (ctx.measureText(line ? `${line} ${word}` : word).width <= maxWidth) {
                line += (line ? ' ' : '') + word;
                continue;
            }
            if (line) { lines.push(line); line = ''; }
            if (ctx.measureText(word).width <= maxWidth) { line = word; continue; }
            const graphemes = typeof Intl.Segmenter === 'function'
                ? Array.from(new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(word), x => x.segment)
                : Array.from(word);
            for (const char of graphemes) {
                if (line && ctx.measureText(line + char).width > maxWidth) { lines.push(line); line = ''; }
                line += char;
            }
        }
        lines.push(line);
    }
    return lines;
}

function createPromptPdf(sections, canvasFactory = () => document.createElement('canvas'), date = new Date()) {
    const total = sections.reduce((n, section) => n + section.text.length, 0);
    if (!total) throw new Error('Nothing to export');
    if (total > 100000) throw new Error('PDF is too long. Export TXT or split the batch.');
    const width = 1240, height = 1754, margin = 92, maxWidth = width - margin * 2;
    const pages = [];
    let canvas, ctx, y;
    const bodyFont = '30px system-ui, sans-serif';
    const headingFont = 'bold 36px system-ui, sans-serif';
    function startPage() {
        canvas = canvasFactory(); canvas.width = width; canvas.height = height;
        ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Canvas rendering unavailable');
        ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, width, height);
        ctx.fillStyle = '#5140aa'; ctx.fillRect(margin, margin, 10, 46);
        ctx.textBaseline = 'top'; ctx.font = 'bold 34px system-ui, sans-serif';
        ctx.fillText('ETSY CLIPART PROMPT STUDIO', margin + 28, margin + 4);
        ctx.font = '23px system-ui, sans-serif'; ctx.fillStyle = '#596173';
        ctx.fillText(date.toLocaleDateString(), margin, margin + 66);
        ctx.fillStyle = '#dce0e8'; ctx.fillRect(margin, margin + 112, maxWidth, 2);
        y = margin + 146;
    }
    function finishPage() {
        ctx.fillStyle = '#596173'; ctx.font = '22px system-ui, sans-serif';
        ctx.fillText(`Page ${pages.length + 1}`, margin, height - margin + 12);
        const data = canvas.toDataURL('image/jpeg', 0.93).split(',')[1];
        if (!data) throw new Error('Canvas export unavailable');
        pages.push({ jpeg: Uint8Array.from(atob(data), ch => ch.charCodeAt(0)), width, height });
    }
    function ensureSpace(n) { if (y + n > height - margin - 36) { finishPage(); startPage(); } }
    startPage();
    for (const section of sections) {
        if (!section.text.trim()) continue;
        ensureSpace(105);
        ctx.font = headingFont; ctx.fillStyle = '#25283a';
        for (const line of wrapPdfText(ctx, section.title, maxWidth)) {
            ensureSpace(50); ctx.font = headingFont; ctx.fillStyle = '#25283a';
            ctx.fillText(line, margin, y); y += 48;
        }
        y += 16;
        ctx.font = bodyFont;
        for (const line of wrapPdfText(ctx, section.text, maxWidth)) {
            ensureSpace(44); ctx.font = bodyFont; ctx.fillStyle = '#222638';
            ctx.fillText(line, margin, y); y += 44;
        }
        y += 44;
    }
    finishPage();
    return pdfFromJpegPages(pages);
}
