import {returnSchedule} from './availability-model.js?v=workspace-16';
export const escapeAvailability=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// The panel sits in server cards and table rows that leave it one line: it shows the short schedule.
export function repairPanel(serverID,{compact=false,history=true}={}){
  return `<div class="as-cover${compact?' as-cover-compact':''}"><div class="as-panel"><span class="as-pause" aria-hidden="true">Ⅱ</span><div class="as-copy"><span class="as-eyebrow">장비 수리 · A/S 중</span><strong>사용 일시 중단</strong><small class="as-return">${escapeAvailability(returnSchedule(serverID,{short:true}))} · 기존 기록 유지</small></div>${history?`<button type="button" class="as-history-button" data-as-history="${escapeAvailability(serverID)}">이전 실험 보기</button>`:''}</div></div>`;
}
