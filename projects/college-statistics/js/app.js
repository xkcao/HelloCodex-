import {loadData,buildRecords} from "./api.js";
import {applyFilters} from "./filters.js";
import {currency,median,unique} from "./utils.js";

const el=id=>document.getElementById(id);
const state={records:[],meta:null,view:"university"};

function addOptions(selectId,items){
  const select=el(selectId);
  for(const item of items){
    const option=document.createElement("option");
    option.value=item.value;
    option.textContent=item.label;
    select.append(option);
  }
}

function populateFilters(records){
  const universities=unique(records.map(r=>JSON.stringify({value:r.university.university_id,label:r.university.name}))).map(JSON.parse).sort((a,b)=>a.label.localeCompare(b.label));
  const majors=unique(records.map(r=>JSON.stringify({value:r.major.major_id,label:r.major.name}))).map(JSON.parse).sort((a,b)=>a.label.localeCompare(b.label));
  const states=unique(records.map(r=>r.university.state).filter(Boolean)).sort().map(value=>({value,label:value}));
  const types=unique(records.map(r=>r.university.type).filter(Boolean)).sort().map(value=>({value,label:value}));
  addOptions("universityFilter",universities);
  addOptions("majorFilter",majors);
  addOptions("stateFilter",states);
  addOptions("typeFilter",types);
}

function currentFilters(){
  return {
    query:el("searchInput").value,
    university:el("universityFilter").value,
    major:el("majorFilter").value,
    state:el("stateFilter").value,
    institutionType:el("typeFilter").value,
    maxTuition:el("tuitionFilter").value,
  };
}

function groupRecords(records,keyFn){
  const groups=new Map();
  for(const record of records){
    const key=keyFn(record);
    if(!groups.has(key)) groups.set(key,[]);
    groups.get(key).push(record);
  }
  return [...groups.values()];
}

function groupValue(records,sort){
  if(sort==="earnings1") return median(records.map(r=>r.salary?.earnings_1yr));
  if(sort==="earnings4") return median(records.map(r=>r.salary?.earnings_4yr));
  if(sort==="tuition") return median(records.map(r=>r.tuition?.tuition));
  if(sort==="acceptance") return median(records.map(r=>r.admissions?.acceptance_rate));
  return null;
}

function compareNullable(a,b,direction){
  const aMissing=a==null || !Number.isFinite(a);
  const bMissing=b==null || !Number.isFinite(b);
  if(aMissing&&bMissing) return 0;
  if(aMissing) return 1;
  if(bMissing) return -1;
  return direction==="desc"?b-a:a-b;
}

function sortGroups(groups,view,sort){
  return [...groups].sort((a,b)=>{
    if(sort==="name"){
      const aName=view==="university"?a[0].university.name:a[0].major.name;
      const bName=view==="university"?b[0].university.name:b[0].major.name;
      return aName.localeCompare(bName);
    }
    const direction=(sort==="tuition"||sort==="acceptance")?"asc":"desc";
    const metric=compareNullable(groupValue(a,sort),groupValue(b,sort),direction);
    if(metric!==0) return metric;
    const aName=view==="university"?a[0].university.name:a[0].major.name;
    const bName=view==="university"?b[0].university.name:b[0].major.name;
    return aName.localeCompare(bName);
  });
}

function sortRows(records,view,sort){
  return [...records].sort((a,b)=>{
    const aName=view==="university"?a.major.name:a.university.name;
    const bName=view==="university"?b.major.name:b.university.name;
    if(sort==="name" || ((sort==="tuition"||sort==="acceptance")&&view==="university")) return aName.localeCompare(bName);
    const field=sort==="earnings1"?"earnings_1yr":sort==="earnings4"?"earnings_4yr":null;
    let aValue,bValue,direction;
    if(field){aValue=a.salary?.[field];bValue=b.salary?.[field];direction="desc";}
    else if(sort==="tuition"){aValue=a.tuition?.tuition;bValue=b.tuition?.tuition;direction="asc";}
    else if(sort==="acceptance"){aValue=a.admissions?.acceptance_rate;bValue=b.admissions?.acceptance_rate;direction="asc";}
    const metric=compareNullable(aValue,bValue,direction);
    return metric!==0?metric:aName.localeCompare(bName);
  });
}

function acceptance(record){
  const rate=record.admissions?.acceptance_rate;
  return Number.isFinite(rate) && rate>=0 && rate<=100 ? rate+"%" : "—";
}

function element(tag,text,className){
  const node=document.createElement(tag);
  if(text!=null) node.textContent=text;
  if(className) node.className=className;
  return node;
}

