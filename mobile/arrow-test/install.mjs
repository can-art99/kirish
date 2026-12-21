import fs from 'node:fs';
import {patch} from './patch.mjs';
const root='android/app/', src=root+'src/main/', path=src+'java/com/canart/kirish/';
const read=p=>fs.readFileSync(p,'utf8'), write=fs.writeFileSync;
const page=patch(read('www/index.html'));
const manifest=read(src+'AndroidManifest.xml'), main=read(path+'MainActivity.java');
if(!/extends BridgeActivity\s*\{\s*\}/.test(main)||!manifest.includes('</application>'))throw Error('Review native template first');
write(path+'MainActivity.java',main.replace(/extends BridgeActivity\s*\{\s*\}/,`extends BridgeActivity {
 @Override public void onCreate(android.os.Bundle state) {
   registerPlugin(RewardArrow.class);
   super.onCreate(state);
 }
}`));
fs.copyFileSync('arrow-test/RewardArrow.java',path+'RewardArrow.java');
write(src+'AndroidManifest.xml',manifest.replace('</application>',`<meta-data android:name="com.google.android.gms.ads.APPLICATION_ID" android:value="ca-app-pub-3940256099942544~3347511713"/>
<meta-data android:name="com.google.android.gms.ads.DELAY_APP_MEASUREMENT_INIT" android:value="true"/>
</application>`).replace(/<manifest\s(?![^>]*xmlns:tools=)/, '<manifest xmlns:tools="http://schemas.android.com/tools" ').replace('<application', '<uses-permission android:name="com.google.android.gms.permission.AD_ID" tools:node="remove"/>\n<application'));
fs.appendFileSync(root+'build.gradle',"\ndependencies { implementation 'com.google.android.gms:play-services-ads:25.6.0' }\nandroid { buildTypes { debug { applicationIdSuffix '.arrowtest' } } }\n");
write('www/index.html',page);
