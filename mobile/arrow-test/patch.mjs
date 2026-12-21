import fs from 'node:fs';
export function patch(html){
 const rep=(a,b)=>{if(html.split(a).length!==2)throw Error('Unexpected source: '+a);html=html.replace(a,()=>b)};
 rep('<p id="endS"></p>','<p id="endS"></p><button class="sec" style="display:none;margin:6px auto;font-size:14px" id="extraArrow"></button>');
 rep('function showEnd(){',fs.readFileSync(new URL('arrow.js',import.meta.url),'utf8')+'\nfunction showEnd(){');
 rep('3+U(\'quiver\')','3+U(\'quiver\')+arrowExtra');
 rep('shot=0;lScore=0;shots=[];', 'arrowExtra=0;arrowPaid=0;arrowSession++;shot=0;lScore=0;shots=[];');
 rep('const earn=Math.round(lScore*10)+','const basePay=Math.round(lScore*10),earn=Math.max(0,basePay-arrowPaid)+');
 rep('PR.coins+=earn;save();','arrowPaid=Math.max(arrowPaid,basePay);PR.coins+=earn;save();');
 rep('celebrate(st,prev,earn);}', 'celebrate(st,prev,earn);offerArrow(st);}');
 return html;
}
