## 今日の3行まとめ

1. Next.jsの安全対策の更新が、12月15日に出ます。修正は16.5系だけです。今のうちに16.5へ上げておきましょう。
2. Claudeで「Sonnet 4.6」が今日から選べなくなりました。Claude Codeでは12月17日に消えます。
3. Claude Codeが1週間で5回更新されました。VS Code拡張の見た目などが変わっています。

## ★★★ すぐ使える

### Next.jsの安全対策の更新が12月15日に。先に16.5へ上げておきましょう

- 関係度：★★★ すぐ使える
- 一言でいうと：12月15日（火）に、Next.jsの弱点10件をまとめて直す更新が出ます。
- くわしく：直すのは脆弱性（攻撃に悪用されうる弱点）です。10件のうち8件は、深刻度が「高」です。修正が入るのは16.5系だけと予告されています。
- 開発でどう使える？：担当中のNext.js案件で、今のバージョンを確認しましょう。
- 出典：[Upcoming Next.js December Security Release](https://nextjs.org/blog/upcoming-nextjs-security-release-december-2026)

### Claude Codeに、作業の進め方が変わる更新がまとめて入りました

- 関係度：★★★ すぐ使える
- 一言でいうと：12月3日〜7日に5回の更新があり、VS Code拡張の見た目やプラグインの入れ方が変わりました。
- くわしく：
  - 12月7日版では、VS Code拡張の「新しい見た目」が、新しく入れたときの標準になりました。
  - 12月3日版では、`claude mcp add --web` が加わりました。リモートのMCPサーバーを、claude.aiのコネクタとして登録できます（有料プラン）。
- 開発でどう使える？：VS Codeで使っているなら、新しい見た目を一度試してみてください。
- 出典：[Claude Code changelog](https://code.claude.com/docs/en/changelog)

## MCP・エージェント

### OpenAIやNotionなど4社が、AIツール間で「前提」を持ち運ぶ取り組みを開始

- 関係度：★★☆ 知っておくと良い
- 一言でいうと：12月7日、OpenAI・Microsoft・NVIDIA・Notionが「Interoperable Context」という作業グループを作りました。
- 開発でどう使える？：CLAUDE.mdに書いた内容を、AGENTS.mdにも置いておくのが一つの手です。
- 出典：[Windows Report](https://windowsreport.com/)

## 今日の用語メモ

- MCP：AIと外部のツールやデータをつなぐための共通ルールです。

## 今日試してみるなら

1. Next.jsを16.5に上げる（目安：30分）：Claude Codeに「Next.jsを16.5に上げて、ビルドとテストが通るか確認して」と頼んでみましょう。
