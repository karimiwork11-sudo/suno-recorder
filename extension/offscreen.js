let finalized=Promise.resolve();
let sourceTab=null;
let recorder,stream,context,chunks=[],url,filename,started=0,duration=0,busy=false,error='';
const state=()=>({recording:recorder?.state==='recording',ready:!!url,started,duration,busy,error,sourceTab});
async function cleanup(){stream?.getTracks().forEach(t=>t.stop());stream=null;if(context){await context.close().catch(()=>{});context=null;}chrome.runtime.sendMessage({target:'worker',type:'badge',recording:false}).catch(()=>{});}
async function stopRecording(){if(recorder?.state!=='recording'){await finalized;return state();}busy=true;recorder.stop();await finalized;return state();}
chrome.runtime.onMessage.addListener((m,s,reply)=>{if(m.target!=='offscreen')return;(async()=>{
 if(m.type==='status')return state();
 if(m.type==='convert'){
  if(busy||state().recording)throw Error('ابتدا ضبط یا پردازش فعلی را تمام کن.');
  if(!url)throw Error('ابتدا یک ضبط آماده کن.');
  busy=true;
  const outputName=filename;
  try {
  const format=m.format==='wav'?'wav':'mp3';
  const form=new FormData();form.append('audio',await (await fetch(url)).blob(),'recording.webm');
  let response;try{response=await fetch('http://127.0.0.1:8765/api/convert?output_format='+format,{method:'POST',body:form,signal:AbortSignal.timeout(190000)});}catch(e){throw Error('سرویس پایتون در دسترس نیست یا زمان تبدیل تمام شد؛ اجرای بک‌اند را بررسی کن.');}
  if(!response.ok){const detail=await response.json().catch(()=>({}));throw Error(detail.detail||'تبدیل صوت ناموفق بود.');}
  const mp3url=URL.createObjectURL(await response.blob());setTimeout(()=>URL.revokeObjectURL(mp3url),600000);return {url:mp3url,filename:outputName.replace(/\.webm$/,'.'+format)};
  } finally {busy=false;}
 }
 if(m.type==='file')return {url,filename};
 if(m.type==='stop')return stopRecording();
 if(m.type!=='start')throw Error('Unknown command');
 if(state().recording||busy)throw Error('ضبط در حال اجرا است.');busy=true;error='';sourceTab=m.sourceTab;
 try{stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false,mandatory:{chromeMediaSource:'tab',chromeMediaSourceId:m.streamId}},video:false});context=new AudioContext();context.createMediaStreamSource(stream).connect(context.destination);await context.resume();const mime=['audio/webm;codecs=opus','audio/webm'].find(t=>MediaRecorder.isTypeSupported(t));if(!mime)throw Error('فرمت صوتی پشتیبانی نمی‌شود.');recorder=new MediaRecorder(stream,{mimeType:mime,audioBitsPerSecond:192000});chunks=[];
 recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
 let finish;finalized=new Promise(resolve=>{finish=resolve;});
 recorder.onstop=async()=>{try{duration=Date.now()-started;if(url)URL.revokeObjectURL(url);const blob=new Blob(chunks,{type:mime});chunks=[];url=blob.size?URL.createObjectURL(blob):null;filename='TabAudio-'+new Date().toISOString().replace(/[:.]/g,'-')+'.webm';await cleanup();}catch(e){error=e.message;}finally{busy=false;finish();}};
 recorder.onerror=()=>{error='ضبط دچار خطا شد؛ فایل را پیش از استفاده بررسی کن.';};
 stream.getAudioTracks().forEach(t=>t.onended=()=>{if(recorder.state==='recording')stopRecording().catch(e=>{error=e.message;busy=false;});});
 recorder.start(1000);started=Date.now();busy=false;await chrome.runtime.sendMessage({target:'worker',type:'badge',recording:true});return state();
 }catch(e){busy=false;await cleanup();throw e;}
 })().then(reply,e=>reply({error:e.message}));return true;});



