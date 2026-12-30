// A lesson may have nested disclosures. Only disclosures at the same depth
// (with the same nearest ancestor details) are mutually exclusive. Opening
// a nested hint never closes its own lesson. Content remains mounted.
export function lessonGroup(root,details){
 const parent=details.parentElement?.closest('details');
 return parent&&root.contains(parent)?parent:root;
}
function openPeers(root,details){
 const group=lessonGroup(root,details);
 return [...root.querySelectorAll('details[open]')].filter(other=>other!==details&&lessonGroup(root,other)===group);
}
export function openLessonAncestors(root,target){
 if(!root||!target||!root.contains(target))return;
 const path=[];
 let detail=target.matches?.('details')?target:target.closest?.('details');
 // FocusBlock references are on the section, not its details node.
 const own=target.matches?.('[data-focus-id]')?target.querySelector(':scope > details'):null;
 if(own)detail=own;
 while(detail&&root.contains(detail)){path.unshift(detail);detail=detail.parentElement?.closest('details');}
 for(const d of path){for(const peer of openPeers(root,d))peer.open=false;d.open=true;}
}
export function installLessonAccordion(root,onUserClose=()=>{}){
 if(!root)return()=>{};
 const toggle=event=>{
   const detail=event.target;
   if(detail?.tagName!=='DETAILS'||!root.contains(detail)||!detail.open)return;
   for(const peer of openPeers(root,detail))peer.open=false;
 };
 const click=event=>{
   const summary=event.target.closest?.('summary');
   if(!summary||!root.contains(summary))return;
   const detail=summary.parentElement;
   if(detail?.tagName!=='DETAILS'||summary!==detail.querySelector(':scope > summary')||summary.getAttribute('aria-disabled')==='true')return;
   // Stop an audio/record session before a user hides an open section;
   // automatic task completion doesn't interrupt the next task's playback.
   if(detail.open||openPeers(root,detail).length)onUserClose();
 };
 root.addEventListener('toggle',toggle,true);
 root.addEventListener('click',click,true);
 // Multiple initial open flags can exist in legacy lesson content.
 const groups=new Map();
 for(const d of root.querySelectorAll('details[open]')){
   const group=lessonGroup(root,d),list=groups.get(group)||[];
   list.push(d);groups.set(group,list);
 }
 for(const list of groups.values()){
   const keep=list.find(d=>d.classList.contains('lf-open'))||list[0];
   for(const d of list)if(d!==keep)d.open=false;
 }
 return()=>{root.removeEventListener('toggle',toggle,true);root.removeEventListener('click',click,true);};
}
