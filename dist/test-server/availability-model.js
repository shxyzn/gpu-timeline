import {currentView} from './current-model.js?v=workspace-16';

// Manual availability, kept by hand. Clear the entry when Kimi is back in use;
// receiving telemetry does not make a server available for new experiments.
// Kimi's return (told 2026-12-30): in Korea on 2027-01-08, usable from about 2027-01-18. The second
// date is a rough guess, so nothing here switches by date: the texts say so and the entry stays
// until it is removed by hand. returnText is the full schedule (the capacity note under the
// summary); returnShort is the one-line form for the repair panels and the home summary.
export const REPAIR_SERVERS=Object.freeze({
  'server-a':Object.freeze({label:'A/S 중',title:'사용 일시 중단',returnText:'1월 8일 국내 도착 예정 · 1월 18일경 사용 재개 예상',returnShort:'1월 18일경 복귀 예상',gpuCount:1})
});
export const NO_RETURN_SCHEDULE='복귀 일정 미정';
export const repairState=(id,states=REPAIR_SERVERS)=>Object.hasOwn(states,id)?states[id]:null;
// The return schedule to show for a server under repair: the short form where space is tight.
export const returnSchedule=(id,{short=false}={},states=REPAIR_SERVERS)=>{
  const repair=repairState(id,states);
  return (short&&repair?.returnShort)||repair?.returnText||NO_RETURN_SCHEDULE;
};
export const isUnavailable=(id,states=REPAIR_SERVERS)=>!!repairState(id,states);

export function availableCurrentView(servers,telemetryServers,now=Date.now(),stale=1200,states=REPAIR_SERVERS){
  const all=currentView(servers,telemetryServers,now,stale);
  const available=currentView(servers.filter(s=>!isUnavailable(s.server_id,states)),telemetryServers,now,stale);
  const gpuRows=[];
  for(const server of servers){
    const repair=repairState(server.server_id,states),rows=all.gpuRows.filter(r=>r.server.server_id===server.server_id);
    if(!repair){gpuRows.push(...rows);continue;}
    const preserved=rows.length?rows:[{server,gpu:{index:0,uuid:'repair-placeholder',name:'GPU 정보 보관 중'},jobs:[],next:null}];
    gpuRows.push(...preserved.map(row=>({...row,state:'maintenance',healthy:false,next:null,repair})));
  }
  const excluded=servers.filter(s=>isUnavailable(s.server_id,states)).map(server=>({server,gpuCount:server.gpus.length||repairState(server.server_id,states).gpuCount}));
  return {...available,gpuRows,apiRows:all.apiRows.map(row=>isUnavailable(row.server.server_id,states)?{...row,healthy:false,repair:repairState(row.server.server_id,states),eta:{at:null}}:row),apiTotal:available.apiRows.length,excluded};
}
