import fs from 'node:fs';
import {patch} from './patch.mjs';
import {ads,labelAds} from './ads.mjs';
const mode=process.env.KIRISH_ADS || 'test';
const ids=ads(mode);
const root='android/app/', src=root+'src/main/', path=src+'java/com/canart/kirish/';
const read=p=>fs.readFileSync(p,'utf8'), write=fs.writeFileSync;
const page=labelAds(patch(read('www/index.html')),mode);
const manifest=read(src+'AndroidManifest.xml'), main=read(path+'MainActivity.java');
if(!main.includes('BridgeActivity')||!manifest.includes('</application>'))throw Error('Unknown Capacitor template: '+main);
const updated=main.includes('super.onCreate(')
 ? main.replace('super.onCreate(', 'registerPlugin(RewardArrow.class); super.onCreate(')
 : main.replace(/extends\s+BridgeActivity\s*\{/, `extends BridgeActivity {
 @Override public void onCreate(android.os.Bundle state) {
   registerPlugin(RewardArrow.class);
   super.onCreate(state);
 }
`);
if(updated===main)throw Error('No registration point: '+main);
write(path+'MainActivity.java',updated);
const plugin=read('arrow-test/RewardArrow.java').replace('__ARROW_AD__',ids.arrow).replace('__GOLD_AD__',ids.gold).replace('import android.app.Activity;', 'import android.app.Activity;\nimport com.android.billingclient.api.*;');
write(path+'RewardArrow.java',plugin.trimEnd().slice(0,-1)+read('arrow-test/catalog.java.inc')+'}\n');
write(src+'AndroidManifest.xml',manifest.replace('</application>',`<meta-data android:name="com.google.android.gms.ads.APPLICATION_ID" android:value="${ids.app}"/>
<meta-data android:name="com.google.android.gms.ads.DELAY_APP_MEASUREMENT_INIT" android:value="true"/>
</application>`).replace(/<manifest\s(?![^>]*xmlns:tools=)/, '<manifest xmlns:tools="http://schemas.android.com/tools" ').replace('<application', '<uses-permission android:name="com.google.android.gms.permission.AD_ID" tools:node="remove"/>\n<application'));
fs.appendFileSync(root+'build.gradle',"\ndependencies { implementation 'com.android.billingclient:billing:9.2.1'; implementation 'com.google.android.gms:play-services-ads:25.6.0' }\nandroid { buildTypes { debug { applicationIdSuffix '.arrowtest' } } }\n");
write('www/index.html',page);

// Room reflects on this class and its no-arg constructor during App Startup.
// R8 full mode removed the constructor from build 102.
fs.appendFileSync(root+'proguard-rules.pro', `
-keep class androidx.work.impl.WorkDatabase { *; }
-keep class androidx.work.impl.WorkDatabase_Impl { *; }
`);
fs.appendFileSync(root+'build.gradle', `
android {
  buildTypes {
    release {
      proguardFiles file('proguard-rules.pro')
      if (project.hasProperty('kirishStandalone')) {
        applicationIdSuffix '.startup104'
        signingConfig signingConfigs.debug
      }
    }
  }
}
`);
