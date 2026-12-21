    // Read-only price lookup. No purchase flow in the preview APK.
    @PluginMethod
    public void catalog(PluginCall call) {
        JSArray ids = call.getArray("ids");
        if (ids == null || ids.length()!=3) { call.reject("catalog"); return; }
        java.util.List<QueryProductDetailsParams.Product> products = new java.util.ArrayList<>();
        for(int i=0;i<ids.length();i++){
            String id = ids.optString(i);
            if(!id.matches("kirish_gold_(250|750|2000)")){ call.reject("unknown"); return; }
            products.add(QueryProductDetailsParams.Product.newBuilder().setProductId(id)
                .setProductType(BillingClient.ProductType.INAPP).build());
        }
        BillingClient client = BillingClient.newBuilder(getContext())
            .setListener((result, purchases) -> {})
            .enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build())
            .build();
        Handler ui = new Handler(Looper.getMainLooper());
        AtomicBoolean done = new AtomicBoolean();
        class Session implements BillingClientStateListener {
            void close(JSObject prices){
                if(!done.compareAndSet(false,true))return;
                client.endConnection();
                JSObject response = new JSObject();
                response.put("prices",prices);call.resolve(response);
            }
            public void onBillingServiceDisconnected(){close(new JSObject());}
            public void onBillingSetupFinished(BillingResult result){
                if(done.get())return;
                if(result.getResponseCode()!=BillingClient.BillingResponseCode.OK){close(new JSObject());return;}
                client.queryProductDetailsAsync(QueryProductDetailsParams.newBuilder().setProductList(products).build(),
                    (bill, details) -> {
                        JSObject prices=new JSObject();
                        if(bill.getResponseCode()==BillingClient.BillingResponseCode.OK){
                            for(ProductDetails p : details.getProductDetailsList()){
                                java.util.List<ProductDetails.OneTimePurchaseOfferDetails> offers=p.getOneTimePurchaseOfferDetailsList();
                                if(offers!=null && offers.size()==1)
                                    prices.put(p.getProductId(),offers.get(0).getFormattedPrice());
                            }
                        }
                        close(prices);
                    });
            }
        }
        Session session = new Session();
        ui.postDelayed(()->session.close(new JSObject()),12000);
        client.startConnection(session);
    }
