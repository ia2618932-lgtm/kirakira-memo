# KIRA KIRA MEMO CLUB 💿

ピンク×水色×紫のY2Kデザイン、DotGothic16フォントの共有メモ帳です。
Firebaseを設定すると、共有ルーム・リアルタイムメモ・画像添付が動作します。

## 1. Firebaseプロジェクトを作成
1. https://console.firebase.google.com/ でプロジェクトを作成
2. Webアプリを追加し、表示されたFirebase設定値を `firebase-config.js` に貼り付け
3. Authentication > Sign-in method で **匿名 (Anonymous)** を有効化
4. Firestore Database を作成
5. Storage を有効化

## 2. ルールを設定
Firebase Console の Firestore Database > Rules に `firestore.rules` の内容を貼り付けて公開。
Storage > Rules に `storage.rules` の内容を貼り付けて公開。

## 3. 起動・公開
このフォルダを静的サイトとしてホスティングしてください（Firebase Hosting / Netlify / GitHub Pages等）。
ES Modulesを使うため、`file://` で直接開かずWebサーバー経由で開いてください。

Firebase Hostingを使う場合の例:
```bash
npm install -g firebase-tools
firebase login
firebase init hosting
# public directory はこのフォルダを指定（またはファイルをpublicへコピー）
firebase deploy
```

## 使い方
- 「新しいルーム」で共有ルームを作成
- 「招待リンクをコピー」を押して友達に送る
- 招待リンクを開いた人は同じメモ一覧を見て投稿できます
- 画像は一度に最大5枚、1枚5MBまで

## 大切な注意
- このZIPにはFirebaseのプロジェクト設定値は含まれていません。自分のFirebaseプロジェクトの値を入力してください。
- 現在のルールは「招待URLを知っている人は閲覧・投稿・削除できる」簡易共有方式です。URLを知る人なら参加できるため、個人情報や秘密の情報は書かないでください。
- 公開前にFirebaseの利用制限・セキュリティルールを確認してください。より厳密なメンバー管理をする場合は、招待コード認証やユーザー単位の権限管理を追加してください。
