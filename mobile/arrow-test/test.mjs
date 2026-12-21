import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {patch} from './patch.mjs';
const html=patch(fs.readFileSync(process.argv[2]||'../index.html','utf8'));
for(const m of html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/gi))if(!/json|module|src=/.test(m[1]))new vm.Script(m[2]);
const button={style:{}}, native={}, ctx={button,window:{Capacitor:{Plugins:{RewardArrow:native}}},clearTimeout};
vm.createContext(ctx);
const run=s=>vm.runInContext(s,ctx);
run(`const $=id=>id==='#extraArrow'?button:{querySelectorAll:()=>[]};let state='end',english=false,free=false,endTm=[],endFin=null,resT=1,kind='',count=0;const L=()=>({kind}),hud=()=>{},nock=()=>count++,show=()=>{};`+html.slice(html.indexOf('let arrowExtra='),html.indexOf('function showEnd(){')));
for(const expr of ['offerArrow(3)','free=true;offerArrow(0);free=false',"kind='apple';offerArrow(0);kind=''","kind='bounce';offerArrow(1);kind=''"]){run(expr);assert.equal(button.style.display,'none')}
run('offerArrow(1)');
native.play=async()=>{throw Error()};await button.onclick();assert.equal(run('count'),0);assert.equal(button.disabled,false);
native.play=async()=>({earned:false});await button.onclick();assert.equal(run('count'),0);
let done;native.play=()=>new Promise(r=>done=r);const stale=button.onclick();run('arrowSession++');done({earned:true});await stale;assert.equal(run('count'),0);
run('offerArrow(2)');native.play=async()=>({earned:true});await Promise.all([button.onclick(),button.onclick()]);assert.equal(run('count'),1);assert.equal(run('arrowExtra'),1);
const calc=html.slice(html.indexOf('const basePay='),html.indexOf('PR.coins+=earn;save();')+22);
run('let PR={coins:0};function save(){}function pay(lScore,st,prev){'+calc+'}');
run('pay(6,1,0);pay(6,1,1)');assert.equal(run('PR.coins'),75);run('pay(8,2,1)');assert.equal(run('PR.coins'),110);
console.log('OK: syntax, eligibility, failure, skip, stale, double tap, incremental payout');
const shop=html.slice(html.indexOf('const goldProducts='),html.indexOf('function renderShop(){'));
const elements={};
function el(){return {classList:{contains:()=>false},append(){},replaceChildren(...cards){this.cards=cards}}}
let stored='',day=1;
const ad={play:async()=>({earned:true})};
const sandbox=vm.createContext({
 document:{createElement:el},window:{Capacitor:{Plugins:{RewardArrow:ad}}},
 $:k=>elements[k]??=el(), PR:{coins:15},english:false,
 Date:class{getFullYear(){return 2026}getMonth(){return 11}getDate(){return day}},
 localStorage:{setItem:(key,value)=>{stored=value}},renderShop:()=>execute('goldRender()'),coinBump(){},buySfx(){}
});
const execute=src=>vm.runInContext(src,sandbox);
execute(shop+';goldRender()');
assert.equal(elements['#goldCards'].cards.length,3);
assert.deepEqual([...execute('goldProducts.map(p=>p.tryKurus)')],[2999,6999,14999]);
const watch=()=>execute('goldWatch()');
await Promise.all([watch(),watch()]);
assert.equal(sandbox.PR.coins,40);
ad.play=async()=>({earned:false});await watch();
ad.play=async()=>{throw Error()};await watch();
assert.equal(sandbox.PR.coins,40);
ad.play=async()=>({earned:true});
for(let i=0;i<6;i++)await watch();
assert.equal(sandbox.PR.coins,140);assert.equal(elements['#goldWatch'].disabled,true);
sandbox.PR=JSON.parse(stored);await watch();assert.equal(sandbox.PR.coins,140);
day++;await watch();assert.equal(sandbox.PR.coins,165);
sandbox.english=true;execute('goldRender()');assert.match(elements['#goldWatch'].textContent,/25 gold/);
console.log('OK: three packs, 25 gold, duplicate tap, cancel, failure, daily limit, reload, next day, EN');

sandbox.window.confirm=()=>true;
let orders=0,consumes=0;
const item={id:'kirish_gold_250',quantity:1,receipt:'A'.repeat(43)+'='};
let result={status:'pending',items:[]};
ad.goldOrder=async req=>{
 if(req.action==='consume'){consumes++;return {status:consumes===1?'retry':'consumed'}}
 orders++;return result;
};
const buy=()=>execute("goldPrices={kirish_gold_250:'₺29,99'};goldOrder(goldProducts[0])");
await Promise.all([buy(),buy()]);
assert.equal(orders,1);assert.equal(sandbox.PR.coins,165);
result={status:'cancel',items:[item]};await buy();assert.equal(sandbox.PR.coins,165);
result={status:'paid',items:[item]};
const write=sandbox.localStorage.setItem;sandbox.localStorage.setItem=()=>{throw Error('full')};
await buy();assert.equal(sandbox.PR.coins,165);assert.equal(consumes,0);
sandbox.localStorage.setItem=write;await buy();assert.equal(sandbox.PR.coins,415);
sandbox.PR=JSON.parse(stored);await execute('goldOrder()');assert.equal(sandbox.PR.coins,415);assert.equal(consumes,2);
result.items=[{...item,id:'wrong'}];await buy();assert.equal(consumes,2);
result.items=[{...item,id:'kirish_gold_750',receipt:'B'.repeat(43)+'='},{...item,id:'kirish_gold_2000',receipt:'C'.repeat(43)+'='}];
await execute('goldOrder()');assert.equal(sandbox.PR.coins,3165);
console.log('OK: purchase pending/cancel, duplicate, disk failure, recovery, invalid SKU, all three packs');
import {ads,labelAds} from './ads.mjs';
assert.equal(ads().arrow,ads('test').gold);
assert.throws(()=>ads('other'));
const live=ads('release');
assert.notEqual(live.arrow,live.gold);
for(const id of [live.arrow,live.gold])assert.equal(id.split('/')[0],live.app.split('~')[0]);
assert.match(labelAds(html),/Test reklamı izle/);
assert.doesNotMatch(labelAds(html,'release'),/test ad|Test reklamı izle/i);
console.log('OK: two reward IDs and default test isolation');
