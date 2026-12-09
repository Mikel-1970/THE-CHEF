const pendingKey='chef:tip-reviews-outbox:v2';
export function queueTipReview(id:string,state:'keep'|'hide'|'pending'){
 // Reviews belong to the account payload and its revisioned sync, not a dead API.
 const outbox:Record<string,string>=JSON.parse(localStorage.getItem(pendingKey)||'{}');
 outbox[id]=state;localStorage.setItem(pendingKey,JSON.stringify(outbox));
 window.dispatchEvent(new Event('chef:user-data-changed'));
}
export function synchronizeCulinaryCatalog():Promise<void>{return Promise.resolve();}
