# BS LIVE セットアップ

本番（Vercel）では、サイトがすでに使っている Supabase に保存します。

## Vercel に入れる環境変数

1. `BS_LIVE_ADMIN_PASSWORD`  
   `/live/admin` のログインパスワードです。長いランダム文字列にしてください。コードには書きません。

2. 既存の Supabase 変数（サイトで使用中なら追加不要）
   - `NEXT_PUBLIC_SUPABASE_URL` または `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`

初回アクセス時に、保存用バケツ `bs-live-private`（非公開）と `bs-live`（画像公開）を自動作成します。作成権限がない場合は、Supabase の Storage 画面で同じ名前のバケツを作ってください。

ローカル開発では Supabase がなくても `.data/bs-live` に保存します。
