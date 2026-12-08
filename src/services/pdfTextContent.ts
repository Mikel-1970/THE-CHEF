import type {PDFPageProxy} from 'pdfjs-dist/legacy/build/pdf.mjs';
/** Safari can expose getReader() without ReadableStream's async iterator.
 * PDF.js getTextContent uses for-await internally, including in the legacy build.
 */
export async function readPdfTextItems(page:Pick<PDFPageProxy,'streamTextContent'>){
 const items:Awaited<ReturnType<PDFPageProxy['getTextContent']>>['items']=[];
 const reader=page.streamTextContent().getReader();
 try{
  while(true){const {done,value}=await reader.read();if(done)break;if(value?.items)items.push(...value.items);}
 }finally{reader.releaseLock();}
 return items;
}
