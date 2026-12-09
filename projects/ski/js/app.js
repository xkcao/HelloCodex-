"use strict";
const list=document.getElementById("resorts"), status=document.getElementById("weather-status"), refresh=document.getElementById("refresh");
const fields=["weather_code","temperature_2m_max","temperature_2m_min","snowfall_sum","wind_gusts_10m_max"];
const el=(tag,value,cls)=>{const node=document.createElement(tag);if(value!==undefined)node.textContent=value;if(cls)node.className=cls;return node;};
const linkHosts=new Set([
  "www.stevenspass.com", "www.summitatsnoqualmie.com", "www.missionridge.com",
  "www.whistlerblackcomb.com", "www.crystalmountainresort.com",
  "wsdot.com", "www.drivebc.ca", "www.onthesnow.com"
]);
function appendLink(parent,label,value,separator=""){
  let url;
  try { url=new URL(value); } catch { return; }
  if(url.protocol!=="https:" || url.username || url.password || url.port || !linkHosts.has(url.hostname)) return;
  const anchor=el("a",label);
  anchor.href=url.href;
  parent.append(separator,anchor);
}
function condition(code){if(code===0)return "Clear";if(code<=2)return "Partly cloudy";if(code===3)return "Cloudy";if([45,48].includes(code))return "Fog";if([71,73,75,77,85,86].includes(code))return "Snow";if([56,57,66,67].includes(code))return "Freezing rain";if(code>=95)return "Storm";if(code>=51&&code<=82)return "Rain";return "—";}
function number(v,suffix,scale=1){return Number.isFinite(v)?(Math.round(v*scale*10)/10)+suffix:"—";}
const today=()=>new Intl.DateTimeFormat("sv-SE",{timeZone:"America/Los_Angeles",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
function render(r){const card=el("article",undefined,"card"),head=el("div",undefined,"heading"),fresh=r.checked===today();head.append(el("h2",r.name),el("span",fresh?r.status:"Check current status","badge "+(fresh?({"Open":"open","Closed":"closed","Limited operations":"limited","Last reported limited":"limited","Limited operations planned":"limited","Summit West closed":"closed"}[r.status]||""):"")));card.append(head,el("div",r.region+" · forecast near "+Math.round(r.elevation*3.28084)+" ft","meta"),el("p", (fresh?"Reported: ":"Last report: ")+r.note));const meta=el("div",undefined,"meta");meta.append("Checked "+r.checked);appendLink(meta,"Report source",r.source," · ");card.append(meta);const m=r.metrics||{}, metrics=el("div",undefined,"metrics");for(const [label,value] of [["Lifts open",m.lifts],["Trails open",m.trails],["Base depth",number(m.baseIn," in")],["24h snow",number(m.snow24In," in")]]){const tile=el("div",undefined,"metric");tile.append(el("strong",value??"—"),el("div",label));metrics.append(tile);}card.append(metrics);const measured=el("div",undefined,"meta");if(m.date){measured.append("Measured report "+m.date+(m.location?" · "+m.location:""));appendLink(measured,"Snow / lift source",m.source," · ");if(m.snowSource)appendLink(measured,"24h snowfall source",m.snowSource," · ");}else{measured.textContent="No verified measured snow or lift counts available.";}card.append(measured);const forecast=el("div","Loading weather…","muted");card.append(forecast);const links=el("div",undefined,"links");appendLink(links,"Official website ↗",r.web);appendLink(links,"Mountain report / lifts ↗",r.report);appendLink(links,r.camLabel+" ↗",r.cam);appendLink(links,r.roadLabel+" ↗",r.road);appendLink(links,"Snow report ↗",r.snowReport);card.append(links);list.append(card);return forecast;}
async function weather(r,node){node.className="muted";node.textContent="Loading weather…";try{const query=new URLSearchParams({latitude:r.lat,longitude:r.lon,elevation:r.elevation,daily:fields.join(","),temperature_unit:"fahrenheit",wind_speed_unit:"mph",timezone:"auto",forecast_days:"8"});const {daily:d,daily_units:u}=await fetchJSON("https://api.open-meteo.com/v1/forecast?"+query);if(!d||!Array.isArray(d.time)||!d.time.length||!fields.every(f=>Array.isArray(d[f])))throw Error("Incomplete forecast");r.daily=d;r.snowScale=u?.snowfall_sum==="inch"?1:1/2.54;node.textContent="";node.className="forecast";d.time.slice(0,5).forEach((date,i)=>{const day=el("div",undefined,"day");day.append(el("strong",new Date(date+"T12:00:00").toLocaleDateString("en-US",{weekday:"short",month:"numeric",day:"numeric"})),el("div",Number.isFinite(d.weather_code[i])?condition(d.weather_code[i]):"—"),el("div",number(d.temperature_2m_max[i],"°")+" / "+number(d.temperature_2m_min[i],"°")),el("div","Snow "+number(d.snowfall_sum[i]," in",u?.snowfall_sum==="inch"?1:1/2.54),"snow"),el("div","Gust "+number(d.wind_gusts_10m_max[i]," mph")));node.append(day);});return true;}catch(e){r.daily=null;node.textContent="Forecast unavailable — use official mountain report.";return false;}}
let entries=[];
let loading=false;
const period=document.getElementById("period"),comparison=document.getElementById("comparison");
async function fetchJSON(url){
  const controller=new AbortController();
  let timer;
  try {
    return await Promise.race([
      fetch(url,{signal:controller.signal,cache:"no-cache"}).then(response=>{
        if(!response.ok)throw Error("HTTP "+response.status);
        return response.json();
      }),
      new Promise((_,reject)=>{timer=setTimeout(()=>{controller.abort();reject(Error("Request timed out"));},12000);})
    ]);
  } finally {clearTimeout(timer);}
}
async function update(){
  if(loading)return;
  loading=true;refresh.disabled=true;status.textContent="Loading forecasts…";
  try {
    if(!entries.length){
      const resorts=await fetchJSON("data/resorts.json");
      list.textContent="";
      entries=resorts.map(r=>[r,render(r)]);
    }
    let count=0,complete=0;
    entries.forEach(([r])=>{r.daily=null;});
    compare();
    await Promise.all(entries.map(async ([r,n])=>{
      if(await weather(r,n))count++;
      complete++;
      status.textContent=complete+" of "+entries.length+" forecasts checked…";
      compare();
    }));
    loading=false;compare();
    status.textContent=count+" of "+entries.length+" forecasts loaded · "+new Date().toLocaleTimeString("en-US",{hour:"numeric",minute:"2-digit"})+(count===0?" · Retry refresh":"");
  } catch(e){
    status.textContent="Unable to load resort data. Try Refresh weather.";
    comparison.textContent="Forecast comparison unavailable. Try Refresh weather.";
  } finally {loading=false;refresh.disabled=false;}
}
function snowTotal(r,mode){const d=r.daily;if(!d)return null;let indexes=[];if(mode==="weekend"){const start=d.time.findIndex(x=>new Date(x+"T12:00:00").getDay()===6);if(start<0||start+1>=d.time.length)return null;indexes=[start,start+1];}else{indexes=Array.from({length:Number(mode)},(_,i)=>i);}const vals=indexes.map(i=>d.snowfall_sum[i]);return vals.every(Number.isFinite)?vals.reduce((a,b)=>a+b,0)*r.snowScale:null;}
function compare(){const rows=entries.map(([r])=>({r,total:snowTotal(r,period.value)})).sort((a,b)=>(b.total??-1)-(a.total??-1));const max=Math.max(1,...rows.map(x=>x.total??0));comparison.textContent="";if(!rows.length||rows.every(x=>x.total===null)){comparison.textContent=loading?"Waiting for forecast data…":"Forecast comparison unavailable for this period. Try Refresh weather.";return;}for(const {r,total} of rows){const row=el("div",undefined,"compare-row"),track=el("div",undefined,"track"),bar=el("div",undefined,"bar");bar.style.width=(total===null?0:100*total/max)+"%";track.append(bar);row.append(el("span",r.name),track,el("span",number(total," in"),"value"));comparison.append(row);}}
period.addEventListener("change",compare);
refresh.addEventListener("click",update);
update();
