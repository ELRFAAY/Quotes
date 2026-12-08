.class public Lcom/elrfaay/quotes/MainActivity;
.super Landroid/app/Activity;
.source "MainActivity.java"


# static fields
.field private static final DOCX:Ljava/lang/String; = "application/pdf"


# instance fields
.field private filecb:Landroid/webkit/ValueCallback;

.field private pending:[B


# direct methods
.method public constructor <init>()V
    .locals 0

    .prologue
    .line 16
    invoke-direct {p0}, Landroid/app/Activity;-><init>()V

    return-void
.end method

.method static synthetic access$002(Lcom/elrfaay/quotes/MainActivity;[B)[B
    .locals 0

    .prologue
    .line 16
    iput-object p1, p0, Lcom/elrfaay/quotes/MainActivity;->pending:[B

    return-object p1
.end method

.method static synthetic access$100(Lcom/elrfaay/quotes/MainActivity;Ljava/lang/String;)V
    .locals 0

    .prologue
    .line 16
    invoke-direct {p0, p1}, Lcom/elrfaay/quotes/MainActivity;->toast(Ljava/lang/String;)V

    return-void
.end method

.method static synthetic access$200(Lcom/elrfaay/quotes/MainActivity;Ljava/lang/String;Landroid/net/Uri;)V
    .locals 0

    .prologue
    .line 16
    invoke-direct {p0, p1, p2}, Lcom/elrfaay/quotes/MainActivity;->send(Ljava/lang/String;Landroid/net/Uri;)V

    return-void
.end method

.method private send(Ljava/lang/String;Landroid/net/Uri;)V
    .locals 3

    .prologue
    invoke-virtual {p0}, Lcom/elrfaay/quotes/MainActivity;->getContentResolver()Landroid/content/ContentResolver;

    move-result-object v1

    invoke-virtual {v1, p2}, Landroid/content/ContentResolver;->getType(Landroid/net/Uri;)Ljava/lang/String;

    move-result-object v2

    if-nez v2, :mime_ok

    const-string v2, "application/pdf"

    :mime_ok
    .line 61
    new-instance v0, Landroid/content/Intent;

    invoke-direct {v0, p1}, Landroid/content/Intent;-><init>(Ljava/lang/String;)V

    .line 62
    const-string v1, "android.intent.action.SEND"

    invoke-virtual {v1, p1}, Ljava/lang/String;->equals(Ljava/lang/Object;)Z

    move-result v1

    if-eqz v1, :cond_0

    move-object v1, v2

    invoke-virtual {v0, v1}, Landroid/content/Intent;->setType(Ljava/lang/String;)Landroid/content/Intent;

    const-string v1, "android.intent.extra.STREAM"

    invoke-virtual {v0, v1, p2}, Landroid/content/Intent;->putExtra(Ljava/lang/String;Landroid/os/Parcelable;)Landroid/content/Intent;

    .line 64
    :goto_0
    const/4 v1, 0x1

    invoke-virtual {v0, v1}, Landroid/content/Intent;->addFlags(I)Landroid/content/Intent;

    .line 65
    const/4 v1, 0x0

    :try_start_0
    invoke-static {v0, v1}, Landroid/content/Intent;->createChooser(Landroid/content/Intent;Ljava/lang/CharSequence;)Landroid/content/Intent;

    move-result-object v0

    invoke-virtual {p0, v0}, Lcom/elrfaay/quotes/MainActivity;->startActivity(Landroid/content/Intent;)V
    :try_end_0
    .catch Ljava/lang/Exception; {:try_start_0 .. :try_end_0} :catch_0

    .line 66
    :goto_1
    return-void

    .line 63
    :cond_0
    move-object v1, v2

    invoke-virtual {v0, p2, v1}, Landroid/content/Intent;->setDataAndType(Landroid/net/Uri;Ljava/lang/String;)Landroid/content/Intent;

    goto :goto_0

    .line 65
    :catch_0
    move-exception v0

    const-string v0, "\u0645\u0641\u064a\u0634 \u062a\u0637\u0628\u064a\u0642 \u064a\u0641\u062a\u062d \u0627\u0644\u0645\u0644\u0641"

    invoke-direct {p0, v0}, Lcom/elrfaay/quotes/MainActivity;->toast(Ljava/lang/String;)V

    goto :goto_1
.end method

.method private toast(Ljava/lang/String;)V
    .locals 1

    .prologue
    .line 68
    const/4 v0, 0x1

    invoke-static {p0, p1, v0}, Landroid/widget/Toast;->makeText(Landroid/content/Context;Ljava/lang/CharSequence;I)Landroid/widget/Toast;

    move-result-object v0

    invoke-virtual {v0}, Landroid/widget/Toast;->show()V

    return-void
.end method


# virtual methods
.method protected onActivityResult(IILandroid/content/Intent;)V
    .locals 4

    .prologue
    const/4 v0, 0x2

    if-ne p1, v0, :fc_next

    iget-object v0, p0, Lcom/elrfaay/quotes/MainActivity;->filecb:Landroid/webkit/ValueCallback;

    if-eqz v0, :fc_end

    invoke-static {p2, p3}, Landroid/webkit/WebChromeClient$FileChooserParams;->parseResult(ILandroid/content/Intent;)[Landroid/net/Uri;

    move-result-object v1

    invoke-interface {v0, v1}, Landroid/webkit/ValueCallback;->onReceiveValue(Ljava/lang/Object;)V

    const/4 v0, 0x0

    iput-object v0, p0, Lcom/elrfaay/quotes/MainActivity;->filecb:Landroid/webkit/ValueCallback;

    :fc_end
    return-void

    :fc_next
    .line 43
    const/4 v0, 0x1

    if-ne p1, v0, :cond_0

    const/4 v0, -0x1

    if-ne p2, v0, :cond_0

    if-eqz p3, :cond_0

    iget-object v0, p0, Lcom/elrfaay/quotes/MainActivity;->pending:[B

    if-nez v0, :cond_1

    .line 58
    :cond_0
    :goto_0
    return-void

    .line 44
    :cond_1
    invoke-virtual {p3}, Landroid/content/Intent;->getData()Landroid/net/Uri;

    move-result-object v0

    .line 46
    :try_start_0
    invoke-virtual {p0}, Lcom/elrfaay/quotes/MainActivity;->getContentResolver()Landroid/content/ContentResolver;

    move-result-object v1

    invoke-virtual {v1, v0}, Landroid/content/ContentResolver;->openOutputStream(Landroid/net/Uri;)Ljava/io/OutputStream;

    move-result-object v1

    .line 47
    iget-object v2, p0, Lcom/elrfaay/quotes/MainActivity;->pending:[B

    invoke-virtual {v1, v2}, Ljava/io/OutputStream;->write([B)V

    .line 48
    invoke-virtual {v1}, Ljava/io/OutputStream;->close()V
    :try_end_0
    .catch Ljava/lang/Exception; {:try_start_0 .. :try_end_0} :catch_0

    .line 50
    new-instance v1, Landroid/app/AlertDialog$Builder;

    invoke-direct {v1, p0}, Landroid/app/AlertDialog$Builder;-><init>(Landroid/content/Context;)V

    const-string v2, "\u0627\u062a\u062d\u0641\u0638 \u0627\u0644\u0645\u0644\u0641"

    invoke-virtual {v1, v2}, Landroid/app/AlertDialog$Builder;->setMessage(Ljava/lang/CharSequence;)Landroid/app/AlertDialog$Builder;

    move-result-object v1

    const-string v2, "\u0645\u0634\u0627\u0631\u0643\u0629"

    new-instance v3, Lcom/elrfaay/quotes/MainActivity$3;

    invoke-direct {v3, p0, v0}, Lcom/elrfaay/quotes/MainActivity$3;-><init>(Lcom/elrfaay/quotes/MainActivity;Landroid/net/Uri;)V

    .line 51
    invoke-virtual {v1, v2, v3}, Landroid/app/AlertDialog$Builder;->setPositiveButton(Ljava/lang/CharSequence;Landroid/content/DialogInterface$OnClickListener;)Landroid/app/AlertDialog$Builder;

    move-result-object v1

    const-string v2, "\u0641\u062a\u062d"

    new-instance v3, Lcom/elrfaay/quotes/MainActivity$2;

    invoke-direct {v3, p0, v0}, Lcom/elrfaay/quotes/MainActivity$2;-><init>(Lcom/elrfaay/quotes/MainActivity;Landroid/net/Uri;)V

    .line 54
    invoke-virtual {v1, v2, v3}, Landroid/app/AlertDialog$Builder;->setNeutralButton(Ljava/lang/CharSequence;Landroid/content/DialogInterface$OnClickListener;)Landroid/app/AlertDialog$Builder;

    move-result-object v0

    const-string v1, "\u062a\u0645\u0627\u0645"

    const/4 v2, 0x0

    .line 57
    invoke-virtual {v0, v1, v2}, Landroid/app/AlertDialog$Builder;->setNegativeButton(Ljava/lang/CharSequence;Landroid/content/DialogInterface$OnClickListener;)Landroid/app/AlertDialog$Builder;

    move-result-object v0

    invoke-virtual {v0}, Landroid/app/AlertDialog$Builder;->show()Landroid/app/AlertDialog;

    goto :goto_0

    .line 49
    :catch_0
    move-exception v0

    const-string v0, "\u0627\u0644\u062d\u0641\u0638 \u0641\u0634\u0644\u060c \u062c\u0631\u0628 \u062a\u0627\u0646\u064a"

    invoke-direct {p0, v0}, Lcom/elrfaay/quotes/MainActivity;->toast(Ljava/lang/String;)V

    goto :goto_0
.end method

.method protected onCreate(Landroid/os/Bundle;)V
    .locals 3

    .prologue
    const/4 v2, 0x1

    .line 21
    invoke-super {p0, p1}, Landroid/app/Activity;->onCreate(Landroid/os/Bundle;)V

    .line 22
    new-instance v0, Landroid/webkit/WebView;

    invoke-direct {v0, p0}, Landroid/webkit/WebView;-><init>(Landroid/content/Context;)V

    .line 23
    invoke-virtual {v0}, Landroid/webkit/WebView;->getSettings()Landroid/webkit/WebSettings;

    move-result-object v1

    invoke-virtual {v1, v2}, Landroid/webkit/WebSettings;->setJavaScriptEnabled(Z)V

    .line 24
    invoke-virtual {v0}, Landroid/webkit/WebView;->getSettings()Landroid/webkit/WebSettings;

    move-result-object v1

    invoke-virtual {v1, v2}, Landroid/webkit/WebSettings;->setDomStorageEnabled(Z)V

    .line 25
    new-instance v1, Lcom/elrfaay/quotes/MainActivity$4;

    invoke-direct {v1, p0}, Lcom/elrfaay/quotes/MainActivity$4;-><init>(Lcom/elrfaay/quotes/MainActivity;)V

    invoke-virtual {v0, v1}, Landroid/webkit/WebView;->setWebChromeClient(Landroid/webkit/WebChromeClient;)V

    .line 26
    const-string v1, "Android"

    invoke-virtual {v0, p0, v1}, Landroid/webkit/WebView;->addJavascriptInterface(Ljava/lang/Object;Ljava/lang/String;)V

    .line 27
    const-string v1, "file:///android_asset/index.html"

    invoke-virtual {v0, v1}, Landroid/webkit/WebView;->loadUrl(Ljava/lang/String;)V

    .line 28
    invoke-virtual {p0, v0}, Lcom/elrfaay/quotes/MainActivity;->setContentView(Landroid/view/View;)V

    .line 29
    return-void
.end method

.method public save(Ljava/lang/String;Ljava/lang/String;)V
    .locals 1
    .annotation runtime Landroid/webkit/JavascriptInterface;
    .end annotation

    .prologue
    .line 32
    new-instance v0, Lcom/elrfaay/quotes/MainActivity$1;

    invoke-direct {v0, p0, p2, p1}, Lcom/elrfaay/quotes/MainActivity$1;-><init>(Lcom/elrfaay/quotes/MainActivity;Ljava/lang/String;Ljava/lang/String;)V

    invoke-virtual {p0, v0}, Lcom/elrfaay/quotes/MainActivity;->runOnUiThread(Ljava/lang/Runnable;)V

    .line 40
    return-void
.end method


.method public chooseFile(Landroid/webkit/ValueCallback;Landroid/content/Intent;)Z
    .locals 3

    iget-object v0, p0, Lcom/elrfaay/quotes/MainActivity;->filecb:Landroid/webkit/ValueCallback;

    const/4 v1, 0x0

    if-eqz v0, :fc_set

    invoke-interface {v0, v1}, Landroid/webkit/ValueCallback;->onReceiveValue(Ljava/lang/Object;)V

    :fc_set
    iput-object p1, p0, Lcom/elrfaay/quotes/MainActivity;->filecb:Landroid/webkit/ValueCallback;

    const/4 v0, 0x2

    :try_start_0
    invoke-virtual {p0, p2, v0}, Lcom/elrfaay/quotes/MainActivity;->startActivityForResult(Landroid/content/Intent;I)V
    :try_end_0
    .catch Ljava/lang/Exception; {:try_start_0 .. :try_end_0} :catch_0

    const/4 v0, 0x1

    return v0

    :catch_0
    move-exception v0

    iput-object v1, p0, Lcom/elrfaay/quotes/MainActivity;->filecb:Landroid/webkit/ValueCallback;

    invoke-interface {p1, v1}, Landroid/webkit/ValueCallback;->onReceiveValue(Ljava/lang/Object;)V

    return v1
.end method
