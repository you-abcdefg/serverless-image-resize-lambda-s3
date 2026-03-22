


# 📸 Lambda Image Resize（画像リサイズLambda）
## 🚩 3行要約
- S3アップロードをトリガーにLambdaで画像を自動リサイズ
- sharpのネイティブモジュール問題をDockerで完全解決
- 「誰でも再現できる」実務志向のサーバーレス構成例

---

## 💬 ポートフォリオとしての一言
**「環境差異を考慮したサーバーレス構成を再現できることを示すプロジェクト」**
→クラウド実務で必須となる“動く仕組み”を意識しています。

---


## 📝 プロジェクト概要・設計意図

AWS Lambda・S3・Node.js・sharpでサーバーレス画像リサイズを自動化。Lambda本番環境と同じAmazon LinuxをDockerで再現し、sharpの動作問題を根本解決。README通りに進めれば、誰でも同じ環境・手順で動作を再現できます。

### なぜこの構成にしたのか
- **Lambda**：サーバーレスでスケーラブルな画像処理を実現し、インフラ管理コストを削減。イベント駆動でコスト効率も高い。
- **Docker**：Lambda本番環境（Amazon Linux）とローカルの違いによる「動かない」問題（特にsharp等のネイティブモジュール）を解決。Dockerで本番同等の環境を再現し、確実に動作するパッケージを作成。
- **sharp**：Node.jsで高速かつ高機能な画像処理ができ、Lambdaでも安定して動作する実績。

---

## 🏆 成果（Result）

- **処理時間**：1画像あたり約500ms（100pxリサイズ時、テスト実測）
- **成功ログ例**：
   ```
   Successfully resized image: sample-thumbnail.jpg
   ```
- **技術的達成**：Lambda上でsharpが安定動作／Dockerで本番同等ビルドを自動化／IAM最小権限でセキュア運用

---

## 🏗️ 課題と解決（STAR形式）

- **Situation**：ローカルでnpm installしたsharpがLambdaで動かない（invalid ELF header等）
- **Task**：Lambda本番環境で確実に動く画像リサイズ関数を作る
- **Action**：DockerでAmazon Linux環境を再現し、依存パッケージをビルド
- **Result**：Lambda上でsharpが安定動作し、誰でも同じ手順で再現可能に

---

## 🔍 技術的なポイント（深掘り）

- **なぜsharpはローカルで動かない？**  
   → sharpはC++等のネイティブバイナリを含むため、OSやCPUが異なると動作しない
- **なぜLambdaではLinuxビルドが必要？**  
   → LambdaはAmazon Linux上で動作するため、同じ環境でビルドしたnode_modulesが必須

---

## 🖼️ 想定ユースケース

- Webサービスの画像最適化（サムネイル自動生成）
- ユーザー投稿画像の容量削減
- バックエンド処理の自動化

---

## ⚙️ システム構成

```
[S3（入力バケット）]
　　　↓（アップロード）
[Lambda（画像リサイズ）]
　　　↓
[S3（出力バケット）]
```

---

## 🛠️ 使用技術

- Node.js 20
- AWS Lambda
- Amazon S3
- Docker
- sharp（画像処理ライブラリ）

---


## 💡 工夫・強み
- **Lambda本番環境と同じAmazon Linux環境をDockerで再現**
- **sharpのネイティブモジュール問題を完全解決**
- **再現性重視**：README通りに進めれば誰でも動作
- **実務で使える構成・エラー対策**

---


## 🚀 セットアップ手順（Docker使用）
1. このリポジトリをクローン
2. プロジェクトディレクトリに移動
3. Dockerで依存パッケージをインストール＆ビルド
   ```sh
   docker build -t lambda-image-resize .
   ```
4. Lambda用zipを作成
   ```sh
   docker run --rm -v ${PWD}:/var/task lambda-image-resize zip -r function.zip .
   ```
   ※Windowsの場合は `${PWD}` を `%cd%` に置き換えてください

---


## ☁️ Lambdaデプロイ手順
1. AWSマネジメントコンソールでLambda関数を作成
   - ランタイム: Node.js 20.x
   - ハンドラー: `index.handler`
2. 作成した `function.zip` をアップロード
3. 環境変数やIAMロールを設定（S3アクセス権限必須）
4. S3バケットAの「イベント通知」からLambdaをトリガーに設定
   - イベントタイプ: `PUT`（新規アップロード時）
   - プレフィックス/サフィックスで対象ファイルを絞り込み可能

---


## 🔑 IAMロール設定（最小権限例）
Lambda関数には、S3から画像を取得・保存するための権限が必要です。
```json
{
   "Version": "2012-10-17",
   "Statement": [
      {
         "Effect": "Allow",
         "Action": [
            "s3:GetObject",
            "s3:PutObject"
         ],
         "Resource": [
            "arn:aws:s3:::<入力バケット名>/*",
            "arn:aws:s3:::<出力バケット名>/*"
         ]
      }
   ]
}
```

---


## 📝 index.jsの処理概要
- S3バケットAに画像がアップロードされるとLambdaがトリガー
- S3から画像を取得し、sharpでリサイズ
- リサイズ画像をS3バケットBに保存
- エラー時はログ出力

---


## 📦 .dockerignoreについて
- **目的**：Dockerイメージやzipに不要なファイルが含まれるのを防ぐ
- **除外例**：node_modules, function.zip, .git, .gitignore, README.md など
- **理由**：不要なファイルがあると、イメージやデプロイサイズが大きくなり、動作不良やセキュリティリスクにつながるため

---


## 📂 ディレクトリ構成と各ファイルの役割
```
├── index.js         # Lambda本体（画像リサイズ処理）
├── package.json     # Node.js依存管理
├── package-lock.json# 依存バージョン固定
├── Dockerfile       # Lambda用ビルド環境定義
├── .dockerignore    # Dockerビルド時の除外ファイル
├── README.md        # プロジェクト説明
```

---


## 🧩 トラブルシューティング
- **sharpが動かない場合**
   - Lambdaのランタイムと同じLinux環境でビルドされているか確認
   - node_modulesをローカルで作らず、必ずDocker上でnpm installする（OSが違うとsharpのバイナリが合わずエラーになる）
   - 権限エラーの場合はIAMロールやS3バケットポリシーを見直す
- **Dockerを使わない場合の失敗例**
   - ローカル（Windows/Mac）でnpm installしたnode_modulesをzipに含めると、Lambda上で「Cannot find module 'sharp'」や「invalid ELF header」等のエラーが発生する

---


## 🏁 実行結果例
- 入力: `sample.jpg`（S3バケットA）
- 出力: `sample-thumbnail.jpg`（S3バケットB）

---


## 🔮 今後の改善案
- 複数サイズ・フォーマット（WebP等）への対応
- CloudFront連携によるCDN最適化
- エラーハンドリング・監視強化
- テストコード・CI/CD自動化
- 環境変数による動的設定

---

## 🔗 参考
AWS Lambda公式ドキュメント  
https://docs.aws.amazon.com/ja_jp/lambda/latest/dg/welcome.html

sharp公式  
https://sharp.pixelplumbing.com/

---
