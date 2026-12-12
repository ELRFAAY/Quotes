.class Lcom/elrfaay/quotes/MainActivity$1;
.super Ljava/lang/Object;
.source "MainActivity.java"

# interfaces
.implements Ljava/lang/Runnable;


# annotations
.annotation system Ldalvik/annotation/EnclosingMethod;
    value = Lcom/elrfaay/quotes/MainActivity;->save(Ljava/lang/String;Ljava/lang/String;)V
.end annotation

.annotation system Ldalvik/annotation/InnerClass;
    accessFlags = 0x0
    name = null
.end annotation


# instance fields
.field final synthetic this$0:Lcom/elrfaay/quotes/MainActivity;

.field final synthetic val$data:Ljava/lang/String;

.field final synthetic val$name:Ljava/lang/String;


# direct methods
.method constructor <init>(Lcom/elrfaay/quotes/MainActivity;Ljava/lang/String;Ljava/lang/String;)V
    .locals 0
    .annotation system Ldalvik/annotation/Signature;
        value = {
            "()V"
        }
    .end annotation

    .prologue
    .line 32
    iput-object p1, p0, Lcom/elrfaay/quotes/MainActivity$1;->this$0:Lcom/elrfaay/quotes/MainActivity;

    iput-object p2, p0, Lcom/elrfaay/quotes/MainActivity$1;->val$data:Ljava/lang/String;

    iput-object p3, p0, Lcom/elrfaay/quotes/MainActivity$1;->val$name:Ljava/lang/String;

    invoke-direct {p0}, Ljava/lang/Object;-><init>()V

    return-void
.end method


# virtual methods
.method public run()V
    .locals 3

    .prologue
    .line 33
    iget-object v0, p0, Lcom/elrfaay/quotes/MainActivity$1;->this$0:Lcom/elrfaay/quotes/MainActivity;

    iget-object v1, p0, Lcom/elrfaay/quotes/MainActivity$1;->val$data:Ljava/lang/String;

    const/4 v2, 0x0

    invoke-static {v1, v2}, Landroid/util/Base64;->decode(Ljava/lang/String;I)[B

    move-result-object v1

    invoke-static {v0, v1}, Lcom/elrfaay/quotes/MainActivity;->access$002(Lcom/elrfaay/quotes/MainActivity;[B)[B

    .line 34
    new-instance v0, Landroid/content/Intent;

    const-string v1, "android.intent.action.CREATE_DOCUMENT"

    invoke-direct {v0, v1}, Landroid/content/Intent;-><init>(Ljava/lang/String;)V

    .line 35
    const-string v1, "android.intent.category.OPENABLE"

    invoke-virtual {v0, v1}, Landroid/content/Intent;->addCategory(Ljava/lang/String;)Landroid/content/Intent;

    .line 36
    iget-object v1, p0, Lcom/elrfaay/quotes/MainActivity$1;->val$name:Ljava/lang/String;

    const-string v2, ".docx"

    invoke-virtual {v1, v2}, Ljava/lang/String;->endsWith(Ljava/lang/String;)Z

    move-result v1

    if-eqz v1, :mime_notdocx

    const-string v1, "application/vnd.openxmlformats-officedocument.wordprocessingml.document"

    goto :mime_set

    :mime_notdocx
    iget-object v1, p0, Lcom/elrfaay/quotes/MainActivity$1;->val$name:Ljava/lang/String;

    const-string v2, ".xlsx"

    invoke-virtual {v1, v2}, Ljava/lang/String;->endsWith(Ljava/lang/String;)Z

    move-result v1

    if-eqz v1, :mime_pdf

    const-string v1, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"

    goto :mime_set

    :mime_pdf
    const-string v1, "application/pdf"

    :mime_set
    invoke-virtual {v0, v1}, Landroid/content/Intent;->setType(Ljava/lang/String;)Landroid/content/Intent;

    .line 37
    const-string v1, "android.intent.extra.TITLE"

    iget-object v2, p0, Lcom/elrfaay/quotes/MainActivity$1;->val$name:Ljava/lang/String;

    invoke-virtual {v0, v1, v2}, Landroid/content/Intent;->putExtra(Ljava/lang/String;Ljava/lang/String;)Landroid/content/Intent;

    .line 38
    :try_start_0
    iget-object v1, p0, Lcom/elrfaay/quotes/MainActivity$1;->this$0:Lcom/elrfaay/quotes/MainActivity;

    const/4 v2, 0x1

    invoke-virtual {v1, v0, v2}, Lcom/elrfaay/quotes/MainActivity;->startActivityForResult(Landroid/content/Intent;I)V
    :try_end_0
    .catch Ljava/lang/Exception; {:try_start_0 .. :try_end_0} :catch_0

    .line 39
    :goto_0
    return-void

    .line 38
    :catch_0
    move-exception v0

    iget-object v0, p0, Lcom/elrfaay/quotes/MainActivity$1;->this$0:Lcom/elrfaay/quotes/MainActivity;

    const-string v1, "\u0645\u0634 \u0642\u0627\u062f\u0631 \u0623\u0641\u062a\u062d \u0634\u0627\u0634\u0629 \u0627\u0644\u062d\u0641\u0638"

    invoke-static {v0, v1}, Lcom/elrfaay/quotes/MainActivity;->access$100(Lcom/elrfaay/quotes/MainActivity;Ljava/lang/String;)V

    goto :goto_0
.end method
