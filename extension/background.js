let creating;
async function ensureOffscreen(){if(await chrome.offscreen.hasDocument())return;if(!creating)creating=chrome.offscreen.createDocument({url:'offscreen.html',reasons:['USER_MEDIA'],justification:'Record user-selected tab audio and retain the local recording for download.'}).finally(()=>creating=null);await creating;}
chrome.runtime.onMessage.addListener((message,sender,reply)=>{if(message.target!=='worker')return; (async()=>{
 if(message.type==='badge'){await chrome.action.setBadgeText({text:message.recording?'REC':''});await chrome.action.setBadgeBackgroundColor({color:'#d82e4f'});return {};}
 if(message.type==='status'){if(!await chrome.offscreen.hasDocument())return {recording:false,ready:false};return chrome.runtime.sendMessage({target:'offscreen',type:'status'});}
 if(message.type==='health'){const r=await fetch('http://127.0.0.1:8765/health',{signal:AbortSignal.timeout(3000)});if(!r.ok)throw Error('Backend unavailable');return r.json();}
 await ensureOffscreen();
 if(message.type==='start'){const [tab]=await chrome.tabs.query({active:true,currentWindow:true});if(!tab?.id||!/^https?:\/\//i.test(tab.url||''))throw Error('یک تب وب معمولی با آدرس HTTP یا HTTPS انتخاب کن؛ صفحات داخلی مرورگر قابل ضبط نیستند.');const state=await chrome.runtime.sendMessage({target:'offscreen',type:'status'});if(state.recording||state.busy)throw Error('ضبط دیگری در جریان است.');const streamId=await chrome.tabCapture.getMediaStreamId({targetTabId:tab.id});return chrome.runtime.sendMessage({target:'offscreen',type:'start',streamId,sourceTab:{id:tab.id,title:tab.title||'تب انتخاب‌شده',url:tab.url}});}
 if(message.type==='stop')return chrome.runtime.sendMessage({target:'offscreen',type:'stop'});
 if(message.type==='save'||message.type==='mp3'){const data=await chrome.runtime.sendMessage({target:'offscreen',type:message.type==='mp3'?'convert':'file',format:message.format||'mp3'});if(data.error)throw Error(data.error);if(!data.url)throw Error('هنوز فایلی آماده نیست.');await chrome.downloads.download({url:data.url,filename:data.filename,saveAs:true});return {};}
 throw Error('Unknown command');
 })().then(reply,e=>reply({error:e.message}));return true;});


