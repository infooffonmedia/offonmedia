const $=id=>document.getElementById(id);
$('year').textContent=new Date().getFullYear();
// Set this to the deployed Google Apps Script Web App URL (see README).
const SHEETS_API_URL='https://script.google.com/macros/s/AKfycbwMzfPDF9OnO4cgg-yQfuTo3UNUw7TBi9BBRPJvbdrHCQHNc9R8ubc-lU2ZsKVTvADd1Q/exec';
const modal=$('loginModal'),dashboard=$('dashboard');
let phone='',range='daily',installPrompt=null,clientReports=null;
function toast(msg){const t=$('installToast');t.textContent=msg;t.hidden=false;setTimeout(()=>t.hidden=true,4500)}
function openLogin(){modal.hidden=false;$('loginError').textContent='';setTimeout(()=>$('phone').focus(),50)}
function closeLogin(){modal.hidden=true}
['openLogin','heroLogin','promoLogin'].forEach(id=>$(id).addEventListener('click',openLogin));
$('closeLogin').addEventListener('click',closeLogin);
modal.addEventListener('click',e=>{if(e.target===modal)closeLogin()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeLogin()});
let jsonpCounter=0;
function requestSheetLookup(number){return new Promise((resolve,reject)=>{
 const callback='offonLookup_'+Date.now()+'_'+(++jsonpCounter);
 const script=document.createElement('script');const url=new URL(SHEETS_API_URL);
 url.searchParams.set('phone',number);url.searchParams.set('callback',callback);url.searchParams.set('_',String(Date.now()));
 const cleanup=()=>{delete window[callback];script.remove()};
 window[callback]=data=>{cleanup();resolve(data)};
 script.onerror=()=>{cleanup();reject(new Error('Could not connect to Google Sheets. Check the Apps Script deployment URL.'))};
 script.src=url.toString();document.head.appendChild(script);
 setTimeout(()=>{if(window[callback]){cleanup();reject(new Error('Google Sheets lookup timed out. Please try again.'))}},15000);
})}
async function login(){
 const n=$('phone').value.replace(/\D/g,'');
 if(!/^[6-9]\d{9}$/.test(n)){ $('loginError').textContent='Please enter a valid 10-digit Indian mobile number.';return }
 phone=n;$('sendOtp').disabled=true;$('sendOtp').textContent='Checking account…';$('loginError').textContent='';
 try{
  if(!SHEETS_API_URL.startsWith('https://')) throw new Error('Google Sheets connection is not configured yet. Set the Apps Script URL in app.js.');
  const data=await requestSheetLookup(n);
  if(!data.found){$('loginError').textContent='No account found. Please contact offON media to register your number.';return}
  if(!data.reports)throw new Error('Report data is not available for this account.');
  clientReports=data.reports;
  $('clientName').textContent=data.clientName||'Client';
  closeLogin();dashboard.hidden=false;document.querySelector('main').hidden=true;document.querySelector('footer').hidden=true;
  $('dataNotice').innerHTML='<span>✓</span><div><b>Google Sheets connected</b><p>Your growth report is loaded for your registered mobile number.</p></div>';
  renderReport(range);window.scrollTo({top:0,behavior:'smooth'});
 }catch(err){$('loginError').textContent=err.message||'Unable to check account.'}
 finally{$('sendOtp').disabled=false;$('sendOtp').innerHTML='View My Growth Report <span>→</span>'}
}
$('sendOtp').addEventListener('click',login);
$('phone').addEventListener('keydown',e=>{if(e.key==='Enter')login()});
$('logout').addEventListener('click',()=>{dashboard.hidden=true;document.querySelector('main').hidden=false;document.querySelector('footer').hidden=false;clientReports=null;$('phone').value='';window.scrollTo({top:0,behavior:'smooth'})});
function renderReport(r){
 range=r;const d=clientReports?.[r];
 if(!d){$('reportDate').textContent='No report for this period';return}
 const keys=[['reach','reach'],['lead','enquiries'],['call','calls'],['visit','profile_visits']];
 keys.forEach(([ui,key])=>{$(ui+'Val').textContent=Number(d[key]||0).toLocaleString('en-IN');$(ui+'Growth').textContent=(d[key+'_growth']??'—')+(d[key+'_growth']!==undefined?'%':'')});
 $('mapsPct').textContent=(d.maps_pct??0)+'%';$('waPct').textContent=(d.whatsapp_pct??0)+'%';$('webPct').textContent=(d.website_pct??0)+'%';
 document.querySelectorAll('.progress').forEach((el,i)=>{const v=[d.maps_pct,d.whatsapp_pct,d.website_pct][i]||0;el.firstElementChild.style.width=Math.min(100,Math.max(0,v))+'%'});
 document.querySelectorAll('[data-range]').forEach(b=>b.classList.toggle('active',b.dataset.range===r));
 $('reportDate').textContent=d.label||({daily:'Today',weekly:'Last 7 days',monthly:'This month'}[r]);
 const vals=d.chart||[d.reach,d.enquiries,d.calls,d.profile_visits];const max=Math.max(1,...vals.map(Number));
 $('chartBars').innerHTML=vals.slice(-7).map((v,i)=>`<div class="bar-group"><div class="bar" style="height:${Math.max(8,Number(v)/max*92)}%"></div><div class="bar orange" style="height:${Math.max(5,Number(d.chart_leads?.[i]||0)/max*45)}%"></div></div>`).join('');
}
document.querySelectorAll('[data-range]').forEach(b=>b.addEventListener('click',()=>renderReport(b.dataset.range)));
// PWA installation: supported browsers show the native install prompt.
$('installApp').addEventListener('click',installApp);$('installDash').addEventListener('click',installApp);
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;$('installApp').textContent='Install App ↓';$('installDash').textContent='Install App ↓'});
window.addEventListener('appinstalled',()=>{installPrompt=null;toast('offON media app installed successfully.')});
async function installApp(){
 if(installPrompt){installPrompt.prompt();const result=await installPrompt.userChoice;installPrompt=null;if(result?.outcome==='accepted')toast('App installation started.');return}
 if(window.matchMedia('(display-mode: standalone)').matches){toast('offON media is already installed.');return}
 toast('Install: browser menu ⋮ → Add to Home screen / Install app. Open this website over HTTPS for PWA installation.');
}
if('serviceWorker' in navigator && location.protocol.startsWith('http'))navigator.serviceWorker.register('./sw.js').catch(()=>{});
