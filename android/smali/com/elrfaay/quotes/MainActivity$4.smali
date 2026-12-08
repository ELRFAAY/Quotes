.class Lcom/elrfaay/quotes/MainActivity$4;
.super Landroid/webkit/WebChromeClient;
.source "MainActivity.java"


# instance fields
.field final a:Lcom/elrfaay/quotes/MainActivity;


# direct methods
.method constructor <init>(Lcom/elrfaay/quotes/MainActivity;)V
    .locals 0

    invoke-direct {p0}, Landroid/webkit/WebChromeClient;-><init>()V

    iput-object p1, p0, Lcom/elrfaay/quotes/MainActivity$4;->a:Lcom/elrfaay/quotes/MainActivity;

    return-void
.end method


# virtual methods
.method public onShowFileChooser(Landroid/webkit/WebView;Landroid/webkit/ValueCallback;Landroid/webkit/WebChromeClient$FileChooserParams;)Z
    .locals 1

    invoke-virtual {p3}, Landroid/webkit/WebChromeClient$FileChooserParams;->createIntent()Landroid/content/Intent;

    move-result-object v0

    iget-object p1, p0, Lcom/elrfaay/quotes/MainActivity$4;->a:Lcom/elrfaay/quotes/MainActivity;

    invoke-virtual {p1, p2, v0}, Lcom/elrfaay/quotes/MainActivity;->chooseFile(Landroid/webkit/ValueCallback;Landroid/content/Intent;)Z

    move-result v0

    return v0
.end method
