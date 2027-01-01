(function(root,factory){const model=factory();if(typeof module==='object'&&module.exports)module.exports=model;else root.WeatherModel=model})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const DEFAULT_PLACE={name:'Санкт-Петербург',latitude:59.9343,longitude:30.3351,country:'Россия'};
  const CURRENT='temperature_2m,apparent_temperature,relative_humidity_2m,dew_point_2m,is_day,weather_code,pressure_msl,wind_speed_10m,wind_direction_10m,wind_gusts_10m';
  const HOURLY='temperature_2m,pressure_msl,precipitation_probability,weather_code,is_day';
  const DAILY='temperature_2m_min,temperature_2m_max,weather_code,precipitation_probability_max,sunrise,sunset';
  const valid=Number.isFinite;
  const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
  const imaginary=(p,mode=true)=>!mode?0:valid(p)?(p-1013.25)/10:null;
  const rounded=(n,d=0)=>valid(n)?Math.round((n+Number.EPSILON)*10**d)/10**d:null;
  function format(n,d=0){if(!valid(n))return '—';return new Intl.NumberFormat('ru-RU',{maximumFractionDigits:d,useGrouping:false}).format(rounded(n,d)).replace('-','−')}
  function complexPart(b,d=1){if(!valid(b))return '+ —i';const n=rounded(b,d);return (n<0?'−':'+')+format(Math.abs(n),d)+'i'}
  function complexMetrics(t,b){return {modulus:valid(t)&&valid(b)?Math.hypot(t,b):null,argument:valid(t)&&valid(b)&&!(t===0&&b===0)?Math.atan2(b,t)*180/Math.PI:null,melting:valid(b)?-b*b:null}}
  function validPlace(p){return !!p&&typeof p.name==='string'&&p.name.length>0&&valid(p.latitude)&&valid(p.longitude)&&Math.abs(p.latitude)<=90&&Math.abs(p.longitude)<=180}
  function key(p){return p.latitude.toFixed(3)+','+p.longitude.toFixed(3)}
  function forecastURL(p){const u=new URL('https://api.open-meteo.com/v1/forecast');u.search=new URLSearchParams({latitude:p.latitude,longitude:p.longitude,current:CURRENT,hourly:HOURLY,daily:DAILY,timezone:'auto',forecast_days:7,temperature_unit:'celsius',wind_speed_unit:'kmh'});return u}
  function validForecast(d){return !!d&&valid(d.current?.temperature_2m)&&valid(d.current?.pressure_msl)&&typeof d.current.time==='string'&&Array.isArray(d.hourly?.time)&&Array.isArray(d.daily?.time)&&d.hourly.time.length>0&&d.daily.time.length>0}
  function condition(code,day=1){
    const c=Number(code);
    if(!valid(code))return {label:'Нет данных',icon:'cloud',sky:'cloudy'};
    if(c===0)return {label:day?'Ясно':'Ясная ночь',icon:day?'sun':'moon',sky:day?'clear':'night'};
    if(c===1||c===2)return {label:c===1?'Преимущественно ясно':'Переменная облачность',icon:day?'partly':'mooncloud',sky:day?'cloudy':'night'};
    if(c===3)return {label:'Пасмурно',icon:'cloud',sky:day?'cloudy':'night'};
    if(c===45||c===48)return {label:'Туман',icon:'fog',sky:'fog'};
    if(c>=51&&c<=57)return {label:'Морось',icon:'rain',sky:'rain'};
    if(c>=61&&c<=67)return {label:c>=66?'Ледяной дождь':'Дождь',icon:'rain',sky:'rain'};
    if(c>=71&&c<=77)return {label:'Снег',icon:'snow',sky:'snow'};
    if(c>=80&&c<=82)return {label:'Ливень',icon:'rain',sky:'rain'};
    if(c===85||c===86)return {label:'Снегопад',icon:'snow',sky:'snow'};
    if(c>=95)return {label:'Гроза',icon:'storm',sky:'storm'};
    return {label:'Облачно',icon:'cloud',sky:'cloudy'};
  }
  function average(numbers){const a=numbers.filter(valid);return a.length?a.reduce((s,n)=>s+n,0)/a.length:null}
  function dailyPressure(data,date){return average(data.hourly.time.map((t,i)=>t.slice(0,10)===date?data.hourly.pressure_msl?.[i]:null))}
  function hourIndices(data,limit=24){const start=data.current.time.slice(0,13);const out=[];for(let i=0;i<data.hourly.time.length;i++){if(data.hourly.time[i].slice(0,13)>start&&out.length<limit-1)out.push(i)}return out}
  function rangeOf(data){const lows=data.daily.temperature_2m_min?.filter(valid)||[],highs=data.daily.temperature_2m_max?.filter(valid)||[];return lows.length&&highs.length?[Math.min(...lows),Math.max(...highs)]:null}
  function percentInRange(v,min,max){return valid(v)&&valid(min)&&valid(max)?(min===max?50:clamp((v-min)/(max-min)*100,0,100)):null}
  function localClockString(time){return typeof time==='string'&&time.includes('T')?time.split('T')[1].slice(0,5):'—'}
  function localMinutes(time){const m=localClockString(time).match(/^(\d\d):(\d\d)$/);return m?Number(m[1])*60+Number(m[2]):null}
  function weekday(date){const d=new Date(date+'T12:00:00Z');return Number.isNaN(d.getTime())?'—':new Intl.DateTimeFormat('ru-RU',{weekday:'short',timeZone:'UTC'}).format(d)}
  return {DEFAULT_PLACE,valid,clamp,imaginary,format,complexPart,complexMetrics,validPlace,key,forecastURL,validForecast,condition,average,dailyPressure,hourIndices,rangeOf,percentInRange,localClockString,localMinutes,weekday};
});
