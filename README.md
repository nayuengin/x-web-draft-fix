# x-web-draft-fix

ウェブ版 X（`x.com`）で保存済みスレッド下書きや画像・動画付きスレッド下書きをクリックしても編集画面が開けない不具合に対する、一時的な応急処置 Chrome 拡張機能です（[English summary below](#english-summary)）。

> [!WARNING]
> **ご利用前の注意・免責事項**
>
> - 2026年12月23日ごろから起きている、ウェブ版 X（`x.com`）だけの不具合に対する一時的な付け焼刃の応急処置です（X Pro / `pro.x.com` 側ではこの問題は確認されていません）。
> - X 側のアップデートにより不具合が修正されたり、この拡張機能が動かなくなったり、不要になったりする可能性があります。一時的にしか意味のないものです。
> - 使用は自己責任で行ってください。この拡張機能の使用または使用不能によって生じたいかなる問題や損害についても、作者（nayuengin）は一切の責任を負いません。
> - ページ読み込み開始時（`document_start`）にフラグ1つ（`responsive_web_composer_v2_enabled`）だけを `true` にして X 同梱の Composer V2 を有効化します（タブを開いたまま利用中に X が定期取得する `/1.1/help/settings.json` の GET 応答でも同フラグを維持します）。投稿・予約・保存・削除などの書き込み系処理は一切行わず、対象ドメインは `https://x.com/*` と `https://pro.x.com/*` のみに限定され、Chrome の追加権限も要求しません。
> - X 側で不具合が修正された後は、この拡張機能を無効化・削除することを推奨します。

## 背景と仕組み

2026年12月23日ごろから、ウェブ版 X（`x.com`）の新しい UI で保存したスレッド下書きや画像・動画付きスレッド下書きをクリックしても編集画面が開けない現象が発生しています。

X の初期データ（`window.__INITIAL_DATA__.featureSwitchPayload.features`）に `responsive_web_composer_v2_enabled` フラグが未指定（既定 `false`）になっていることが原因です。これにより Composer V1 が選ばれ、V1 デコーダが以下の条件を含む下書きに対して `null` を返し、クリック用ボタンのない読み取り専用表示になります（`pro.x.com` 側ではこの問題は確認されていません）。

- スレッド形式（`thread_tweets` が1件以上）
- 先頭ポストの `media_ids` 件数と `media_entities_results` 件数が一致しないもの（スレッド内の複数ポストに画像・動画が分かれて添付されている場合など）
- `video/mp4` バリアントを持たない動画メディア
- リッチテキスト装飾（`richtext_options.richtext_tags`）やキャッシュタグ（`cashtag_attachment_options`）を含むもの

この拡張機能は `document_start`（`MAIN` world）で次の2箇所に対し `responsive_web_composer_v2_enabled` の1フラグだけを `true` に設定し、X 側に同梱されている Composer V2 を有効化・維持します。構成ファイルは `extension/manifest.json` と `extension/content.js` のみでコード量も小さいため、導入前に中身を直接確認できます。

- 初回読み込み時の `window.__INITIAL_DATA__.featureSwitchPayload.features.responsive_web_composer_v2_enabled`
- タブを開いたまま利用中に X 側が定期再取得する GET `/1.1/help/settings.json`（`/i/api/1.1/help/settings.json` を含む）の応答内にある `config.responsive_web_composer_v2_enabled`
  - 対象は HTTP 200 の JSON で `config` オブジェクトを含む応答のみです。POST などの書き込み系通信・他エンドポイント・非 200 応答には一切触れません。

これにより、ページを開いた直後だけでなく、時間経過やタブの再フォーカス後に設定が再取得された場合にも Composer V1 へ戻る現象を防ぎます。

- 変更する設定: `responsive_web_composer_v2_enabled` フラグ1つのみ
- 書き込み系処理: なし（投稿・予約・保存・削除・外部通信はいずれも行いません）
- 対象ドメイン: `https://x.com/*` / `https://pro.x.com/*` のみ
- 追加権限: なし（`manifest.json` に `permissions` の指定はありません）

## 対応範囲と残る制限

Composer V2 を有効化することで、単体テキスト・単体画像・GIF・単体動画（`mp4` が無い場合はサムネイルへフォールバック）・テキストのみのスレッド・動画や複数画像を含むスレッド下書き、および予約済みポストの編集画面を開けるようになります。なお、下書き件数の増加による上限や仮想スクロールの制約ではなく、V1 デコーダの対応条件による制限が原因です。

一方で、X 同梱の Composer V2 デコーダ自体が安全上の理由から編集不可としている以下の下書きは、この拡張機能を有効にしてもウェブ版 `x.com` では開けません（元データの破損を防ぐため、本拡張機能ではこれらを無理にこじ開けません）。

- **センシティブ指定付きメディア（`possibly_sensitive === true`）**: Composer V2 の保存・送信処理は `possibly_sensitive: false` を固定で送る実装になっており、強制的に開いて保存するとセンシティブ設定が意図せず外れてしまうため、本拡張機能では対象外としています。
- **長文ポストのインラインメディア（`media_options.inline_media`）**: Composer V2 がインラインメディア編集に未対応のため対象外です。
- **メディア欠損・期限切れ（`media_entities_results` から参照できない／プレビュー URL が無い場合）**: 添付メディア自体が取得できないため開けません。
- **削除済みポストへの返信下書き**: 返信先ポストが存在しないため開けません。

これらに該当する下書きは、X 公式アプリまたは X Pro（`pro.x.com`）から確認・編集してください。

## インストール方法

### Release の ZIP から導入する（推奨）

1. [最新の Release ページ](https://github.com/nayuengin/x-web-draft-fix/releases/latest) から、拡張機能用 ZIP（`x-web-draft-fix-v*.zip`、Assets 内の `Source code` ではない方）をダウンロードし、**今後も消さない恒常的なフォルダ**へ解凍します。解凍したフォルダの直下に `manifest.json` と `content.js` が入っています。
   - 注意: 一時フォルダから読み込んだ後にそのフォルダを削除・移動すると、Chrome 再起動時に拡張機能が読み込めなくなって外れ、`x.com` が再び Composer V1 に戻ってスレッド下書きが開けなくなります。また、後から再び開けなくなった場合は `chrome://extensions` で本拡張機能が残っており有効になっているか確認し、見当たらない場合は同じ恒常フォルダから読み込み直してください。
2. Chrome のアドレスバーに `chrome://extensions` と入力して開きます。
3. 画面右上の「デベロッパー モード」（Developer mode）を ON にします。
4. 左上の「パッケージ化されていない拡張機能を読み込む」（Load unpacked）をクリックし、手順 1 で解凍したフォルダをそのまま選びます（フォルダ直下に `manifest.json` がある場所を指定してください）。
5. すでに開いている `x.com` タブがある場合は必ず再読み込みし、保存済みのスレッド・画像・動画付き下書きをクリックして編集画面が開けるか確認します。

### リポジトリから導入する（`git clone` など）

リポジトリごと取得して導入する場合は、今後も消さない場所へ `git clone`（または右上の「Code」→「Download ZIP」）で配置したうえで、Chrome の「パッケージ化されていない拡張機能を読み込む」からリポジトリ内の `extension` フォルダを指定してください（リポジトリ全体ではなく、中の `extension` フォルダを選びます）。

```bash
git clone https://github.com/nayuengin/x-web-draft-fix.git
```

## 無効化・削除方法

X 側で不具合が修正されたら、無効化・削除を推奨します。

- 一時的に止める場合: `chrome://extensions` を開き、「X Draft Editor Fix (Temporary)」のスイッチを OFF にして `x.com`（開いている場合は `pro.x.com` も）を再読み込みします。
- 削除する場合: `chrome://extensions` で「X Draft Editor Fix (Temporary)」の「削除」（Remove）をクリックし、`x.com`（開いている場合は `pro.x.com` も）を再読み込みします。不要になったローカルのフォルダも削除して構いません。

---

## English Summary

A minimal, temporary Chrome extension that restores clicking saved thread and media drafts to open the editor on X's web UI (`x.com`).

> [!WARNING]
> **Disclaimer & Important Notice**
>
> - **Temporary band-aid workaround only**: This addresses an issue affecting only the web version of X (`x.com`) observed since around December 23, 2026 (this issue was not observed on X Pro / `pro.x.com`).
> - **Short-lived by nature**: Upcoming X updates may fix the bug, break this extension, or render it unnecessary.
> - **Use at your own risk**: This software is provided as-is. The author (nayuengin) assumes no responsibility or liability whatsoever for any issues or damages resulting from using this extension.
> - **What it does**: At `document_start` (`MAIN` world), it sets only a single feature flag (`responsive_web_composer_v2_enabled = true`) on `window.__INITIAL_DATA__` and keeps that same flag enabled in HTTP 200 JSON responses to X's background `GET /1.1/help/settings.json` (`/i/api/1.1/help/settings.json`) feature-switch refresh requests so long-lived tabs do not revert to Composer V1. All other requests, non-GET methods, and non-200 responses are passed through untouched. It performs no write operations (no posting, scheduling, saving, or deleting), adds no external requests, is restricted strictly to `https://x.com/*` and `https://pro.x.com/*`, and requests no additional Chrome permissions.
> - **Removal recommended**: Once X fixes the issue on their side, disabling and removing this extension is recommended.

### Scope & Remaining Limitations

Enabling X's built-in Composer V2 restores opening text-only, image, GIF, video (with preview-image fallback when no `video/mp4` variant exists), thread, and thread + video/image drafts, as well as rich-text/cashtag drafts and scheduled posts.

The following draft types remain unopenable in X's Composer V2 decoder itself, and this extension intentionally does **not** bypass those checks to avoid corrupting draft data on save:

- **Sensitive-flagged media (`possibly_sensitive === true`)**: X's Composer V2 save/send serializer hardcodes `possibly_sensitive: false`, so forcing such drafts open would silently strip the flag on save.
- **Note Tweet inline media (`media_options.inline_media`)**: Not supported by Composer V2.
- **Missing or expired media** (`media_entities_results` missing an attached `media_id` or lacking a usable preview URL) and **deleted reply targets**.

Use the X mobile app or X Pro (`pro.x.com`) for those drafts.

### Quick Install

1. Download the extension ZIP (`x-web-draft-fix-v*.zip`, not `Source code`) from the [latest Release](https://github.com/nayuengin/x-web-draft-fix/releases/latest) and extract it to a **permanent folder** you will not delete or move (if an unpacked folder disappears or the unpacked extension is unloaded from the Chrome profile, `x.com` reverts to Composer V1; check `chrome://extensions` and reload the same permanent folder if the issue returns). The extracted folder contains `manifest.json` and `content.js` directly at its root.
2. Open `chrome://extensions` in Chrome.
3. Enable **Developer mode** in the top-right corner.
4. Click **Load unpacked** and select the extracted folder directly.
5. Reload any already-open `x.com` tabs and verify that saved thread and image/video drafts can be clicked to open the editor.

Alternatively, you can run `git clone https://github.com/nayuengin/x-web-draft-fix.git` (or **Code** -> **Download ZIP**) into a permanent folder and select the `extension` subfolder when loading unpacked.

### Disable / Remove

Open `chrome://extensions`, toggle **X Draft Editor Fix (Temporary)** off to disable it or click **Remove** to uninstall it, then reload `x.com` (and `pro.x.com` if open).

## License

[MIT License](LICENSE) © 2026 nayuengin