function renderGroup(records,sort){
  const byUniversity=state.view==="university";
  const sorted=sortRows(records,state.view,sort);
  const first=sorted[0];
  const school=first.university;
  const card=element("details",null,"result-card");
  const summary=element("summary");
  const main=element("div",null,"result-main");
  main.append(element("strong",byUniversity?school.name:first.major.name),
    element("span",byUniversity?`${school.city}, ${school.state} · ${school.type}`:"Bachelor's field of study"));
  const median1=currency(median(sorted.map(r=>r.salary?.earnings_1yr)));
  const stats=byUniversity ? [
    ["Bachelor's programs",sorted.length],["Median across bachelor's programs",median1],
    ["In-state tuition",currency(first.tuition?.tuition)],["Acceptance rate",acceptance(first)]
  ] : [
    ["Universities",sorted.length],["Median 1-year earnings",median1],
    ["Median 4-year earnings",currency(median(sorted.map(r=>r.salary?.earnings_4yr)))],
    ["Median in-state tuition",currency(median(sorted.map(r=>r.tuition?.tuition)))]
  ];
  const statList=element("div",null,"result-stats");
  for(const [label,value] of stats){
    const stat=element("span");
    stat.append(element("small",label),element("b",value));
    statList.append(stat);
  }
  summary.append(main,statList,element("span",byUniversity?"View majors":"View universities","expand-label"));

  const wrap=element("div",null,"result-table-wrap");
  const table=element("table",null,byUniversity?"result-table":"result-table wide");
  const header=table.createTHead().insertRow();
  const labels=[byUniversity?"Major":"University","1-year median earnings","4-year median earnings"];
  if(!byUniversity) labels.push("In-state tuition","Acceptance rate");
  for(const label of labels) header.append(element("th",label));
  const body=table.createTBody();
  for(const record of sorted){
    const row=body.insertRow();
    const name=row.insertCell();
    name.textContent=byUniversity?record.major.name:record.university.name;
    if(!byUniversity) name.append(element("br"),element("small",`${record.university.city}, ${record.university.state}`));
    const values=[currency(record.salary?.earnings_1yr),currency(record.salary?.earnings_4yr)];
    if(!byUniversity) values.push(currency(record.tuition?.tuition),acceptance(record));
    for(const value of values) row.append(element("td",value,"metric"));
  }
  wrap.append(table);
  card.append(summary,wrap);
  return card;
}

function updateViewLabels(){
  const byUniversity=state.view==="university";
  el("browseEyebrow").textContent=byUniversity?"Browse by university":"Browse by major";
  el("browseTitle").textContent=byUniversity?"100 universities at a glance":"Compare majors across universities";
  for(const button of document.querySelectorAll(".view-button")){
    const active=button.dataset.view===state.view;
    button.classList.toggle("active",active);
    button.setAttribute("aria-pressed",String(active));
  }
}

function render(records){
  const sort=el("sortFilter").value;
  const groups=state.view==="university"
    ?groupRecords(records,r=>r.university.university_id)
    :groupRecords(records,r=>r.major.major_id);
  const sortedGroups=sortGroups(groups,state.view,sort);
  el("resultCount").textContent=state.view==="university"
    ?`${sortedGroups.length} universit${sortedGroups.length===1?"y":"ies"} · ${records.length} programs`
    :`${sortedGroups.length} major${sortedGroups.length===1?"":"s"} · ${records.length} university-programs`;
  el("universityCount").textContent=unique(records.map(r=>r.university.university_id)).length;
  el("majorCount").textContent=unique(records.map(r=>r.major.major_id)).length;
  el("programCount").textContent=records.length;
  el("medianSalary").textContent=currency(median(records.map(r=>r.salary?.earnings_1yr)));
  el("emptyState").hidden=records.length>0;
  el("browseGroups").replaceChildren(...sortedGroups.map(group=>renderGroup(group,sort)));
  updateViewLabels();
}

function formatUpdatedDate(value){
  if(!value) return null;
  const date=new Date(`${value}T00:00:00Z`);
  if(Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat("en-US",{month:"short",day:"numeric",year:"numeric",timeZone:"UTC"}).format(date);
}

function refresh(){render(applyFilters(state.records,currentFilters()));}

async function init(){
  try{
    const data=await loadData();
    state.meta=data.metadata;
    state.records=buildRecords(data);
    populateFilters(state.records);
    ["searchInput","universityFilter","majorFilter","stateFilter","typeFilter","tuitionFilter","sortFilter"].forEach(id=>el(id).addEventListener(id==="searchInput"?"input":"change",refresh));
    document.querySelectorAll(".view-button").forEach(button=>button.addEventListener("click",()=>{state.view=button.dataset.view;refresh();}));
    const updated=formatUpdatedDate(data.metadata.generated_at);
    el("dataBadge").textContent=updated?`College Scorecard · Updated ${updated}`:"College Scorecard";
    refresh();
  }catch(error){
    console.error(error);
    el("dataBadge").textContent="Data load error";
    el("emptyState").hidden=false;
    el("emptyState").textContent="Unable to load project data.";
  }
}

init();
