const assert=require('node:assert/strict');
const test=require('node:test');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const M=require('../assets/model.js');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
const app=fs.readFileSync(path.join(__dirname,'../assets/app.js'),'utf8');
class Element {
  constructor(tag='div'){this.tagName=tag;this.children=[];this.dataset={};this.style={};this.attributes={};this.textContent='';this.checked=true;this.scrollLeft=0;this.listeners={};this.open=false;this.disabled=false}
  append(...e){this.children.push(...e)}
  replaceChildren(...e){this.children=[];for(const c of e)c.tagName==='fragment'?this.children.push(...c.children):this.children.push(c)}
  setAttribute(k,v){this.attributes[k]=v}
  addEventListener(k,v){this.listeners[k]=v}
  focus(){}
  showModal(){this.open=true}
  close(){this.open=false}
  getContext(){return null}
}
function fixture(){
 const d='2027-01-01',tom='2027-01-02';
 return {timezone:'Europe/Moscow',timezone_abbreviation:'MSK',current:{time:d+'T15:15',temperature_2m:4,apparent_temperature:-1,pressure_msl:1063.25,weather_code:61,is_day:1,relative_humidity_2m:90,dew_point_2m:2,wind_speed_10m:12,wind_gusts_10m:20,wind_direction_10m:30},hourly:{time:[d+'T15:00',d+'T16:00',tom+'T00:00'],temperature_2m:[4,3,2],pressure_msl:[1063.25,1053.25,1023.25],precipitation_probability:[75,50,5],weather_code:[61,61,3],is_day:[1,1,0]},daily:{time:[d,tom],temperature_2m_min:[3,1],temperature_2m_max:[5,4],weather_code:[61,3],precipitation_probability_max:[95,10],sunrise:[d+'T09:00',tom+'T09:00'],sunset:[d+'T16:15',tom+'T16:16']}};
}
function load(mock){const elements=new Map([...html.matchAll(/\bid="([^"]+)"/g)].map(m=>[m[1],new Element()]));const document={getElementById:id=>elements.get(id),createElement:t=>new Element(t),createDocumentFragment:()=>new Element('fragment'),querySelectorAll:()=>[],body:new Element('body'),addEventListener(){}};const memory=new Map();const localStorage={getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v)};const sandbox={WeatherModel:M,document,window:{WeatherModel:M},localStorage,location:{protocol:'file:'},navigator:{},AbortController,URL,URLSearchParams,fetch:mock,setInterval:()=>0,setTimeout,clearTimeout,console,Date,Intl};vm.runInNewContext(app,sandbox);return {elements,body:document.body}}
test('app renders fetched data and toggle changes all temperature coefficients',async()=>{
 const {elements:e,body}=load(async()=>({ok:true,json:async()=>fixture()}));await new Promise(r=>setImmediate(r));assert.equal(e.get('real').textContent,'4');assert.equal(e.get('imag').textContent,' +5i');assert.equal(e.get('melting').textContent,'−25 °C');assert.equal(e.get('hourly').children.length,3);assert.equal(e.get('daily').children.length,2);assert.equal(body.dataset.sky,'rain');assert.equal(e.get('statusDot').dataset.state,'ok');const sw=e.get('complexMode');sw.checked=false;sw.onchange();assert.equal(e.get('imag').textContent,' +0i');assert.equal(e.get('hourly').children[0].children[3].children[0].textContent,'+0i');assert.equal(e.get('daily').children[0].children[4].children[0].textContent,'+0i');e.get('openInfo').onclick();assert.equal(e.get('info').open,true);
});
test('network failures show a recoverable empty state without fabricated readings',async()=>{const {elements:e}=load(async()=>{throw new Error('offline')});await new Promise(r=>setImmediate(r));assert.equal(e.get('real').textContent,'—');assert.equal(e.get('statusDot').dataset.state,'error');assert.equal(e.get('refresh').disabled,false);assert.equal(e.get('condition').textContent,'Погода недоступна')});
