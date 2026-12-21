package com.canart.kirish;

import android.app.Activity;
import android.os.Handler;
import android.os.Looper;
import com.getcapacitor.*;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.gms.ads.*;
import com.google.android.gms.ads.rewarded.*;
import java.util.concurrent.atomic.AtomicBoolean;

@CapacitorPlugin(name="RewardArrow")
public class RewardArrow extends Plugin {
    private final AtomicBoolean busy = new AtomicBoolean();
    private static final String DEMO = "ca-app-pub-3940256099942544/5224354917";

    @PluginMethod
    public void play(PluginCall call) {
        if (!busy.compareAndSet(false, true)) { call.reject("busy"); return; }
        Activity activity = getActivity();
        Handler ui = new Handler(Looper.getMainLooper());
        class Attempt {
            boolean earned, finished, showing;
            void finish() {
                if (finished) return;
                finished = true;
                busy.set(false);
                JSObject result = new JSObject();
                result.put("earned", earned);
                call.resolve(result);
            }
            void load() {
                if (finished) return;
                RewardedAd.load(activity, DEMO, new AdRequest.Builder().build(), new RewardedAdLoadCallback(){
                    @Override public void onAdFailedToLoad(LoadAdError error) { finish(); }
                    @Override public void onAdLoaded(RewardedAd ad) {
                        if (finished) return;
                        if (activity.isFinishing() || activity.isDestroyed() || !activity.hasWindowFocus()) { finish(); return; }
                        showing = true;
                        ad.setFullScreenContentCallback(new FullScreenContentCallback(){
                            @Override public void onAdDismissedFullScreenContent(){ finish(); }
                            @Override public void onAdFailedToShowFullScreenContent(AdError error){ finish(); }
                        });
                        try { ad.show(activity, item -> earned = true); }
                        catch (RuntimeException e) { finish(); }
                    }
                });
            }
        }
        Attempt attempt = new Attempt();
        ui.post(() -> {
            ui.postDelayed(() -> { if (!attempt.showing) attempt.finish(); }, 15000);
            try {
                MobileAds.setRequestConfiguration(new RequestConfiguration.Builder()
                    .setAgeRestrictedTreatment(AgeRestrictedTreatment.CHILD)
                    .setMaxAdContentRating(RequestConfiguration.MAX_AD_CONTENT_RATING_G).build());
                MobileAds.initialize(activity, status -> ui.post(attempt::load));
            } catch (RuntimeException e) { attempt.finish(); }
        });
    }
}
