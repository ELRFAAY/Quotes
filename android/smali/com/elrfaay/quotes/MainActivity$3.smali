.class Lcom/elrfaay/quotes/MainActivity$3;
.super Ljava/lang/Object;
.source "MainActivity.java"

# interfaces
.implements Landroid/content/DialogInterface$OnClickListener;


# annotations
.annotation system Ldalvik/annotation/EnclosingMethod;
    value = Lcom/elrfaay/quotes/MainActivity;->onActivityResult(IILandroid/content/Intent;)V
.end annotation

.annotation system Ldalvik/annotation/InnerClass;
    accessFlags = 0x0
    name = null
.end annotation


# instance fields
.field final synthetic this$0:Lcom/elrfaay/quotes/MainActivity;

.field final synthetic val$uri:Landroid/net/Uri;


# direct methods
.method constructor <init>(Lcom/elrfaay/quotes/MainActivity;Landroid/net/Uri;)V
    .locals 0
    .annotation system Ldalvik/annotation/Signature;
        value = {
            "()V"
        }
    .end annotation

    .prologue
    .line 51
    iput-object p1, p0, Lcom/elrfaay/quotes/MainActivity$3;->this$0:Lcom/elrfaay/quotes/MainActivity;

    iput-object p2, p0, Lcom/elrfaay/quotes/MainActivity$3;->val$uri:Landroid/net/Uri;

    invoke-direct {p0}, Ljava/lang/Object;-><init>()V

    return-void
.end method


# virtual methods
.method public onClick(Landroid/content/DialogInterface;I)V
    .locals 3

    .prologue
    .line 52
    iget-object v0, p0, Lcom/elrfaay/quotes/MainActivity$3;->this$0:Lcom/elrfaay/quotes/MainActivity;

    const-string v1, "android.intent.action.SEND"

    iget-object v2, p0, Lcom/elrfaay/quotes/MainActivity$3;->val$uri:Landroid/net/Uri;

    invoke-static {v0, v1, v2}, Lcom/elrfaay/quotes/MainActivity;->access$200(Lcom/elrfaay/quotes/MainActivity;Ljava/lang/String;Landroid/net/Uri;)V

    return-void
.end method
