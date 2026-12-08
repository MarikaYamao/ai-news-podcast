# AI開発ニュース ポッドキャスト

Notion に毎朝たまる「AI開発ニュース（毎朝ダイジェスト）」を音声にして、個人用のポッドキャストとして配信するアプリです。
家事や移動をしながら、ポッドキャストアプリで聞き流せます。

## しくみ

```
06:43ごろ  Claude のスケジュールタスクが Notion にダイジェストを追加
07:30ごろ  Vercel Cron が /api/cron/generate を呼ぶ
           ├ Notion API でその日のページを取得
           ├ 読み上げ用の原稿に整える（URL・記号を省く、英語の読み方を直す、間を入れる）
           ├ Google Cloud Text-to-Speech で項目ごとに音声化して、1つの MP3 にまとめる
           └ Vercel Blob に保存
いつでも   ポッドキャストアプリが /feed/<秘密の文字列> を読み、新しい回を自動で取得
```

- 長い文章でも止まらないよう、5000バイトの上限に収まるかたまりに分けて音声化します。
- 同じ日の回は二重に作りません。ダイジェストがまだない時間に動いた場合は、何もせず次の Cron を待ちます（09:00 にもう一度動きます）。
- 音声ファイルの URL にはランダムな文字列が付きます。フィードの URL も、秘密の文字列を知っている人しか開けません。

## セットアップ

### 1. Notion のインテグレーションを作る

1. https://www.notion.so/profile/integrations で「新しいインテグレーション」を作成します（種類は「内部」）。
2. 表示されたシークレットを控えます → `NOTION_TOKEN`
3. Notion で「AI開発ニュース（毎朝ダイジェスト）」のデータベースを開きます。右上の「…」→「コネクト」から、作ったインテグレーションを追加します。
4. データソースIDは `.env.example` に入っている値のままで大丈夫です。

### 2. Google Cloud Text-to-Speech の API キーを作る

1. Google Cloud コンソールでプロジェクトを作ります（既存のものでも構いません）。
2. 「Cloud Text-to-Speech API」を有効にします。
3. 「認証情報」→「API キーを作成」。作成後、「API の制限」で Cloud Text-to-Speech API だけに絞っておくと安全です → `GOOGLE_TTS_API_KEY`

1日あたり数千文字なので、無料枠に収まる見込みです。最新の料金と無料枠は Google Cloud の料金ページで確認してください。

### 3. Vercel にデプロイする

1. Vercel でこのリポジトリをインポートします。
2. プロジェクトの「Storage」タブから Blob ストアを作り、このプロジェクトにつなぎます（`BLOB_READ_WRITE_TOKEN` が自動で入ります）。
3. 「Settings」→「Environment Variables」に、`.env.example` の残りの値を入れます。
   - `CRON_SECRET` と `FEED_TOKEN` は、長いランダムな文字列にします。例: `openssl rand -hex 24`
   - `SITE_URL` は、デプロイ後の URL（例: `https://ai-news-podcast.vercel.app`）
4. もう一度デプロイして、環境変数を反映させます。

> Vercel の Hobby プランでは、Cron は指定した時刻の「その1時間のどこか」で動きます。7時台に生成、という程度の精度です。

### 4. 動作確認

すでにある日のダイジェストで、手動で生成してみます。

```bash
curl -H "Authorization: Bearer <CRON_SECRET>" \
  "https://<サイト>/api/cron/generate?date=2026-12-08"
```

`"status":"created"` が返れば成功です。ブラウザで `https://<サイト>/listen/<FEED_TOKEN>` を開くと、その場で再生できます。
作り直したいときは、URL の最後に `&force=1` を付けます。

### 5. ポッドキャストアプリに登録する

登録する URL は `https://<サイト>/feed/<FEED_TOKEN>` です。

- **Pixel（Android）**: Pocket Casts や AntennaPod など、URL で番組を追加できるアプリを使います。
- **iPhone**: Apple Podcasts の「ライブラリ」→ 右上の「…」→「URLで番組をフォロー」。

画面を消しても再生が続き、倍速や「続きから再生」もアプリの機能で使えます。

## 手元での確認

```bash
cp .env.example .env.local   # 値を入れる
npm install
npm test                     # 原稿づくり・分割・RSS のテスト

# 読み上げ原稿だけ確認する（音声にはしない）
npm run preview-script -- fixtures/sample-digest.md
npm run preview-script -- 2026-12-08

# 実際に音声にして preview-2026-12-08.mp3 に保存する
npm run preview-script -- 2026-12-08 --audio
```

## 聞きやすさの調整

- **読み間違い**: `src/lib/readings.ts` の辞書に「英語 → 読み方」を足します。
- **声の種類**: `GOOGLE_TTS_VOICE`（例: `ja-JP-Neural2-B` は女性、`ja-JP-Neural2-C` / `-D` は男性）
- **速さ**: `GOOGLE_TTS_SPEAKING_RATE`（1.0 が標準）。アプリ側の倍速と組み合わせても大丈夫です。
- **間の長さ**: `src/lib/script.ts` の `PAUSE`
- **読まない行**: `src/lib/script.ts` の `cleanLine`（今は「出典」の行と URL を読みません）

## ファイル構成

| ファイル | 役割 |
|---|---|
| `src/app/api/cron/generate/route.ts` | 毎朝の生成処理の入口 |
| `src/app/feed/[token]/route.ts` | ポッドキャスト用 RSS |
| `src/app/listen/[token]/page.tsx` | ブラウザで聞くためのページ |
| `src/lib/notion.ts` | Notion からページとブロックを取得 |
| `src/lib/script.ts` | 読み上げ原稿づくり |
| `src/lib/readings.ts` | 英語・略語の読み方辞書 |
| `src/lib/tts.ts` | 原稿の分割と Google TTS 呼び出し |
| `src/lib/episodes.ts` | Vercel Blob への保存と一覧 |
| `src/lib/rss.ts` | RSS の組み立て |
