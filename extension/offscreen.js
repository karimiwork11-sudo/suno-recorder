let sourceTab=null;
let recorder,stream,context,chunks=[],url,filename,started=0,duration=0,busy=false,error='';
const state=()=>({recording:recorder?.state==='recording',ready:!!url,started,duration,busy,error,sourceTab});
async function cleanup(){stream?.getTracks().forEach(t=>t.stop());stream=null;if(context){await context.close().catch(()=>{});context=null;}chrome.runtime.sendMessage({target:'worker',type:'badge',recording:false}).catch(()=>{});}
async function stopRecording(){if(recorder?.state!=='recording')return state();busy=true;await new Promise((resolve,reject)=>{recorder.addEventListener('stop',resolve,{once:true});recorder.addEventListener('error',()=>reject(Error('Recording failed')),{once:true});recorder.stop();});return state();}
chrome.runtime.onMessage.addListener((m,s,reply)=>{if(m.target!=='offscreen')return;(async()=>{
 if(m.type==='status')return state();
 if(m.type==='convert'){
  if(!url)throw Error('ابتدا یک ضبط آماده کن.');
  const format=m.format==='wav'?'wav':'mp3';
  const form=new FormData();form.append('audio',await (await fetch(url)).blob(),'recording.webm');
  let response;try{response=await fetch('http://127.0.0.1:8765/api/convert?output_format='+format,{method:'POST',body:form,signal:AbortSignal.timeout(190000)});}catch(e){throw Error('سرویس پایتون در دسترس نیست یا زمان تبدیل تمام شد؛ اجرای بک‌اند را بررسی کن.');}
  if(!response.ok){const detail=await response.json().catch(()=>({}));throw Error(detail.detail||'تبدیل صوت ناموفق بود.');}
  const mp3url=URL.createObjectURL(await response.blob());setTimeout(()=>URL.revokeObjectURL(mp3url),600000);return {url:mp3url,filename:filename.replace(/\.webm$/,'.'+format)};
 }
 if(m.type==='file')return {url,filename};
 if(m.type==='stop')return stopRecording();
 if(m.type!=='start')throw Error('Unknown command');
 if(state().recording||busy)throw Error('ضبط در حال اجرا است.');busy=true;error='';sourceTab=m.sourceTab;
 try{stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false,mandatory:{chromeMediaSource:'tab',chromeMediaSourceId:m.streamId}},video:false});context=new AudioContext();context.createMediaStreamSource(stream).connect(context.destination);await context.resume();const mime=['audio/webm;codecs=opus','audio/webm'].find(t=>MediaRecorder.isTypeSupported(t));if(!mime)throw Error('فرمت صوتی پشتیبانی نمی‌شود.');recorder=new MediaRecorder(stream,{mimeType:mime,audioBitsPerSecond:192000});chunks=[];
 recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
 recorder.onstop=async()=>{duration=Date.now()-started;if(url)URL.revokeObjectURL(url);const blob=new Blob(chunks,{type:mime});chunks=[];url=blob.size?URL.createObjectURL(blob):null;filename='TabAudio-'+new Date().toISOString().replace(/[:.]/g,'-')+'.webm';await cleanup();busy=false;};
 recorder.onerror=()=>{error='ضبط دچار خطا شد؛ فایل را پیش از استفاده بررسی کن.';};
 stream.getAudioTracks().forEach(t=>t.onended=()=>{if(recorder.state==='recording')stopRecording().catch(e=>{error=e.message;busy=false;});});
 recorder.start(1000);started=Date.now();busy=false;await chrome.runtime.sendMessage({target:'worker',type:'badge',recording:true});return state();
 }catch(e){busy=false;await cleanup();throw e;}
 })().then(reply,e=>reply({error:e.message}));return true;});



