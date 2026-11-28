/** Google Apps Script Web App endpoint. Keep the spreadsheet private. */
const SPREADSHEET_ID = 'PASTE_SPREADSHEET_ID_HERE';
const SHEET_NAME = 'ClientData';

function doGet(e) {
  const phone = String((e && e.parameter && e.parameter.phone) || '').replace(/\D/g, '').slice(-10);
  if (!/^[6-9]\d{9}$/.test(phone)) return json({found:false}, e.parameter.callback);
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  const sh = ss.getSheetByName(SHEET_NAME);
  if (!sh || sh.getLastRow() < 2) return json({found:false}, e.parameter.callback);
  const values = sh.getDataRange().getValues();
  const headers = values.shift().map(h => String(h).trim().toLowerCase().replace(/[\s-]+/g,'_'));
  const idx = name => headers.indexOf(name);
  const phoneIdx = idx('phone');
  if (phoneIdx < 0) throw new Error('Required header: phone');
  const matched = values.filter(row => String(row[phoneIdx] || '').replace(/\D/g,'').slice(-10) === phone);
  if (!matched.length) return json({found:false}, e.parameter.callback);
  const nameIdx = idx('client_name');
  const clientName = nameIdx >= 0 ? String(matched[0][nameIdx] || 'Client') : 'Client';
  const rows = matched.map(row => ({
    date: parseDate(row[idx('date')]),
    reach: num(row,idx('reach')), enquiries:num(row,idx('enquiries')), calls:num(row,idx('calls')),
    profile_visits:num(row,idx('profile_visits')), maps_pct:num(row,idx('maps_pct')),
    whatsapp_pct:num(row,idx('whatsapp_pct')), website_pct:num(row,idx('website_pct'))
  })).filter(r => r.date);
  return json({found:true,clientName:clientName,reports:makeReports(rows)}, e.parameter.callback);
}
function num(row,i){return i<0?0:Number(row[i])||0}
function parseDate(v){if(v instanceof Date && !isNaN(v))return new Date(v.getFullYear(),v.getMonth(),v.getDate());const d=new Date(v);return isNaN(d)?null:new Date(d.getFullYear(),d.getMonth(),d.getDate())}
function json(obj,callback){const data=JSON.stringify(obj);if(callback && /^[A-Za-z_$][\w$]*$/.test(callback))return ContentService.createTextOutput(callback+'('+data+');').setMimeType(ContentService.MimeType.JAVASCRIPT);return ContentService.createTextOutput(data).setMimeType(ContentService.MimeType.JSON)}
function makeReports(rows){
 const today=new Date();today.setHours(0,0,0,0);
 const day=today.getDay();const weekStart=new Date(today);weekStart.setDate(today.getDate()-6);
 const monthStart=new Date(today.getFullYear(),today.getMonth(),1);
 const ranges={daily:{start:today,end:today,prevStart:new Date(today.getTime()-86400000),prevEnd:new Date(today.getTime()-86400000),label:'Today'},weekly:{start:weekStart,end:today,prevStart:new Date(weekStart.getTime()-7*86400000),prevEnd:new Date(weekStart.getTime()-86400000),label:'Last 7 days'},monthly:{start:monthStart,end:today,prevStart:new Date(today.getFullYear(),today.getMonth()-1,1),prevEnd:new Date(monthStart.getTime()-86400000),label:'This month'}};
 const metric=['reach','enquiries','calls','profile_visits'];const out={};
 Object.keys(ranges).forEach(period=>{const r=ranges[period],current=rows.filter(x=>x.date>=r.start&&x.date<=r.end),previous=rows.filter(x=>x.date>=r.prevStart&&x.date<=r.prevEnd);const d={label:r.label};metric.forEach(k=>{d[k]=sum(current,k);const old=sum(previous,k);d[k+'_growth']=old?Math.round((d[k]-old)/old*1000)/10:0});['maps_pct','whatsapp_pct','website_pct'].forEach(k=>{d[k]=current.length?Math.round(current.reduce((a,x)=>a+x[k],0)/current.length):0});
 const chart=[];for(let i=6;i>=0;i--){const dt=new Date(today);dt.setDate(today.getDate()-i);chart.push(sum(rows.filter(x=>x.date.getTime()===dt.getTime()),'reach'))}d.chart=chart;d.chart_leads=[];for(let i=6;i>=0;i--){const dt=new Date(today);dt.setDate(today.getDate()-i);d.chart_leads.push(sum(rows.filter(x=>x.date.getTime()===dt.getTime()),'enquiries'))}out[period]=d;});return out;
}
function sum(rows,key){return rows.reduce((a,x)=>a+(Number(x[key])||0),0)}
