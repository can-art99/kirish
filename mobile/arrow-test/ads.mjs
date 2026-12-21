// Use demo ads unless the release build explicitly opts into Kirish's AdMob inventory.
const demo={app:'ca-app-pub-3940256099942544~3347511713',arrow:'ca-app-pub-3940256099942544/5224354917',gold:'ca-app-pub-3940256099942544/5224354917'};
const live={app:'ca-app-pub-5911179171527526~6269268447',arrow:'ca-app-pub-5911179171527526/9104828110',gold:'ca-app-pub-5911179171527526/2431608555'};
export function ads(mode='test'){
 if(mode!=='test' && mode!=='release')throw Error('Unknown ad mode');
 return mode==='release'?live:demo;
}
export function labelAds(html,mode='test'){
 return mode==='release'?html.replaceAll('Test reklamı izle','Reklam izle').replace('Watch a test ad','Watch an ad').replace('Watch test ad','Watch ad'):html;
}
