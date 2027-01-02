export const groups = {
  "today": "今日の運営",
  "posts": "投稿・コンテンツ",
  "media": "SNS・メディア制作",
  "live": "LIVE・サイト運営",
  "members": "会員・コミュニティ",
  "tech": "技術・データ管理",
  "research": "研究・検証"
};
export const routes = [
  {
    "path": "/admin",
    "title": "運営ダッシュボード",
    "description": "運営ダッシュボード。今日の状況、要対応、通知、ショートカット、既存全機能。",
    "area": "today",
    "access": "認証・実動作未確認",
    "href": "/admin",
    "parentSelection": false
  },
  {
    "path": "/admin/live",
    "title": "BS LIVE",
    "description": "一果・キイナ・初音の配信開始、投稿、コメント管理",
    "area": "live",
    "access": "既存認証・配信機能を維持",
    "href": "/admin/live",
    "parentSelection": false
  },
  {
    "path": "/admin/blog",
    "title": "BS NEWS・みなも学園 投稿管理",
    "description": "本番NEWS・漫画の投稿管理。自動登録公開待ち、記事一覧、状態・著者・カテゴリ・更新日、新規記事への入口。",
    "area": "posts",
    "access": "認証・実動作未確認",
    "href": "/admin/blog",
    "parentSelection": false
  },
  {
    "path": "/admin/blog/new",
    "title": "記事の新規作成",
    "description": "共通記事エディタによる新規作成。",
    "area": "posts",
    "access": "認証・実動作未確認",
    "href": "/admin/blog/new",
    "parentSelection": false
  },
  {
    "path": "/admin/blog/posts/[id]",
    "title": "記事編集",
    "description": "既存記事の編集。原稿・公開版と編集版を管理。",
    "area": "posts",
    "access": "認証・実動作未確認",
    "href": "/admin/blog",
    "parentSelection": true
  },
  {
    "path": "/admin/blog/posts/[id]/preview",
    "title": "完成品確認・公開",
    "description": "非公開完成品プレビュー。条件成立済み自動登録NEWS・漫画の即時公開ボタン。",
    "area": "posts",
    "access": "認証・実動作未確認",
    "href": "/admin/blog",
    "parentSelection": true
  },
  {
    "path": "/admin/hatsune-news/editor",
    "title": "初音NEWS 記事一覧",
    "description": "初音NEWS旧記事一覧・編集入口。",
    "area": "posts",
    "access": "認証・実動作未確認",
    "href": "/admin/hatsune-news/editor",
    "parentSelection": false
  },
  {
    "path": "/admin/hatsune-news/editor/[id]",
    "title": "初音NEWS 記事編集",
    "description": "初音NEWS本文・見出し画像・記事内写真・出典・公開設定の編集。",
    "area": "posts",
    "access": "認証・実動作未確認",
    "href": "/admin/hatsune-news/editor",
    "parentSelection": true
  },
  {
    "path": "/admin/hatsune-news-status",
    "title": "初音NEWS 自動更新状況",
    "description": "旧初音NEWS自動更新状況・実行履歴。",
    "area": "posts",
    "access": "認証・実動作未確認",
    "href": "/admin/hatsune-news-status",
    "parentSelection": false
  },
  {
    "path": "/admin/newspaper",
    "title": "新聞・画像作成",
    "description": "一果・初音・キイナ・12R特別紙を作成。",
    "area": "posts",
    "access": "認証・実動作未確認",
    "href": "/admin/newspaper",
    "parentSelection": false
  },
  {
    "path": "/admin/ichika-news",
    "title": "一果新聞プロンプト",
    "description": "前日版・直前版と一果ちゃんの表情・ポーズを選んで新聞プロンプトを作成。",
    "area": "posts",
    "access": "認証・実動作未確認",
    "href": "/admin/ichika-news",
    "parentSelection": false
  },
  {
    "path": "/admin/kiina-news",
    "title": "キイナ新聞プロンプト",
    "description": "穴狙い新聞をAI自動取得・手動編集・表情/ポーズ指定で作成。",
    "area": "posts",
    "access": "認証・実動作未確認",
    "href": "/admin/kiina-news",
    "parentSelection": false
  },
  {
    "path": "/admin/hatsune-news",
    "title": "初音新聞プロンプト",
    "description": "女子戦新聞をAI自動取得・手動編集・表情/ポーズ指定で作成。",
    "area": "posts",
    "access": "認証・実動作未確認",
    "href": "/admin/hatsune-news",
    "parentSelection": false
  },
  {
    "path": "/bsc2/admin/newspaper/ichika/zenjitsu",
    "title": "一果・前日新聞 詳細制作",
    "description": "一果前日新聞のレース諸情報、本命候補、展開評価、総合評価、画像設定。",
    "area": "posts",
    "access": "認証・実動作未確認",
    "href": "/bsc2/admin/newspaper/ichika/zenjitsu",
    "parentSelection": false
  },
  {
    "path": "/admin/ichika-books",
    "title": "一果センセー・研究書管理",
    "description": "一果センセー・インツヨ名鑑・DATA LABの新刊作成・画像登録・文章解説・公開管理。",
    "area": "posts",
    "access": "認証・実動作未確認",
    "href": "/admin/ichika-books",
    "parentSelection": false
  },
  {
    "path": "/admin/magazine",
    "title": "Web雑誌管理",
    "description": "入力だけで雑誌レイアウトを作成。",
    "area": "posts",
    "access": "認証・実動作未確認",
    "href": "/admin/magazine",
    "parentSelection": false
  },
  {
    "path": "/admin/seminar-magazines",
    "title": "攻略マガジン管理",
    "description": "月・水・金の週刊3誌を画像登録・予約公開。",
    "area": "posts",
    "access": "認証・実動作未確認",
    "href": "/admin/seminar-magazines",
    "parentSelection": false
  },
  {
    "path": "/admin/editorial",
    "title": "AI編集部",
    "description": "Geminiが集めたニュース候補を採用・不採用に仕分け。",
    "area": "media",
    "access": "認証・実動作未確認",
    "href": "/admin/editorial",
    "parentSelection": false
  },
  {
    "path": "/admin/editorial/daily/hatsune",
    "title": "初音NEWS 日次まとめ",
    "description": "採用候補を選択して1日の初音NEWSをまとめて作成。",
    "area": "media",
    "access": "認証・実動作未確認",
    "href": "/admin/editorial/daily/hatsune",
    "parentSelection": false
  },
  {
    "path": "/admin/editorial/media",
    "title": "MEDIA AI編集",
    "description": "公式YouTube紹介用の短見出し・紹介・見どころ・編集部メモをAI制作。",
    "area": "media",
    "access": "認証・実動作未確認",
    "href": "/admin/editorial/media",
    "parentSelection": false
  },
  {
    "path": "/admin/editorial/produce/[id]",
    "title": "採用記事から素材制作",
    "description": "採用済みニュースから制作素材作成。初音NEWS編集への受渡し。",
    "area": "media",
    "access": "認証・実動作未確認",
    "href": "/admin/editorial",
    "parentSelection": true
  },
  {
    "path": "/admin/editorial/x",
    "title": "X投稿候補・採用管理",
    "description": "検証済みX投稿案の一覧、採用・不採用・下書き状態管理。",
    "area": "media",
    "access": "認証・実動作未確認",
    "href": "/admin/editorial/x",
    "parentSelection": false
  },
  {
    "path": "/admin/data-lab-social",
    "title": "DATA LAB SNS",
    "description": "昨日の結果をX・ショート台本・9:16画像へ自動変換。",
    "area": "media",
    "access": "認証・実動作未確認",
    "href": "/admin/data-lab-social",
    "parentSelection": false
  },
  {
    "path": "/admin/news-shorts",
    "title": "今日のBOAT NEWS 3",
    "description": "検証済みNEWS上位3件から短尺ナレーション・字幕・SNS文を制作、状態管理。",
    "area": "media",
    "access": "認証・実動作未確認",
    "href": "/admin/news-shorts",
    "parentSelection": false
  },
  {
    "path": "/admin/shorts",
    "title": "ショート動画生成",
    "description": "前日予想などから台本・投稿素材を作成。",
    "area": "media",
    "access": "認証・実動作未確認",
    "href": "/admin/shorts",
    "parentSelection": false
  },
  {
    "path": "/admin/x-night-posts",
    "title": "今夜のX投稿候補",
    "description": "22:35生成の一果・初音・キイナ・公式・TOP5をコピーして投稿。",
    "area": "media",
    "access": "認証・実動作未確認",
    "href": "/admin/x-night-posts",
    "parentSelection": false
  },
  {
    "path": "/admin/hatsune-news/video",
    "title": "初音ヴィーナスNEWS制作",
    "description": "今日のショート・週間ヴィーナスNEWSの素材を作成。",
    "area": "media",
    "access": "認証・実動作未確認",
    "href": "/admin/hatsune-news/video",
    "parentSelection": false
  },
  {
    "path": "/admin/ai-candidates",
    "title": "AI今日の候補",
    "description": "一果・初音・キイナの候補からホーム・SNS使用レースを選択。",
    "area": "media",
    "access": "認証・実動作未確認",
    "href": "/admin/ai-candidates",
    "parentSelection": false
  },
  {
    "path": "/admin/realtime",
    "title": "リアルタイム更新",
    "description": "トップ・出走表・キャラページの速報を一括更新。",
    "area": "live",
    "access": "認証・実動作未確認",
    "href": "/admin/realtime",
    "parentSelection": false
  },
  {
    "path": "/admin/schedule",
    "title": "番組表・今日の予定",
    "description": "週間番組表と今日の予定を更新。",
    "area": "live",
    "access": "認証・実動作未確認",
    "href": "/admin/schedule",
    "parentSelection": false
  },
  {
    "path": "/admin/ticker",
    "title": "速報テロップ",
    "description": "トップに流す最新情報を編集。",
    "area": "live",
    "access": "認証・実動作未確認",
    "href": "/admin/ticker",
    "parentSelection": false
  },
  {
    "path": "/admin/note",
    "title": "note特集管理",
    "description": "トップに掲載するnote特集を管理。",
    "area": "live",
    "access": "認証・実動作未確認",
    "href": "/admin/note",
    "parentSelection": false
  },
  {
    "path": "/admin/radio-blog",
    "title": "ラジオブログ",
    "description": "放送ブログの記事作成・更新。",
    "area": "live",
    "access": "認証・実動作未確認",
    "href": "/admin/radio-blog",
    "parentSelection": false
  },
  {
    "path": "/admin/members",
    "title": "会員管理",
    "description": "登録会員・β会員・メール確認・LINE連携を確認。",
    "area": "members",
    "access": "認証・実動作未確認",
    "href": "/admin/members",
    "parentSelection": false
  },
  {
    "path": "/members/admin/usage",
    "title": "会員のAI利用状況",
    "description": "会員のAI利用、上限到達、会員転換、期間別推移の確認。",
    "area": "members",
    "access": "認証・実動作未確認",
    "href": "/members/admin/usage",
    "parentSelection": false
  },
  {
    "path": "/admin/discord-replies",
    "title": "Discord運営",
    "description": "キャラ質問への返信・実況スレッドへの投稿を管理。",
    "area": "members",
    "access": "認証・実動作未確認",
    "href": "/admin/discord-replies",
    "parentSelection": false
  },
  {
    "path": "/admin/sync",
    "title": "データ同期・選手マスタ",
    "description": "AutoSyncの状態・コマンド、選手マスタ・誕生日、結果・展示状況の管理。",
    "area": "tech",
    "access": "認証・実動作未確認",
    "href": "/admin/sync",
    "parentSelection": false
  },
  {
    "path": "/admin/alerts",
    "title": "アラート管理",
    "description": "LINE通知・3理論・展示データ対応状況を管理。",
    "area": "tech",
    "access": "認証・実動作未確認",
    "href": "/admin/alerts",
    "parentSelection": false
  },
  {
    "path": "/admin/alerts/collection",
    "title": "24場オリ展収集状況",
    "description": "日付別・24場オリ展収集状況、更新済みR、保存項目・通知判定接続の表示。",
    "area": "tech",
    "access": "認証・実動作未確認",
    "href": "/admin/alerts/collection",
    "parentSelection": false
  },
  {
    "path": "/admin/alerts/exhibition",
    "title": "展示データ対応・診断",
    "description": "24場の展示対応状況と指定レースの取得診断。",
    "area": "tech",
    "access": "認証・実動作未確認",
    "href": "/admin/alerts/exhibition",
    "parentSelection": false
  },
  {
    "path": "/admin/exhibition-alerts",
    "title": "4→5展開理論アラート",
    "description": "4→5展開理論。成立履歴・日別実績・全期間、音・手動判定。",
    "area": "tech",
    "access": "認証・実動作未確認",
    "href": "/admin/exhibition-alerts",
    "parentSelection": false
  },
  {
    "path": "/admin/exhibition-data-status",
    "title": "展示データ判定状況",
    "description": "展示データの取得元、通知理論の判定可否。",
    "area": "tech",
    "access": "認証・実動作未確認",
    "href": "/admin/exhibition-data-status",
    "parentSelection": false
  },
  {
    "path": "/admin/exhibition-data-status/backfill",
    "title": "展示詳細再取得",
    "description": "今日の展示詳細再取得用。実行は許可条件が必要。",
    "area": "tech",
    "access": "認証・実動作未確認",
    "href": "/admin/exhibition-data-status/backfill",
    "parentSelection": false
  },
  {
    "path": "/admin/engine-v3",
    "title": "Engine v3",
    "description": "AIエンジンの管理・実行。",
    "area": "tech",
    "access": "認証・実動作未確認",
    "href": "/admin/engine-v3",
    "parentSelection": false
  },
  {
    "path": "/bsc2/admin",
    "title": "AI Pipeline",
    "description": "AI処理・生成・CSV登録。",
    "area": "tech",
    "access": "認証・実動作未確認",
    "href": "/bsc2/admin",
    "parentSelection": false
  },
  {
    "path": "/bsc2/admin/ai",
    "title": "AI Control Center",
    "description": "旧AI Control Center。AI状態・処理・ファイル投入・結果保存。",
    "area": "tech",
    "access": "認証・実動作未確認",
    "href": "/bsc2/admin/ai",
    "parentSelection": false
  },
  {
    "path": "/bsc2/admin/ai-dashboard",
    "title": "AI診断ダッシュボード",
    "description": "AI診断ダッシュボード・レース別詳細・ランキング。",
    "area": "tech",
    "access": "認証・実動作未確認",
    "href": "/bsc2/admin/ai-dashboard",
    "parentSelection": false
  },
  {
    "path": "/bsc2/admin/ai-factory",
    "title": "AI Factory",
    "description": "学習ジョブ登録、モデル比較、採用・保管・ロールバックの管理用設計。",
    "area": "tech",
    "access": "認証・実動作未確認",
    "href": "/bsc2/admin/ai-factory",
    "parentSelection": false
  },
  {
    "path": "/bsc2/admin/ai-v6",
    "title": "3AI v6 統合管理",
    "description": "3AI統合管理、再学習ジョブ、処理履歴。",
    "area": "tech",
    "access": "認証・実動作未確認",
    "href": "/bsc2/admin/ai-v6",
    "parentSelection": false
  },
  {
    "path": "/bsc2/admin/ai-v8",
    "title": "AI v8 製品管理",
    "description": "製品版旧AI統合管理、ワーカー状態、ランキング、処理履歴。",
    "area": "tech",
    "access": "認証・実動作未確認",
    "href": "/bsc2/admin/ai-v8",
    "parentSelection": false
  },
  {
    "path": "/admin-login",
    "title": "管理者ログイン",
    "description": "総合管理者ログイン。認証後、管理画面を表示。",
    "area": "tech",
    "access": "認証・実動作未確認",
    "href": "/admin-login",
    "parentSelection": false
  },
  {
    "path": "/admin/radio-blog/login",
    "title": "ラジオ管理ログイン",
    "description": "ラジオブログ用の旧ログイン入口。",
    "area": "tech",
    "access": "認証・実動作未確認",
    "href": "/admin/radio-blog/login",
    "parentSelection": false
  },
  {
    "path": "/admin/realtime/login",
    "title": "速報管理ログイン",
    "description": "速報更新用の旧ログイン入口。",
    "area": "tech",
    "access": "認証・実動作未確認",
    "href": "/admin/realtime/login",
    "parentSelection": false
  },
  {
    "path": "/admin/schedule/login",
    "title": "番組表管理ログイン",
    "description": "番組予定用の旧ログイン入口。",
    "area": "tech",
    "access": "認証・実動作未確認",
    "href": "/admin/schedule/login",
    "parentSelection": false
  },
  {
    "path": "/admin/sync/login",
    "title": "同期管理ログイン",
    "description": "管理パスワード入力用の旧ログイン入口。",
    "area": "tech",
    "access": "認証・実動作未確認",
    "href": "/admin/sync/login",
    "parentSelection": false
  },
  {
    "path": "/admin/ai-bet-stats",
    "title": "AI買い目成績",
    "description": "AI予想の的中率・回収率・収支を確認。",
    "area": "research",
    "access": "認証・実動作未確認",
    "href": "/admin/ai-bet-stats",
    "parentSelection": false
  },
  {
    "path": "/admin/condition-research",
    "title": "回収率100%条件リサーチ",
    "description": "理論成立履歴を条件別に比較してプラス条件を探す。",
    "area": "research",
    "access": "認証・実動作未確認",
    "href": "/admin/condition-research",
    "parentSelection": false
  },
  {
    "path": "/admin/hatsune-ai-lab",
    "title": "初音AI 改善パネル",
    "description": "女子戦AIの公開成績を条件別に比較し、得意・苦手条件を確認。",
    "area": "research",
    "access": "認証・実動作未確認",
    "href": "/admin/hatsune-ai-lab",
    "parentSelection": false
  },
  {
    "path": "/admin/hatsune-womens-inner-break",
    "title": "女子戦内崩れ理論",
    "description": "初音女子戦内崩れ理論・成立履歴・手動判定。",
    "area": "research",
    "access": "認証・実動作未確認",
    "href": "/admin/hatsune-womens-inner-break",
    "parentSelection": false
  },
  {
    "path": "/admin/ichika-ai-lab",
    "title": "一果AI 改善パネル",
    "description": "1アタマ実績を条件別に比較し、買い・注意・見送り候補を確認。",
    "area": "research",
    "access": "認証・実動作未確認",
    "href": "/admin/ichika-ai-lab",
    "parentSelection": false
  },
  {
    "path": "/admin/ichika-escape-surge",
    "title": "イン逃げ急上昇アラート",
    "description": "一果イン逃げ急上昇の当日・全期間成立履歴。",
    "area": "research",
    "access": "認証・実動作未確認",
    "href": "/admin/ichika-escape-surge",
    "parentSelection": false
  },
  {
    "path": "/admin/ichika-hidden-escape",
    "title": "隠れイン理論",
    "description": "隠れイン理論履歴、日別・全期間、音・手動判定。",
    "area": "research",
    "access": "認証・実動作未確認",
    "href": "/admin/ichika-hidden-escape",
    "parentSelection": false
  },
  {
    "path": "/admin/kiina-ai-lab",
    "title": "キイナAI 改善パネル",
    "description": "5アタマAIの公開成績を条件別に比較し、狙い・見送り条件を確認。",
    "area": "research",
    "access": "認証・実動作未確認",
    "href": "/admin/kiina-ai-lab",
    "parentSelection": false
  },
  {
    "path": "/admin/stadium-ai-v2",
    "title": "Stadium AI v2",
    "description": "24場向けAI分析の管理。",
    "area": "research",
    "access": "認証・実動作未確認",
    "href": "/admin/stadium-ai-v2",
    "parentSelection": false
  },
  {
    "path": "/admin/stadium-ai",
    "title": "Stadium AI集計",
    "description": "競艇場データの再集計・確認。",
    "area": "research",
    "access": "認証・実動作未確認",
    "href": "/admin/stadium-ai",
    "parentSelection": false
  },
  {
    "path": "/admin/trinity-shadow",
    "title": "TRINITY SHADOW",
    "description": "前日・直前の保存比較、モデル比較、日次・キャラ別・詳細。既存HOLD維持。",
    "area": "research",
    "access": "HOLD維持",
    "href": "/admin/trinity-shadow",
    "parentSelection": false
  }
];
export const oldMenu = [
  {
    "title": "AI今日の候補",
    "path": "/admin/ai-candidates",
    "description": "一果・初音・キイナの候補からホーム・SNS使用レースを選択",
    "area": "media",
    "destination": "AI今日の候補",
    "href": "/admin/ai-candidates"
  },
  {
    "title": "リアルタイム更新",
    "path": "/admin/realtime",
    "description": "トップ・出走表・キャラページの速報を一括更新",
    "area": "live",
    "destination": "リアルタイム更新",
    "href": "/admin/realtime"
  },
  {
    "title": "番組表・今日の予定",
    "path": "/admin/schedule",
    "description": "週間番組表と今日の予定を更新",
    "area": "live",
    "destination": "番組表・今日の予定",
    "href": "/admin/schedule"
  },
  {
    "title": "アラート管理",
    "path": "/admin/alerts",
    "description": "LINE通知・3理論・展示データ対応状況を管理",
    "area": "tech",
    "destination": "アラート管理",
    "href": "/admin/alerts"
  },
  {
    "title": "速報テロップ",
    "path": "/admin/ticker",
    "description": "トップに流す最新情報を編集",
    "area": "live",
    "destination": "速報テロップ",
    "href": "/admin/ticker"
  },
  {
    "title": "BS LIVE",
    "path": "/admin/live",
    "description": "一果・キイナ・初音の配信開始、投稿、コメント管理",
    "area": "live",
    "destination": "BS LIVE",
    "href": "/admin/live"
  },
  {
    "title": "今夜のX投稿候補",
    "path": "/admin/x-night-posts",
    "description": "22:35生成の一果・初音・キイナ・公式・TOP5をコピーして投稿",
    "area": "media",
    "destination": "今夜のX投稿候補",
    "href": "/admin/x-night-posts"
  },
  {
    "title": "DATA LAB SNS",
    "path": "/admin/data-lab-social",
    "description": "昨日の結果をX・ショート台本・9:16画像へ自動変換",
    "area": "media",
    "destination": "DATA LAB SNS",
    "href": "/admin/data-lab-social"
  },
  {
    "title": "一果新聞プロンプト",
    "path": "/admin/ichika-news",
    "description": "前日版・直前版と一果ちゃんの表情・ポーズを選んで新聞プロンプトを作成",
    "area": "posts",
    "destination": "一果新聞プロンプト",
    "href": "/admin/ichika-news"
  },
  {
    "title": "キイナ新聞プロンプト",
    "path": "/admin/kiina-news",
    "description": "穴狙い新聞をAI自動取得・手動編集・表情/ポーズ指定で作成",
    "area": "posts",
    "destination": "キイナ新聞プロンプト",
    "href": "/admin/kiina-news"
  },
  {
    "title": "初音新聞プロンプト",
    "path": "/admin/hatsune-news",
    "description": "女子戦新聞をAI自動取得・手動編集・表情/ポーズ指定で作成",
    "area": "posts",
    "destination": "初音新聞プロンプト",
    "href": "/admin/hatsune-news"
  },
  {
    "title": "みなも学園4コマ",
    "path": "/admin/data-lab-social#minamo-comic",
    "description": "前日の結果・ニュースから4コマ生成プロンプトを作成",
    "area": "media",
    "destination": "DATA LAB SNS",
    "href": "/admin/data-lab-social#minamo-comic"
  },
  {
    "title": "AI編集部",
    "path": "/admin/editorial",
    "description": "Geminiが集めたニュース候補を採用・不採用に仕分け",
    "area": "media",
    "destination": "AI編集部",
    "href": "/admin/editorial"
  },
  {
    "title": "ショート動画生成",
    "path": "/admin/shorts",
    "description": "前日予想などから台本・投稿素材を作成",
    "area": "media",
    "destination": "ショート動画生成",
    "href": "/admin/shorts"
  },
  {
    "title": "攻略マガジン管理",
    "path": "/admin/seminar-magazines",
    "description": "月・水・金の週刊3誌を画像登録・予約公開",
    "area": "posts",
    "destination": "攻略マガジン管理",
    "href": "/admin/seminar-magazines"
  },
  {
    "title": "BOATSTRIKERS BLOG",
    "path": "/admin/blog",
    "description": "記事の下書き・公開設定・画像を管理",
    "area": "posts",
    "destination": "BS NEWS・みなも学園 投稿管理",
    "href": "/admin/blog"
  },
  {
    "title": "一果の研究書 管理",
    "path": "/admin/ichika-books",
    "description": "一果センセー・インツヨ名鑑・DATA LABの新刊作成・画像登録・文章解説・公開管理",
    "area": "posts",
    "destination": "一果センセー・研究書管理",
    "href": "/admin/ichika-books"
  },
  {
    "title": "新聞・画像作成",
    "path": "/admin/newspaper",
    "description": "一果・初音・キイナ・12R特別紙を作成",
    "area": "posts",
    "destination": "新聞・画像作成",
    "href": "/admin/newspaper"
  },
  {
    "title": "ラジオブログ",
    "path": "/admin/radio-blog",
    "description": "放送ブログの記事作成・更新",
    "area": "live",
    "destination": "ラジオブログ",
    "href": "/admin/radio-blog"
  },
  {
    "title": "note特集管理",
    "path": "/admin/note",
    "description": "トップに掲載するnote特集を管理",
    "area": "live",
    "destination": "note特集管理",
    "href": "/admin/note"
  },
  {
    "title": "初音ヴィーナスNEWS制作",
    "path": "/admin/hatsune-news/video",
    "description": "今日のショート・週間ヴィーナスNEWSの素材を作成",
    "area": "media",
    "destination": "初音ヴィーナスNEWS制作",
    "href": "/admin/hatsune-news/video"
  },
  {
    "title": "Web雑誌管理",
    "path": "/admin/magazine",
    "description": "入力だけで雑誌レイアウトを作成",
    "area": "posts",
    "destination": "Web雑誌管理",
    "href": "/admin/magazine"
  },
  {
    "title": "AI買い目成績",
    "path": "/admin/ai-bet-stats",
    "description": "AI予想の的中率・回収率・収支を確認",
    "area": "research",
    "destination": "AI買い目成績",
    "href": "/admin/ai-bet-stats"
  },
  {
    "title": "一果AI 改善パネル",
    "path": "/admin/ichika-ai-lab",
    "description": "1アタマ実績を条件別に比較し、買い・注意・見送り候補を確認",
    "area": "research",
    "destination": "一果AI 改善パネル",
    "href": "/admin/ichika-ai-lab"
  },
  {
    "title": "初音AI 改善パネル",
    "path": "/admin/hatsune-ai-lab",
    "description": "女子戦AIの公開成績を条件別に比較し、得意・苦手条件を確認",
    "area": "research",
    "destination": "初音AI 改善パネル",
    "href": "/admin/hatsune-ai-lab"
  },
  {
    "title": "キイナAI 改善パネル",
    "path": "/admin/kiina-ai-lab",
    "description": "5アタマAIの公開成績を条件別に比較し、狙い・見送り条件を確認",
    "area": "research",
    "destination": "キイナAI 改善パネル",
    "href": "/admin/kiina-ai-lab"
  },
  {
    "title": "回収率100%条件リサーチ",
    "path": "/admin/condition-research",
    "description": "理論成立履歴を条件別に比較してプラス条件を探す",
    "area": "research",
    "destination": "回収率100%条件リサーチ",
    "href": "/admin/condition-research"
  },
  {
    "title": "Stadium AI集計",
    "path": "/admin/stadium-ai",
    "description": "競艇場データの再集計・確認",
    "area": "research",
    "destination": "Stadium AI集計",
    "href": "/admin/stadium-ai"
  },
  {
    "title": "会員管理",
    "path": "/admin/members",
    "description": "登録会員・β会員・メール確認・LINE連携を確認",
    "area": "members",
    "destination": "会員管理",
    "href": "/admin/members"
  },
  {
    "title": "Discord運営",
    "path": "/admin/discord-replies",
    "description": "キャラ質問への返信・実況スレッドへの投稿を管理",
    "area": "members",
    "destination": "Discord運営",
    "href": "/admin/discord-replies"
  },
  {
    "title": "選手マスタ・誕生日管理",
    "path": "/admin/sync",
    "description": "選手プロフィール・生年月日を公式情報から同期してTODAYの誕生日表示を更新",
    "area": "tech",
    "destination": "データ同期・選手マスタ",
    "href": "/admin/sync"
  },
  {
    "title": "同期管理",
    "path": "/admin/sync",
    "description": "AutoSync・結果・展示データの状態を確認",
    "area": "tech",
    "destination": "データ同期・選手マスタ",
    "href": "/admin/sync"
  },
  {
    "title": "AI Pipeline",
    "path": "/bsc2/admin",
    "description": "AI処理・生成・CSV登録",
    "area": "tech",
    "destination": "AI Pipeline",
    "href": "/bsc2/admin"
  },
  {
    "title": "Engine v3",
    "path": "/admin/engine-v3",
    "description": "AIエンジンの管理・実行",
    "area": "tech",
    "destination": "Engine v3",
    "href": "/admin/engine-v3"
  },
  {
    "title": "Stadium AI v2",
    "path": "/admin/stadium-ai-v2",
    "description": "24場向けAI分析の管理",
    "area": "research",
    "destination": "Stadium AI v2",
    "href": "/admin/stadium-ai-v2"
  },
  {
    "title": "24場攻略プレビュー",
    "path": "/library/stadium/kiryu?preview=premium",
    "description": "公開中の攻略ページを確認",
    "area": "research",
    "destination": "公開ページ確認（既存リンク）",
    "href": "/library/stadium/kiryu?preview=premium"
  },
  {
    "title": "公開成績を見る",
    "path": "/ai-results",
    "description": "ユーザーに見えているAI成績ページを確認",
    "area": "research",
    "destination": "公開ページ確認（既存リンク）",
    "href": "/ai-results"
  }
];
export function findTools(list,{area="all",query=""}={}){const q=String(query).trim().toLowerCase();return list.filter(r=>(area==="all"||r.area===area)&&(!q||[r.title,r.path,r.description,groups[r.area]].join(" ").toLowerCase().includes(q)));}
