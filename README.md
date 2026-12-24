# x-web-draft-fix

ウェブ版 X（`x.com`）で保存済みスレッド下書きをクリックしても編集画面が開けない不具合に対する、一時的な応急処置 Chrome 拡張機能です（[English summary below](#english-summary)）。

> [!WARNING]
> **ご利用前の注意・免責事項**
>
> - 2026年12月23日ごろから起きている、ウェブ版 X（`x.com`）だけの不具合に対する一時的な付け焼刃の応急処置です（X Pro / `pro.x.com` 側ではこの問題は確認されていません）。
> - X 側のアップデートにより不具合が修正されたり、この拡張機能が動かなくなったり、不要になったりする可能性があります。一時的にしか意味のないものです。
> - 使用は自己責任で行ってください。この拡張機能の使用または使用不能によって生じたいかなる問題や損害についても、作者（nayuengin）は一切の責任を負いません。
> - ページ読み込み開始時（`document_start`）にフラグ1つ（`responsive_web_composer_v2_enabled`）だけを `true` にして X 同梱の Composer V2 を有効化します。投稿・予約・保存・削除などの書き込み系処理は一切行わず、対象ドメインは `https://x.com/*` と `https://pro.x.com/*` のみに限定され、Chrome の追加権限も要求しません。
> - X 側で不具合が修正された後は、この拡張機能を無効化・削除することを推奨します。

## 背景と仕組み

2026年12月23日ごろから、ウェブ版 X（`x.com`）の新しい UI で保存したスレッド下書きをクリックしても編集画面が開けない現象が発生しています。

X の初期データ内で `responsive_web_composer_v2_enabled` フラグが未指定（既定 `false`）になっていることが原因です。これにより Composer V1 が使われ、スレッド下書きがクリックできない表示になっています（`pro.x.com` 側ではこの問題は確認されていません）。

この拡張機能は `document_start`（`MAIN` world）で `window.__INITIAL_DATA__.featureSwitchPayload.features.responsive_web_composer_v2_enabled` の1フラグだけを `true` に設定し、X 側に同梱されている Composer V2 を有効化します。構成ファイルは `extension/manifest.json` と `extension/content.js` のみでコード量も小さいため、導入前に中身を直接確認できます。

- 変更する設定: `responsive_web_composer_v2_enabled` フラグ1つのみ
- 書き込み系処理: なし（投稿・予約・保存・削除・外部通信はいずれも行いません）
- 対象ドメイン: `https://x.com/*` / `https://pro.x.com/*` のみ
- 追加権限: なし（`manifest.json` に `permissions` の指定はありません）

## インストール方法

### Release の ZIP から導入する（推奨）

1. [最新の Release ページ](https://github.com/nayuengin/x-web-draft-fix/releases/latest) から、拡張機能用 ZIP（`x-web-draft-fix-v*.zip`、Assets 内の `Source code` ではない方）をダウンロードして解凍します。解凍したフォルダの直下に `manifest.json` と `content.js` が入っています。
2. Chrome のアドレスバーに `chrome://extensions` と入力して開きます。
3. 画面右上の「デベロッパー モード」（Developer mode）を ON にします。
4. 左上の「パッケージ化されていない拡張機能を読み込む」（Load unpacked）をクリックし、手順 1 で解凍したフォルダをそのまま選びます（フォルダ直下に `manifest.json` がある場所を指定してください）。
5. `x.com` を再読み込みし、保存済みのスレッド下書きをクリックして編集画面が開けるか確認します。

### リポジトリから導入する（`git clone` など）

リポジトリごと取得して導入する場合は、`git clone` または右上の「Code」→「Download ZIP」で取得したうえで、Chrome の「パッケージ化されていない拡張機能を読み込む」からリポジトリ内の `extension` フォルダを指定してください（リポジトリ全体ではなく、中の `extension` フォルダを選びます）。

```bash
git clone https://github.com/nayuengin/x-web-draft-fix.git
```

## 無効化・削除方法

X 側で不具合が修正されたら、無効化・削除を推奨します。

- 一時的に止める場合: `chrome://extensions` を開き、「X Draft Editor Fix (Temporary)」のスイッチを OFF にして `x.com`（開いている場合は `pro.x.com` も）を再読み込みします。
- 削除する場合: `chrome://extensions` で「X Draft Editor Fix (Temporary)」の「削除」（Remove）をクリックし、`x.com`（開いている場合は `pro.x.com` も）を再読み込みします。不要になったローカルのフォルダも削除して構いません。

---

## English Summary

A minimal, temporary Chrome extension that restores clicking saved thread drafts to open the editor on X's web UI (`x.com`).

> [!WARNING]
> **Disclaimer & Important Notice**
>
> - **Temporary band-aid workaround only**: This addresses an issue affecting only the web version of X (`x.com`) observed since around December 23, 2026 (this issue was not observed on X Pro / `pro.x.com`).
> - **Short-lived by nature**: Upcoming X updates may fix the bug, break this extension, or render it unnecessary.
> - **Use at your own risk**: This software is provided as-is. The author (nayuengin) assumes no responsibility or liability whatsoever for any issues or damages resulting from using this extension.
> - **What it does**: At `document_start` (`MAIN` world), it sets only a single feature flag (`responsive_web_composer_v2_enabled = true`) to enable X's built-in Composer V2. It performs no write operations (no posting, scheduling, saving, or deleting), is restricted strictly to `https://x.com/*` and `https://pro.x.com/*`, and requests no additional Chrome permissions.
> - **Removal recommended**: Once X fixes the issue on their side, disabling and removing this extension is recommended.

### Quick Install

1. Download the extension ZIP (`x-web-draft-fix-v*.zip`, not `Source code`) from the [latest Release](https://github.com/nayuengin/x-web-draft-fix/releases/latest) and extract it. The extracted folder contains `manifest.json` and `content.js` directly at its root.
2. Open `chrome://extensions` in Chrome.
3. Enable **Developer mode** in the top-right corner.
4. Click **Load unpacked** and select the extracted folder directly.
5. Reload `x.com` and verify that saved thread drafts can be clicked to open the editor.

Alternatively, you can run `git clone https://github.com/nayuengin/x-web-draft-fix.git` (or **Code** -> **Download ZIP**) and select the `extension` subfolder when loading unpacked.

### Disable / Remove

Open `chrome://extensions`, toggle **X Draft Editor Fix (Temporary)** off to disable it or click **Remove** to uninstall it, then reload `x.com` (and `pro.x.com` if open).

## License

[MIT License](LICENSE) © 2026 nayuengin
