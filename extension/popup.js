const $=s=>document.querySelector(s);
const ui={mp3:document.getElementById("mp3"),status:$('#status'),start:$('#start'),stop:$('#stop'),save:$('#save'),timer:$('#timer'),hint:$('#hint'),note:$('#action-note'),error:$('#error'),feedback:$('#feedback'),label:$('#start-label')};
let busy=false,polling=false,lastState=null,localError='',feedback='',duration=0;
function time(ms){const seconds=Math.max(0,Math.floor(ms/1000));return [Math.floor(seconds/60),seconds%60].map(n=>String(n).padStart(2,'0')).join(':');}
function render(s){const recording=!!s.recording,processing=busy||s.busy,ready=!!s.ready;document.body.dataset.state=processing?'processing':recording?'recording':ready?'ready':'idle';
 ui.status.textContent=processing?'در حال آماده‌سازی…':recording?'ضبط در جریان است':ready?'ضبط آماده ذخیره است':'آماده ضبط';
 const source=document.getElementById('source-tab');source.textContent=s.sourceTab?'قفل روی: '+s.sourceTab.title:'با شروع ضبط، منبع روی همین تب قفل می‌شود.';source.title=s.sourceTab?.url||'';
 ui.timer.textContent=time(recording?Date.now()-s.started:duration);
 ui.hint.textContent=recording?'صدا را در تب قفل‌شده پخش کن':ready?'صدایت آماده است؛ یک نسخه برای خودت ذخیره کن':'فقط صدای تب انتخاب‌شده، با یک کلیک';
 ui.mp3.hidden=!ready||recording;ui.mp3.disabled=processing;ui.start.hidden=recording;ui.start.disabled=processing;ui.stop.hidden=!recording;ui.stop.disabled=processing;ui.save.hidden=!ready||recording;ui.save.disabled=processing;
 ui.label.textContent=ready?'شروع یک ضبط جدید':'شروع ضبط این تب';ui.start.className=ready?'stop':'primary';
 ui.note.textContent=recording?'می‌توانی این پنجره را ببندی؛ ضبط ادامه دارد.':ready?'قبل از ضبط جدید فایل را ذخیره کن؛ مرورگر را نبند.':'ابتدا تب دلخواه را انتخاب کن؛ سپس شروع ضبط را بزن.';
 ui.error.textContent=localError||s.error||'';ui.error.hidden=!ui.error.textContent;ui.feedback.textContent=feedback;ui.feedback.hidden=!feedback;
}
async function refresh(){if(busy||polling)return;polling=true;try{const s=await chrome.runtime.sendMessage({target:'worker',type:'status'});if(!s||s.error&&!('recording'in s))throw Error(s?.error||'ارتباط با افزونه برقرار نشد.');lastState=s;if(s.recording)duration=Date.now()-s.started;else if(s.duration)duration=s.duration;render(s);}catch(e){localError=e.message;render(lastState||{});}finally{polling=false;}}
async function command(type){if(busy)return;localError='';feedback='';busy=true;render(lastState||{});try{const result=await chrome.runtime.sendMessage({target:'worker',type,format:document.getElementById('output-format').value});if(result?.error)throw Error(result.error);if(type==='start')duration=0;if(type==='save')feedback='در پنجره ذخیره Chrome، نام و محل فایل را انتخاب کن.';}catch(e){localError=e.message;}finally{busy=false;await refresh();}}
ui.mp3.onclick=()=>command('mp3');ui.start.onclick=()=>command('start');ui.stop.onclick=()=>command('stop');ui.save.onclick=()=>command('save');refresh();setInterval(refresh,500);


async function checkBackend(){
 const label=document.getElementById('backend-status'),button=document.getElementById('check-backend');button.disabled=true;
 try{const s=await chrome.runtime.sendMessage({target:'worker',type:'health'});if(s.error)throw Error(s.error);label.textContent=s.ffmpeg_available?'پایتون و FFmpeg آماده‌اند':'پایتون متصل؛ FFmpeg نصب نیست';}
 catch(e){label.textContent='بک‌اند خاموش است؛ WebM همچنان قابل ذخیره است.';}finally{button.disabled=false;}
}
document.getElementById('check-backend').onclick=checkBackend;checkBackend();
