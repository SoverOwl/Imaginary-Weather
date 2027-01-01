'use strict';
const M=window.WeatherModel, $=id=>document.getElementById(id);
const SVG=(content,view='0 0 24 24')=>'<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+view+'" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+content+'</svg>';
const icons={
  refresh:'<path d="M20 6v5h-5M4 18v-5h5"/><path d="M19.2 11A7.4 7.4 0 0 0 6 6.7M4.8 13A7.4 7.4 0 0 0 18 17.3"/>',
  info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><circle cx="12" cy="7.5" r=".75" fill="currentColor"/>',
  close:'<path d="m7 7 10 10M17 7 7 17"/>',pin:'<path d="m20 4-5.8 16-3.1-7.1L4 10l16-6Z"/>',
  chevron:'<path d="m8 10 4 4 4-4"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',calendar:'<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M8 3v4m8-4v4M4 10h16"/>',
  gauge:'<path d="M4.7 18a9 9 0 1 1 14.6 0M12 12l4-4"/><circle cx="12" cy="12" r="1"/>',wind:'<path d="M3 8h13a2.5 2.5 0 1 0-2.5-2.5M3 12h16a2.5 2.5 0 1 1-2.5 2.5M3 16h8a2.5 2.5 0 1 1-2.5 2.5"/>',
  drop:'<path d="M12 3c3 4.5 6.7 8.3 6.7 12a6.7 6.7 0 0 1-13.4 0C5.3 11.3 9 7.5 12 3Z"/>',sunset:'<path d="M4 17h16M6 20h12M7 17a5 5 0 0 1 10 0M12 3v5M5 8l2 2m10 0 2-2"/>',search:'<circle cx="10.5" cy="10.5" r="6.3"/><path d="m15.4 15.4 4.7 4.7"/>',location:'<path d="m20.6 3.4-6.7 17.2-3.4-7.1-7.1-3.4 17.2-6.7Z" fill="currentColor" stroke="none"/>'
};
function initIcons(parent=document){parent.querySelectorAll('[data-icon]').forEach(el=>{el.innerHTML=SVG(icons[el.dataset.icon]||icons.chevron)})}
const cloud='<path d="M11 24a7 7 0 0 1 0-14 9 9 0 0 1 17-2 8 8 0 0 1 3 16Z" fill="#ecf4fa" stroke="#ecf4fa" stroke-width=".5"/>';
const sun='<g stroke="#ffdc8a" stroke-width="2.2"><circle cx="18" cy="18" r="8" fill="#ffdc8a"/><path d="M18 2v3m0 26v3M2 18h3m26 0h3M7 7l2 2m18 18 2 2M29 7l-2 2M9 27l-2 2"/></g>';
const moon='<path d="M24 3A15 15 0 1 0 34 25C21 29 11 15 24 3Z" fill="#e1e9fa" stroke="none"/>';
function weatherIcon(kind){let parts=cloud;switch(kind){case 'sun':parts=sun;break;case 'moon':parts=moon;break;case 'partly':parts='<g transform="translate(11 -6) scale(.8)">'+sun+'</g><g transform="translate(-1 8) scale(.9)">'+cloud+'</g>';break;case 'mooncloud':parts='<g transform="translate(10 -4) scale(.72)">'+moon+'</g><g transform="translate(-1 8) scale(.92)">'+cloud+'</g>';break;case 'rain':parts='<g transform="translate(0 -2)">'+cloud+'</g><path d="m13 26-3 5m10-5-3 5m10-5-3 5" stroke="#7edcf4" stroke-width="2"/>';break;case 'snow':parts='<g transform="translate(0 -2)">'+cloud+'</g><g fill="#ccf3ff" stroke="none"><circle cx="12" cy="29" r="2"/><circle cx="21" cy="33" r="2"/><circle cx="28" cy="28" r="2"/></g>';break;case 'fog':parts='<g transform="translate(0 -4)">'+cloud+'</g><path d="M6 24h24M3 30h30" stroke="#c3d9e8" stroke-width="2.3"/>';break;case 'storm':parts=cloud+'<path d="m20 23-6 7h5l-2 6 9-10h-6l3-3" fill="#ffdc83" stroke="none"/>';break}return SVG(parts,'0 0 36 36')}
const storage={get(k,f=null){try{const v=localStorage.getItem('iw2:'+k);return v===null?f:JSON.parse(v)}catch{return f}},set(k,v){try{localStorage.setItem('iw2:'+k,JSON.stringify(v))}catch{}}};
let place=storage.get('place',null);if(!M.validPlace(place))place=M.DEFAULT_PLACE;
let recent=storage.get('recent',[]);if(!Array.isArray(recent))recent=[];recent=recent.filter(M.validPlace);
let mode=storage.get('mode',true)!==false;
let data=null,controller=null,requestId=0,searchController=null,searchId=0,searchTimer=null;
$('complexMode').checked=mode;
function setStatus(state,message){$('statusDot').dataset.state=state;$('statusText').textContent=message}
function text(id,value){$(id).textContent=value}
function create(tag,cls,value){const e=document.createElement(tag);if(cls)e.className=cls;if(value!==undefined)e.textContent=value;return e}
function temp(t){return M.valid(t)?M.format(t)+'°':'—'}
function renderMode(){text('modeDescription',mode?'Комплексная температура':'Мнимая часть +0i');storage.set('mode',mode)}
function timeNow(){if(!data?.timezone)return 'Местное время';try{return new Intl.DateTimeFormat('ru-RU',{hour:'2-digit',minute:'2-digit',timeZone:data.timezone}).format(new Date())+' · местное время'}catch{return 'Местное время'}}
function renderPlace(){text('city',place.name);text('localTime',timeNow())}
function setPlace(p){if(!M.validPlace(p))return;place=p;storage.set('place',p);recent=[p,...recent.filter(r=>M.key(r)!==M.key(p))].slice(0,8);storage.set('recent',recent);data=null;renderPlace();renderSaved();const cache=storage.get('weather');if(cache?.key===M.key(p)&&M.validForecast(cache.data)){data=cache.data;render();setStatus('loading','Последние сохранённые данные')}else render();fetchWeather()}
function render(){
  renderPlace();renderMode();
  if(!data){text('real','—');text('imag',mode?' + —i':' +0i');text('condition','Загрузка погоды');$('currentIcon').innerHTML=weatherIcon('cloud');text('feels','Ощущается как —');text('high','Макс. —');text('low','Мин. —');for(const id of ['pressure','wind','humidity','sunTime','modulus','argument','melting','sunrise','sunset'])text(id,'—');text('windGust','Порывы —');text('dew','Точка росы —');text('sunLabel','Закат');text('modelTime','Обновление каждую минуту');$('pressureNeedle').style.left='50%';$('humidityFill').style.width='0%';$('windArrow').style.transform='none';$('sunDot').style.left='0%';$('sunDot').style.bottom='0px';for(const id of ['hourly','daily'])$(id).replaceChildren(create('div','empty','Ожидаем данные…'));document.body.dataset.sky='cloudy';return}
  const c=data.current,d=data.daily,b=M.imaginary(c.pressure_msl,mode),w=M.condition(c.weather_code,c.is_day);
  document.body.dataset.sky=w.sky;text('real',M.format(c.temperature_2m));text('imag',' '+M.complexPart(b));$('currentIcon').innerHTML=weatherIcon(w.icon);text('condition',w.label);text('feels','Ощущается как '+temp(c.apparent_temperature));text('high','Макс. '+temp(d.temperature_2m_max?.[0]));text('low','Мин. '+temp(d.temperature_2m_min?.[0]));
  const cm=M.complexMetrics(c.temperature_2m,b);text('modulus',M.format(cm.modulus,2)+'°');text('argument',cm.argument===null?'Не определён':M.format(cm.argument,1)+'°');text('melting',M.format(cm.melting,2)+' °C');
  text('pressure',M.format(c.pressure_msl,1));$('pressureNeedle').style.left=M.clamp((c.pressure_msl-980)/60*100,0,100)+'%';
  text('wind',M.format(c.wind_speed_10m));text('windGust','Порывы '+M.format(c.wind_gusts_10m)+' км/ч');$('windArrow').style.transform='rotate('+(M.valid(c.wind_direction_10m)?c.wind_direction_10m+180:0)+'deg)';
  text('humidity',M.valid(c.relative_humidity_2m)?M.format(c.relative_humidity_2m)+'%':'—');text('dew','Точка росы '+temp(c.dew_point_2m));$('humidityFill').style.width=M.clamp(c.relative_humidity_2m||0,0,100)+'%';
  const sunrise=d.sunrise?.[0],sunset=d.sunset?.[0],minutes=M.localMinutes(c.time),rise=M.localMinutes(sunrise),set=M.localMinutes(sunset);text('sunrise',M.localClockString(sunrise));text('sunset',M.localClockString(sunset));
  const nextSun=minutes!==null&&rise!==null&&minutes<rise?{label:'Восход',time:sunrise}:minutes!==null&&set!==null&&minutes>=set?{label:'Восход завтра',time:d.sunrise?.[1]}:{label:'Закат',time:sunset};text('sunTime',M.localClockString(nextSun.time));text('sunLabel',nextSun.label);
  const fraction=minutes!==null&&rise!==null&&set!==null&&set>rise?M.clamp((minutes-rise)/(set-rise),0,1):0;$('sunDot').style.left=fraction*100+'%';$('sunDot').style.bottom=Math.sin(fraction*Math.PI)*18+'px';
  text('modelTime','Данные '+M.localClockString(c.time)+' · '+(data.timezone_abbreviation||''));
  renderHourly();renderDaily();
}
function renderHourly(){
  const target=$('hourly'),prevScroll=target.scrollLeft;const frag=document.createDocumentFragment(),h=data.hourly,c=data.current;
  const nearest=h.time.findIndex(t=>t.slice(0,13)===c.time.slice(0,13));
  function hour(label,code,day,t,p,prec){const w=M.condition(code,day),el=create('div','hour');el.setAttribute('aria-label',label+', '+w.label+', '+temp(t)+', '+M.complexPart(M.imaginary(p,mode))+(M.valid(prec)?', вероятность осадков '+prec+' процентов':''));const icon=create('div','weather-icon');icon.innerHTML=weatherIcon(w.icon);const n=create('div','hour-temp',temp(t));n.append(create('span','small-imag',M.complexPart(M.imaginary(p,mode))));el.append(create('div','time',label),icon,create('div','precip',M.valid(prec)&&prec>0?M.format(prec)+'%':''),n);frag.append(el)}
  hour('Сейчас',c.weather_code,c.is_day,c.temperature_2m,c.pressure_msl,h.precipitation_probability?.[nearest]);
  for(const i of M.hourIndices(data)){hour(h.time[i].split('T')[1].slice(0,5),h.weather_code?.[i],h.is_day?.[i],h.temperature_2m?.[i],h.pressure_msl?.[i],h.precipitation_probability?.[i])}
  target.replaceChildren(frag);target.scrollLeft=prevScroll;
}
function renderDaily(){
  const target=$('daily'),d=data.daily,range=M.rangeOf(data),frag=document.createDocumentFragment();
  for(let i=0;i<d.time.length;i++){const day=create('div','day'),name=i===0?'Сегодня':M.weekday(d.time[i]),w=M.condition(d.weather_code?.[i]),p=d.precipitation_probability_max?.[i],low=d.temperature_2m_min?.[i],high=d.temperature_2m_max?.[i],b=M.imaginary(M.dailyPressure(data,d.time[i]),mode);
    const label=create('div','day-name',name),icon=create('div','day-weather'),glyph=create('div','weather-icon');glyph.innerHTML=weatherIcon(w.icon);icon.append(glyph,create('div','precip',M.valid(p)&&p>0?M.format(p)+'%':''));
    const lowEl=create('div','min',temp(low)),highEl=create('div','max',temp(high));highEl.append(create('span','small-imag',M.complexPart(b)));const bar=create('div','temp-range');bar.setAttribute('aria-hidden','true');
    if(range&&M.valid(low)&&M.valid(high)){const left=M.percentInRange(low,...range),right=M.percentInRange(high,...range),fill=create('span','fill');fill.style.left=left+'%';fill.style.width=Math.max(0,right-left)+'%';bar.append(fill);if(i===0){const marker=create('span','marker');marker.style.left=M.percentInRange(data.current.temperature_2m,...range)+'%';bar.append(marker)}}
    day.setAttribute('aria-label',name+', '+w.label+', минимум '+temp(low)+', максимум '+temp(high)+', '+M.complexPart(b)+(M.valid(p)?', вероятность осадков '+p+' процентов':''));day.append(label,icon,lowEl,bar,highEl);frag.append(day)
  }target.replaceChildren(frag);
}
async function fetchWeather(){
  if(controller)controller.abort();controller=new AbortController();const own=controller,id=++requestId,p=place;$('refresh').disabled=true;setStatus('loading',data?'Обновление данных':'Запрашиваем погоду');const timeout=setTimeout(()=>own.abort(),15000);
  try{const response=await fetch(M.forecastURL(p),{signal:own.signal,cache:'no-store'});if(!response.ok)throw Error('HTTP '+response.status);const payload=await response.json();if(!M.validForecast(payload))throw Error('Неполные данные');if(id!==requestId)return;data=payload;storage.set('weather',{key:M.key(p),data:payload,saved:Date.now()});render();setStatus('ok','Актуальные данные модели')}
  catch(e){if(id!==requestId)return;setStatus('error',data?'Нет связи · сохранённые данные':'Нет связи · нажмите обновить');if(!data){text('condition','Погода недоступна');for(const id of ['hourly','daily'])$(id).replaceChildren(create('div','empty','Не удалось получить прогноз'))}}
  finally{clearTimeout(timeout);if(id===requestId)$('refresh').disabled=false}
}
function cityButton(p){const e=create('button','city-result');e.type='button';const left=create('span');left.append(create('strong','',p.name));const desc=[p.admin1,p.country].filter(Boolean).join(', ');if(desc)left.append(create('small','',desc));const right=create('span');right.dataset.icon='chevron';right.innerHTML=SVG(icons.chevron);e.append(left,right);e.onclick=()=>{$('cities').close();setPlace(p)};return e}
function renderSaved(){const t=$('savedCities'),items=recent.length?recent:[M.DEFAULT_PLACE];t.replaceChildren(...items.map(cityButton))}
async function searchCities(){const q=$('query').value.trim(),id=++searchId;if(searchController)searchController.abort();$('searchResults').replaceChildren();text('searchStatus','');if(q.length<2)return;searchController=new AbortController();const own=searchController;const timeout=setTimeout(()=>own.abort(),12000);text('searchStatus','Поиск…');
  try{const u=new URL('https://geocoding-api.open-meteo.com/v1/search');u.search=new URLSearchParams({name:q,count:8,language:'ru',format:'json'});const r=await fetch(u,{signal:own.signal});if(!r.ok)throw Error();const result=await r.json();if(id!==searchId)return;const places=(result.results||[]).filter(M.validPlace).map(({name,latitude,longitude,admin1,country})=>({name,latitude,longitude,admin1,country}));text('searchStatus',places.length?'':'Города не найдены');$('searchResults').replaceChildren(...places.map(cityButton))}
  catch(e){if(id===searchId)text('searchStatus','Поиск недоступен. Попробуйте снова.')}finally{clearTimeout(timeout)}
}
function openDialog(id){const dialog=$(id);if(!dialog.open)dialog.showModal()}
$('placeButton').onclick=()=>{renderSaved();openDialog('cities');$('query').focus()};
$('openInfo').onclick=()=>openDialog('info');document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>$(b.dataset.close).close());
for(const d of document.querySelectorAll('dialog'))d.addEventListener('click',e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()}});
$('query').addEventListener('input',()=>{clearTimeout(searchTimer);searchTimer=setTimeout(searchCities,350)});$('searchForm').onsubmit=e=>{e.preventDefault();clearTimeout(searchTimer);searchCities()};
$('geolocation').onclick=()=>{if(!navigator.geolocation){text('searchStatus','Геолокация не поддерживается');return}$('geolocation').disabled=true;text('searchStatus','Определяем местоположение…');navigator.geolocation.getCurrentPosition(p=>{$('geolocation').disabled=false;$('cities').close();setPlace({name:'Моё местоположение',latitude:p.coords.latitude,longitude:p.coords.longitude})},()=>{$('geolocation').disabled=false;text('searchStatus','Местоположение недоступно. Найдите город вручную.')},{timeout:12000,maximumAge:300000})};
$('refresh').onclick=fetchWeather;$('complexMode').onchange=()=>{mode=$('complexMode').checked;render()};
initIcons();renderSaved();const previous=storage.get('weather');if(previous?.key===M.key(place)&&M.validForecast(previous.data)){data=previous.data;render();setStatus('loading','Последние сохранённые данные')}else render();fetchWeather();
setInterval(()=>{text('localTime',timeNow());if(!document.hidden)fetchWeather()},60000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&data)text('localTime',timeNow())});
if('serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js').catch(()=>{});
/* Atmospheric particles; decoration only. */
(function atmosphere(){const canvas=$('particles'),ctx=canvas.getContext('2d');if(!ctx)return;let w=0,h=0,last=0,particles=[],lastScene='';const reduced=matchMedia('(prefers-reduced-motion: reduce)');function resize(){w=innerWidth;h=innerHeight;const d=Math.min(devicePixelRatio||1,2);canvas.width=w*d;canvas.height=h*d;ctx.setTransform(d,0,0,d,0,0);particles=[]}resize();window.addEventListener('resize',resize);
  function seed(scene){const count=scene==='snow'?55:scene==='night'?35:scene==='storm'?90:75;particles=Array.from({length:count},()=>({x:Math.random()*w,y:Math.random()*h,s:.4+Math.random()*1.7,speed:Math.random()*.7+.4}))}
  function frame(ts){requestAnimationFrame(frame);if(document.hidden||reduced.matches){ctx.clearRect(0,0,w,h);last=ts;return}const dt=Math.min((ts-last)/16.7,3)||1;last=ts;const scene=document.body.dataset.sky;if(scene!==lastScene||!particles.length){lastScene=scene;seed(scene)}ctx.clearRect(0,0,w,h);if(!['rain','snow','storm','night'].includes(scene))return;
    if(scene==='night'){for(const p of particles){ctx.fillStyle='rgba(225,237,255,'+(.15+p.speed*.2)+')';ctx.beginPath();ctx.arc(p.x,p.y,p.s*.48,0,Math.PI*2);ctx.fill()}return}
    const snow=scene==='snow';ctx.lineWidth=1;for(const p of particles){if(snow){ctx.fillStyle='rgba(229,246,255,'+(.17+p.speed*.22)+')';ctx.beginPath();ctx.arc(p.x,p.y,p.s,0,Math.PI*2);ctx.fill();p.x+=Math.sin(p.y/44)*.35*dt;p.y+=p.speed*.75*dt}else{ctx.strokeStyle='rgba(194,229,249,'+(.065+p.speed*.06)+')';ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(p.x-3*p.s,p.y+12*p.s);ctx.stroke();p.x-=1.4*dt;p.y+=p.speed*9*dt}if(p.y>h+20){p.y=-20;p.x=Math.random()*w}if(p.x< -20)p.x=w+20}
  }requestAnimationFrame(frame)
})();
