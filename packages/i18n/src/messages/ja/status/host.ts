import type { PartialTranslation } from "../../../message";
import type { messages as source } from "../../en/status/host";

export const messages = {
  "status.host.registered": "この MesthiBot を WebRTC アクセス用に登録しました。",
  "status.host.keyRotated": "サーバーキーを変更しました。ペアリング済みのデバイスはそのままです。",
  "status.host.identityUpdated": "サーバーの ID を更新しました。",
  "status.host.starting": "WebRTC ホストを起動しています…",
  "status.host.ready": "この MesthiBot は WebRTC 接続の準備ができています。",
  "status.host.signalLost": "現在、ほかのデバイスからこの MesthiBot に接続できません。再接続しています。",
  "status.host.stopping": "この MesthiBot を非公開にしています…",
  "status.host.private": "この MesthiBot は非公開です。",
  "status.host.removed": "この MesthiBot はアカウントから削除されました。共有するには、もう一度公開してください。",
} as const satisfies PartialTranslation<typeof source>;
