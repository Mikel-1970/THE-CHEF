/** Check painted element bounds, not scrollHeight (which can include trailing margins). */
export function pdfContentFits(container: HTMLElement): boolean {
 const bounds=container.getBoundingClientRect();
 return Array.from(container.querySelectorAll<HTMLElement>('*')).every(element=>{
  const rect=element.getBoundingClientRect();
  if(rect.width===0&&rect.height===0)return true;
  return rect.bottom<=bounds.bottom+1&&rect.top>=bounds.top-1&&rect.right<=bounds.right+1&&rect.left>=bounds.left-1;
 });
}
