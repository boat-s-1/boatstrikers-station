# BS LIVE セットアップ

本番（Vercel）では、サイトがすでに使っている Supabase に保存します。管理画面は既存の `/admin` ログイン（`ADMIN_DASHBOARD_PASSWORD`）を使います。BS LIVE 専用パスワードは不要です。

## Vercel に必要な環境変数

1. 既存の管理画面パスワード（サイトで使用中なら追加不要）
   - `ADMIN_DASHBOARD_PASSWORD`

2. 既存の Supabase 変数（サイトで使用中なら追加不要）
   - `NEXT_PUBLIC_SUPABASE_URL` または `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`

初回アクセス時に、保存用バケツ `bs-live-private`（非公開）と `bs-live`（画像公開）を自動作成します。作成権限がない場合は、Supabase の Storage 画面で同じ名前のバケツを作ってください。

配信操作は `/admin` にログインしたあと `/admin/live` から行います。古い `/live/admin` は `/admin/live` へ移動します。

ローカル開発では Supabase がなくても `.data/bs-live` に保存します。
