"use client";
import {useEffect,useMemo,useState} from "react";
import {addDays,nowInMichigan} from "@/lib/open-hours.mjs";
import venues from "@/data/venues.json";
import {choosePetoskeyDay,CLUSTERS} from "@/lib/petoskey-day-choice.mjs";

const toMapsUrl=route=>{
  const points=route.map(v=>v.lat+","+v.lng);
  let url="https://www.google.com/maps/dir/?api=1&origin="+encodeURIComponent(points[0])+"&destination="+encodeURIComponent(points[points.length-1])+"&travelmode=driving";
  if(points.length>2)url+="&waypoints="+encodeURIComponent(points.slice(1,-1).join("|"));
  return url;
};
export default function PetoskeyDayLens({initialCluster="petoskey"}){
  const [cluster,setCluster]=useState(CLUSTERS[initialCluster]?initialCluster:"petoskey");
  const [date,setDate]=useState("");
  const [firstArrival,setFirstArrival]=useState("11:00");
  // The static export may be weeks old when a guest opens it. Start with
  // identical markup and pick a Michigan day only once the browser is ready.
  useEffect(()=>{
    const {iso,minutes}=nowInMichigan();
    const next=minutes>=14*60;
    setDate(next?addDays(iso,1):iso);
    setFirstArrival((next?11:Math.max(11,Math.ceil(minutes/60)))+":00");
  },[]);
  const [hoursAvailable,setHoursAvailable]=useState(4);
  const [stopCount,setStopCount]=useState(2);
  const [priority,setPriority]=useState("wine");
  const result=useMemo(()=>date?choosePetoskeyDay({venues,date,cluster,priority,firstArrival,hoursAvailable,stopCount}):null,[date,cluster,priority,firstArrival,hoursAvailable,stopCount]);
  const day=result?.choice;
  return <section className="wine-v5 petoskey-day-lens" aria-labelledby="petoskey-day-lens-title">
    <p className="wine-v5-kicker">Two or three stops</p>
    <h2 id="petoskey-day-lens-title">Which stops can actually fit your day?</h2>
    <p>Choose a starting area and the time you’ll reach the first winery. The clock stops when you leave the last one. Allow extra time for lunch and the drive home.</p>
    <div className="petoskey-day-inputs">
      <label>Starting area<select value={cluster} onChange={e=>setCluster(e.target.value)}>{Object.entries(CLUSTERS).map(([id,v])=><option key={id} value={id}>{v.name}</option>)}</select></label>
      <label>Date<input type="date" value={date} onChange={e=>setDate(e.target.value)}/></label>
      <label>First winery arrival<select value={firstArrival} onChange={e=>setFirstArrival(e.target.value)}>{["10:00","11:00","12:00","13:00","14:00"].map(h=><option key={h} value={h}>{h}</option>)}</select></label>
      <label>Hours after arrival<select value={hoursAvailable} onChange={e=>setHoursAvailable(Number(e.target.value))}><option value={3}>3 hours</option><option value={4}>4 hours</option><option value={6}>6 hours</option><option value={8}>8 hours</option></select></label>
      <label>Tasting stops<select value={stopCount} onChange={e=>setStopCount(Number(e.target.value))}><option value={2}>2 wineries, relaxed</option><option value={3}>3 wineries</option></select></label>
      <label>What matters?<select value={priority} onChange={e=>setPriority(e.target.value)}><option value="wine">Cold-climate wine</option><option value="food">Food with wine</option><option value="views">Scenery</option><option value="distinctive">Something distinctive</option></select></label>
    </div>
    <p className="petoskey-day-place">{CLUSTERS[cluster].note}</p>
    {!date?<p role="status">Choose a date to check tasting hours.</p>:day?<div className="petoskey-day-result" aria-live="polite">
      <div className="petoskey-day-status" data-state={day.state}><strong>{day.state==="CALL_AHEAD"?"Confirm hours first":"Fits posted hours"}</strong><span>{day.state==="CALL_AHEAD"?"Check with "+day.unknown+(day.unknown===1?" winery":" wineries")+" before you leave.":"Confirm holiday hours and tasting reservations directly."}</span></div>
      <ol className="petoskey-day-stops">{day.route.map((v,i)=><li key={v.id}>
        <span className="petoskey-day-time">{day.schedule[i].arrive} to {day.schedule[i].leave}</span>
        <strong>{v.name}</strong>
        <span>{v.note}</span>
        <span className="petoskey-day-hour-state">{day.schedule[i].state==="UNKNOWN"?"Call to confirm hours":"Based on posted hours"}{v.seasonal?" · Seasonal hours may vary":""}</span>
        <span><a href={v.website} rel="noopener noreferrer" target="_blank">Official winery site</a> · <a href={v.mapsUrl} rel="noopener noreferrer" target="_blank">Map stop</a></span>
      </li>)}</ol>
      <div className="petoskey-day-actions"><a href={toMapsUrl(day.route)} target="_blank" rel="noopener noreferrer">Verify actual road directions</a><span>Leave the last winery at <strong>{day.finish}</strong></span></div>
      <p className="petoskey-day-fine">Allow about {day.driveMinutes} minutes between stops in total. This estimate uses the distance between wineries. Check road directions and arrange a sober ride.</p>
    </div>:<div className="petoskey-day-no-fit" role="status"><h3>We couldn’t fit {stopCount} wineries into that window.</h3><p>Try arriving earlier, allowing another hour or choosing another day.</p></div>}
  </section>;
}
