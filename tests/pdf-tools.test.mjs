import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {deflateSync} from 'node:zlib';
import {imagePageLayout,mergePdfFiles,imagesToPdf,pdfFilename} from '../src/lib/pdf-tools.mjs';
globalThis.window=globalThis;
createRequire(import.meta.url)('../public/vendor/pdf-lib.js');
const lib=globalThis.PDFLib;
const file=(name,bytes)=>({name,arrayBuffer:async()=>Uint8Array.from(bytes).buffer});
const pdf=async(sizes)=>{const d=await lib.PDFDocument.create();for(const size of sizes){const p=d.addPage(size);p.drawText('Test page',{x:10,y:10,size:10})}return d.save()};
const a=file('a.pdf',await pdf([[200,300],[300,400]])),b=file('b.pdf',await pdf([[500,600]]));
const merged=await lib.PDFDocument.load(await mergePdfFiles(lib,[a,b]));
assert.equal(merged.getPageCount(),3);
assert.deepEqual(merged.getPages().map(p=>[p.getWidth(),p.getHeight()]),[[200,300],[300,400],[500,600]]);
await assert.rejects(()=>mergePdfFiles(lib,[a]),/at least two/);
await assert.rejects(()=>mergePdfFiles(lib,[a,file('bad.pdf',new Uint8Array([1,2]))]),/bad.pdf/);
// Known valid PNG (1 x 1) — verifies the actual bundled PDF library's PNG embedding.
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLbtAAAAABJRU5ErkJggg==','base64');
const imgFiles=[file('red.png',png),file('second.png',png)];
const converted=await lib.PDFDocument.load(await imagesToPdf(lib,imgFiles,{pageSize:'a4',margin:18},async f=>({bytes:new Uint8Array(await f.arrayBuffer())})));
assert.equal(converted.getPageCount(),2);
for(const p of converted.getPages()){assert.ok(Math.abs(p.getWidth()-595.28)<.001);assert.ok(Math.abs(p.getHeight()-841.89)<.001)}
const l=imagePageLayout(1600,800,'auto',0);assert.deepEqual(l.page,[1200,600]);assert.deepEqual(l.image,{x:0,y:0,width:1200,height:600});
const m=imagePageLayout(800,1600,'landscape',18);assert.equal(m.image.width*2,m.image.height);assert.ok(m.image.x>=18&&m.image.y>=18-.001);
assert.equal(pdfFilename('test.pdf','default'),'test.pdf');assert.equal(pdfFilename('','out'),'out.pdf');
console.log('PASS: merged PDF page count, source order, dimensions, invalid file handling; multi-image PDF and page dimensions; aspect ratio and filename.');
