    // Localized Play catalog. The purchase flow rechecks the offer before launch.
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

    // App-specific public licensing key, not the private Android upload key.
    private static final String PLAY_PUBLIC =
        "MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAwfvQrKhM6KV2cdNdZbqwCf/jYET2SB5oShxwrJpOR0RLWzYa9plcZ7sHTBRaxTNxHU8JGADbvkYMuaoVA10brz324sa0xV3LOlsQ30OMnH3ex3ukQyR6ZYrQKLN37VYRB3xu/Wp+vRa6lY5r1uYl0XTeS926fEIKbTlA8yXiy+fYYMeVgvotPFQcQOkkLz0QEuu9khoRblbHdxxnOouQAhGu/ScwuqKSqNBdgJOhjM4sFh6nsVQSDajFcnEJxsPqswXwaTn3A0oSBofNp/VsSDo/vkdu+nK7i/CxPPbhkSyeVKoFcGBuTYLYBsMHG7x6wDBt8YC0q+YAHCJrm4sV5wIDAQAB";

    private static boolean allowed(String id) {
        return id != null && id.matches("kirish_gold_(250|750|2000)");
    }

    // Verify the original signed receipt. Expose only a digest to the WebView.
    private String receipt(Purchase p) {
        try {
            if (p.getPurchaseState()!=Purchase.PurchaseState.PURCHASED ||
                !getContext().getPackageName().equals(p.getPackageName()) ||
                p.getProducts().size()!=1 || !allowed(p.getProducts().get(0)) ||
                p.getQuantity()<1 || p.getPurchaseToken().isEmpty()) return null;
            byte[] der = android.util.Base64.decode(PLAY_PUBLIC,0);
            java.security.Signature verifier = java.security.Signature.getInstance("SHA1withRSA");
            verifier.initVerify(java.security.KeyFactory.getInstance("RSA").generatePublic(
                new java.security.spec.X509EncodedKeySpec(der)));
            verifier.update(p.getOriginalJson().getBytes(java.nio.charset.StandardCharsets.UTF_8));
            if(!verifier.verify(android.util.Base64.decode(p.getSignature(),0))) return null;
            byte[] hash=java.security.MessageDigest.getInstance("SHA-256").digest(
                p.getPurchaseToken().getBytes(java.nio.charset.StandardCharsets.UTF_8));
            return android.util.Base64.encodeToString(hash, android.util.Base64.NO_WRAP);
        } catch(Exception invalid) { return null; }
    }

    private final AtomicBoolean processing = new AtomicBoolean();
    private Order activeOrder;
    @PluginMethod public void goldOrder(PluginCall call) {
        String action=call.getString("action","");
        if(!action.matches("buy|restore|consume") ||
           ("buy".equals(action) && !allowed(call.getString("id")))) {
            call.reject("Invalid operation"); return;
        }
        getActivity().runOnUiThread(()->{
            if(!processing.compareAndSet(false,true)){call.reject("busy");return;}
            activeOrder=new Order(call,action);
            activeOrder.start();
        });
    }
    @Override protected void handleOnDestroy(){
        if(activeOrder!=null)activeOrder.finish("retry");
        super.handleOnDestroy();
    }
    private final class Order implements BillingClientStateListener, PurchasesUpdatedListener {
        final Handler ui=new Handler(Looper.getMainLooper());
        final PluginCall call;
        final String action;
        BillingClient client;
        final JSObject response=new JSObject();
        final Runnable timeout=()->finish("retry");
        boolean closed;
        Order(PluginCall call,String action){this.call=call;this.action=action;}
        void start(){
            ui.postDelayed(timeout,30000);
            try {
                client=BillingClient.newBuilder(getContext()).setListener(this)
                    .enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build()).build();
                client.startConnection(this);
            } catch(RuntimeException e){finish("retry");}
        }
        void finish(String status){
            if(closed)return;
            closed=true;
            ui.removeCallbacks(timeout);
            if(client!=null)client.endConnection();
            activeOrder=null; processing.set(false);
            response.put("status",status); call.resolve(response);
        }
        public void onBillingServiceDisconnected(){ui.post(()->finish("retry"));}
        public void onBillingSetupFinished(BillingResult result){
            ui.post(()->{
                if(closed)return;
                if(result.getResponseCode()!=BillingClient.BillingResponseCode.OK){finish("retry");return;}
                if("buy".equals(action))launch(); else query();
            });
        }
        void launch(){
            String id=call.getString("id");
            QueryProductDetailsParams.Product item=QueryProductDetailsParams.Product.newBuilder()
                .setProductId(id).setProductType(BillingClient.ProductType.INAPP).build();
            client.queryProductDetailsAsync(QueryProductDetailsParams.newBuilder()
                .setProductList(java.util.Collections.singletonList(item)).build(), (result,details)->ui.post(()->{
                    if(closed)return;
                    if(result.getResponseCode()!=0 || details.getProductDetailsList().size()!=1){finish("unavailable");return;}
                    ProductDetails p=details.getProductDetailsList().get(0);
                    java.util.List<ProductDetails.OneTimePurchaseOfferDetails> offers=p.getOneTimePurchaseOfferDetailsList();
                    if(!id.equals(p.getProductId()) || offers==null || offers.size()!=1 ||
                       !offers.get(0).getFormattedPrice().equals(call.getString("price"))){finish("unavailable");return;}
                    String token=offers.get(0).getOfferToken();
                    BillingFlowParams.ProductDetailsParams.Builder params=BillingFlowParams.ProductDetailsParams.newBuilder().setProductDetails(p);
                    if(token!=null && !token.isEmpty())params.setOfferToken(token);
                    try {
                        ui.removeCallbacks(timeout);ui.postDelayed(timeout,180000);
                        BillingResult launch=client.launchBillingFlow(getActivity(),BillingFlowParams.newBuilder()
                           .setProductDetailsParamsList(java.util.Collections.singletonList(params.build())).build());
                        if(launch.getResponseCode()==BillingClient.BillingResponseCode.ITEM_ALREADY_OWNED)query();
                        else if(launch.getResponseCode()!=0)finish("retry");
                    }catch(RuntimeException e){finish("retry");}
                }));
        }
        public void onPurchasesUpdated(BillingResult result,java.util.List<Purchase> purchases){
            ui.post(()->{
                if(closed)return;
                if(result.getResponseCode()==BillingClient.BillingResponseCode.USER_CANCELED)finish("cancel");
                else if(result.getResponseCode()==0 || result.getResponseCode()==BillingClient.BillingResponseCode.ITEM_ALREADY_OWNED)query();
                else finish("retry");
            });
        }
        void query(){
            client.queryPurchasesAsync(QueryPurchasesParams.newBuilder().setProductType(BillingClient.ProductType.INAPP).build(),
                (result,list)->ui.post(()->{
                    if(closed)return;
                    if(result.getResponseCode()!=0){finish("retry");return;}
                    JSArray items=new JSArray();
                    boolean pending=false,invalid=false;
                    for(Purchase p:list){
                        if(p.getPurchaseState()==Purchase.PurchaseState.PENDING){pending=true;continue;}
                        String digest=receipt(p);
                        if(digest==null){invalid=true;continue;}
                        if("consume".equals(action)){
                            if(!digest.equals(call.getString("receipt")))continue;
                            client.consumeAsync(ConsumeParams.newBuilder().setPurchaseToken(p.getPurchaseToken()).build(),
                                (r,t)->ui.post(()->finish(r.getResponseCode()==0?"consumed":"retry")));
                            return;
                        }
                        JSObject item=new JSObject();
                        item.put("receipt",digest);item.put("id",p.getProducts().get(0));item.put("quantity",p.getQuantity());
                        items.put(item);
                    }
                    if("consume".equals(action)){finish("retry");return;}
                    response.put("items",items);
                    finish(invalid?"invalid":pending?"pending":items.length()>0?"paid":"empty");
                }));
        }
    }
