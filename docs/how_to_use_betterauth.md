better-auth は、TypeScript向けの認証・認可ライブラリで、メール/パスワード認証、ソーシャルログイン、セッション管理、組織管理、2FAなどをプラグイン込みで統合的に扱える仕組みです。 [svelte](https://svelte.dev/docs/svelte/context)
使い方の本質は、「サーバー側で `auth` インスタンスを作る」「DBを接続する」「`/api/auth/*` にハンドラをマウントする」「クライアント側で `createAuthClient` からAPIを呼ぶ」という4段構成です。 [github](https://github.com/sveltejs/svelte/issues/16997)

## まず全体像

better-auth はフレームワーク非依存で、TypeScriptアプリに認証基盤を組み込むためのライブラリです。 [svelte](https://svelte.dev/docs/svelte/context)
公式ドキュメントでは、標準機能としてメール/パスワード認証、ソーシャルサインオン、アカウントとセッション管理、レート制限、DB管理、Organization、2FA、各種プラグインを提供すると説明されています。 [svelte](https://svelte.dev/docs/svelte/context)

SvelteKitとの相性もよく、最近のSvelte CLIでも addon として導線が強化されているため、Svelte系開発者にとってかなり導入しやすい選択肢です。 [reddit](https://www.reddit.com/r/sveltejs/comments/1jm4hls/better_auth_integrates_amazingly_simple_with/)
あなたのようにTypeScript中心で設計したい場合、認証だけを雑に後付けするより、セッション・権限・組織管理まで一体で設計しやすいのが利点です。 [better-auth](https://better-auth.com/docs/plugins)

このチュートリアルでは、まず最小構成を作り、その後で保護ページ、Googleログイン、権限拡張、運用上の注意へ進みます。 [github](https://github.com/sveltejs/svelte/issues/16997)
前提として、better-auth は通常データベースを必要とし、SQLite・PostgreSQL・MySQLなどを使える一方、プラグインの多くはDB前提です。 [github](https://github.com/sveltejs/svelte/issues/16997)

## 学ぶ順番

まずは次の順番で覚えると理解しやすいです。 [svelte](https://svelte.dev/docs/svelte/context)

1. better-auth が何を保存するかを理解する、主にユーザー、アカウント、セッションです。 [github](https://github.com/sveltejs/svelte/issues/16997)
2. サーバーに `auth` を作る。 [github](https://github.com/sveltejs/svelte/issues/16997)
3. DBテーブルを作る。 [github](https://github.com/sveltejs/svelte/issues/16997)
4. `/api/auth/*` にハンドラをつなぐ。 [github](https://github.com/sveltejs/svelte/issues/16997)
5. クライアントから sign up / sign in / sign out を呼ぶ。 [github](https://github.com/sveltejs/svelte/issues/16997)
6. サーバー側でセッションを読み、ページ保護を行う。 [better-auth](https://www.better-auth.com/docs/basic-usage)

最初から全部盛りにせず、まずは「メール/パスワードでログインできる」状態を作るのが最短です。 [better-auth](https://www.better-auth.com/docs/basic-usage)
その後に Google ログイン、メール検証、パスワードリセット、Organization、2FA を足すと混乱しにくいです。 [better-auth](https://better-auth.com/docs/plugins)

## 事前理解

better-auth では、認証APIを自作するというより、ライブラリが提供する認証エンドポイント群をアプリにマウントして使う感覚です。 [reddit](https://www.reddit.com/r/sveltejs/comments/1jm4hls/better_auth_integrates_amazingly_simple_with/)
公式ドキュメントでも、`/api/auth/*` のようなキャッチオールルートを用意して、そこで Better Auth のハンドラを処理する構成が案内されています。 [github](https://github.com/sveltejs/svelte/issues/16997)

また、クライアント側は `createAuthClient` によって、ログインやサインアップ、セッション取得などを呼べるようになります。 [github](https://github.com/sveltejs/svelte/issues/16997)
この構造のおかげで、フロント側は認証APIのURLやCookie処理を毎回手書きしなくて済みます。 [reddit](https://www.reddit.com/r/sveltejs/comments/1jm4hls/better_auth_integrates_amazingly_simple_with/)

重要なのは、better-auth は「ログイン画面だけ提供するライブラリ」ではなく、「ユーザー、アカウント、セッション、プロバイダ連携、権限管理の土台」を管理する点です。 [reddit](https://www.reddit.com/r/sveltejs/comments/1jm4hls/better_auth_integrates_amazingly_simple_with/)
そのため、将来 Google ログインを追加したり、同一ユーザーに複数ログイン手段をひも付けたり、複数組織対応へ進化させたりしやすいです。 [better-auth.vercel](https://better-auth.vercel.app/docs/plugins/organization)

## 最小構成チュートリアル

ここでは SvelteKit + better-auth + PostgreSQL を想定した、いちばん基本の流れを説明します。 [svelte](https://svelte.dev/docs/svelte/context)
DBはSQLiteでも始められますが、長期運用やクラウド前提なら PostgreSQL の方が拡張しやすいです。 [github](https://github.com/sveltejs/svelte/issues/16997)

### 1. パッケージを入れる

公式インストール手順では、まず Better Auth 本体を追加します。 [github](https://github.com/sveltejs/svelte/issues/16997)
クライアントとサーバーが別プロジェクトなら両方に入れる必要がありますが、SvelteKit のように同居している構成なら通常は同一プロジェクトで足ります。 [github](https://github.com/sveltejs/svelte/issues/16997)

概念的には次のようなイメージです。

```bash
npm install better-auth
```

DBアダプタやORM連携を使う場合は、その組み合わせも追加します。 [github](https://github.com/sveltejs/svelte/issues/16997)
公式では、組み込みDB対応だけでなく ORM アダプタも用意されていると説明されています。 [github](https://github.com/sveltejs/svelte/issues/16997)

### 2. 環境変数を用意する

公式ドキュメントでは `.env` に secret と base URL を設定するよう案内されています。 [github](https://github.com/sveltejs/svelte/issues/16997)
secret は暗号化やハッシュに使う重要値で、32文字以上・高エントロピーが必要です。 [github](https://github.com/sveltejs/svelte/issues/16997)

例です。

```env
BETTER_AUTH_SECRET=十分に長くランダムな文字列
BETTER_AUTH_URL=http://localhost:5173
DATABASE_URL=postgres://postgres:postgres@localhost:5432/app
```

secret は `openssl rand -base64 32` などで生成でき、将来ローテーションしたい場合は複数シークレットを扱う仕組みもあります。 [github](https://github.com/sveltejs/svelte/issues/16997)
本番では `BETTER_AUTH_URL` はデプロイ先の正しいHTTPS URLにする必要があります。 [github](https://github.com/sveltejs/svelte/issues/16997)

### 3. `auth.ts` を作る

公式では `auth.ts` を project root、`lib/`、`utils/`、または `src/lib/` などに置き、`auth` という名前で export するよう説明されています。 [github](https://github.com/sveltejs/svelte/issues/16997)
ここが認証設定の中心になります。 [github](https://github.com/sveltejs/svelte/issues/16997)

最小イメージはこうです。

```ts
// src/lib/server/auth.ts
import { betterAuth } from "better-auth";

export const auth = betterAuth({
  // database: ...
});
```

ここにDB設定、認証方式、ソーシャルプロバイダ、プラグインを足していきます。 [svelte](https://svelte.dev/docs/svelte/context)
将来的に認証周りの変更点を1ファイルに集約できるのが大きな利点です。 [github](https://github.com/sveltejs/svelte/issues/16997)

### 4. データベースを接続する

公式では Better Auth はユーザーデータ保存のためにDBを必要とし、SQLite、PostgreSQL、MySQLなどが使えると説明されています。 [github](https://github.com/sveltejs/svelte/issues/16997)
また、スキーマ管理のためのCLIがあり、テーブル生成やマイグレーション作成を支援します。 [github](https://github.com/sveltejs/svelte/issues/16997)

詳細なアダプタごとのコードは利用DBで変わりますが、考え方は共通です。

```ts
// src/lib/server/auth.ts
import { betterAuth } from "better-auth";
// import { db } from "./db";

export const auth = betterAuth({
  database: /* db */
});
```

もしKysely系の組み込みアダプタを使うなら、CLIの `migrate` で必要テーブルを直接作れると公式は述べています。 [github](https://github.com/sveltejs/svelte/issues/16997)
ORMを使う場合は、CLIでスキーマ生成してから手動適用する流れが基本です。 [github](https://github.com/sveltejs/svelte/issues/16997)

### 5. 必要なテーブルを作る

公式では Better Auth 付属CLIに `generate` と `migrate` があり、必要なスキーマ作成を支援すると説明されています。 [github](https://github.com/sveltejs/svelte/issues/16997)
`generate` はORMスキーマやSQLマイグレーションの生成、`migrate` はKyselyアダプタ向けに直接DBへ反映する用途です。 [github](https://github.com/sveltejs/svelte/issues/16997)

ここは「ログイン画面を作る前にDBの器を作る」工程です。 [github](https://github.com/sveltejs/svelte/issues/16997)
認証系はテーブル構造が複雑になりやすいので、自前でゼロから設計するより、ライブラリの生成物に乗る方が安全です。 [svelte](https://svelte.dev/docs/svelte/context)

### 6. 認証ハンドラを `/api/auth/*` にマウントする

公式では、Better Auth のAPIリクエストを処理するため、サーバー側に `/api/auth/*` を処理するキャッチオールルートが必要とされています。 [github](https://github.com/sveltejs/svelte/issues/16997)
これは最重要ポイントで、ここがないとクライアントからログイン操作を呼んでも受け口がありません。 [github](https://github.com/sveltejs/svelte/issues/16997)

SvelteKitでは概念的に次のような構成になります。

```ts
// src/routes/api/auth/[...all]/+server.ts
import { auth } from "$lib/server/auth";

export async function GET(event) {
  return auth.handler(event.request);
}

export async function POST(event) {
  return auth.handler(event.request);
}
```

実際のSvelteKit用ヘルパーや event からの変換は導入バージョンによって少し違う可能性があるため、最終的には現行の framework guide を確認するのが安全です。 [awingender](https://awingender.com/blog/better-auth-svelte-5-authentication/)
ただし構造としては「SvelteKitの catch-all route で Better Auth に request を渡す」でほぼ合っています。 [github](https://github.com/sveltejs/svelte/issues/16997)

### 7. クライアントを作る

公式では、クライアント側ではフレームワーク用の `createAuthClient` を import し、必要なら auth サーバーの base URL を渡してクライアントを作ると説明されています。 [github](https://github.com/sveltejs/svelte/issues/16997)
同一ドメイン配下なら base URL を省略できる場合もあります。 [github](https://github.com/sveltejs/svelte/issues/16997)

概念例です。

```ts
// src/lib/auth-client.ts
import { createAuthClient } from "better-auth/svelte";

export const authClient = createAuthClient({
  // baseURL: "http://localhost:5173/api/auth"
});
```

このクライアントを使って、サインアップ、サインイン、サインアウト、セッション参照などを行います。 [better-auth](https://www.better-auth.com/docs/basic-usage)
Reactだけでなく各種フレームワーク向けのクライアントが用意されているのが Better Auth の強みです。 [svelte](https://svelte.dev/docs/svelte/context)

## 最初の認証機能

ここからは、実際に「ユーザー登録」「ログイン」「ログアウト」を作ります。 [better-auth](https://www.better-auth.com/docs/basic-usage)
最小機能だけでも、かなり本格的なアプリの骨格になります。 [svelte](https://svelte.dev/docs/svelte/context)

### 8. メール/パスワード認証を有効化する

公式の Basic Usage では、Better Auth はメール/パスワード認証を組み込みでサポートすると説明されています。 [better-auth](https://www.better-auth.com/docs/basic-usage)
そのため、`auth` 設定で email/password を有効化します。 [better-auth](https://www.better-auth.com/docs/basic-usage)

イメージ例です。

```ts
// src/lib/server/auth.ts
import { betterAuth } from "better-auth";

export const auth = betterAuth({
  database: /* db */,
  emailAndPassword: {
    enabled: true
  }
});
```

これで少なくとも「資格情報ベースの認証を受け付ける」準備が整います。 [better-auth](https://www.better-auth.com/docs/basic-usage)
実運用ではこの後、メール検証、パスワード再設定、レート制限、監査ログまで検討するとよいです。 [better-auth](https://better-auth.com/docs/infrastructure/getting-started)

### 9. サインアップ画面を作る

クライアントからは auth client 経由でサインアップ処理を呼びます。 [better-auth](https://www.better-auth.com/docs/basic-usage)
細かなメソッド名はバージョン差分がありうるため、ここでは代表的な構造を示します。 [awingender](https://awingender.com/blog/better-auth-svelte-5-authentication/)

```svelte
<script lang="ts">
  import { authClient } from "$lib/auth-client";

  let name = "";
  let email = "";
  let password = "";
  let error = "";
  let success = "";

  async function signUp() {
    error = "";
    success = "";

    const result = await authClient.signUp.email({
      name,
      email,
      password
    });

    if (result.error) {
      error = result.error.message ?? "登録に失敗しました";
      return;
    }

    success = "登録できました";
  }
</script>

<input bind:value={name} placeholder="名前" />
<input bind:value={email} type="email" placeholder="メールアドレス" />
<input bind:value={password} type="password" placeholder="パスワード" />
<button on:click={signUp}>新規登録</button>

{#if error}<p>{error}</p>{/if}
{#if success}<p>{success}</p>{/if}
```

登録時に入力バリデーションを別途入れるとUXが大きく改善します。 [github](https://github.com/vanbenj/better-auth-sveltekit5-example)
SvelteKitならフォームライブラリと組み合わせる構成も一般的です。 [github](https://github.com/vanbenj/better-auth-sveltekit5-example)

### 10. ログイン画面を作る

ログインも同様に auth client から呼びます。 [better-auth](https://www.better-auth.com/docs/basic-usage)

```svelte
<script lang="ts">
  import { authClient } from "$lib/auth-client";

  let email = "";
  let password = "";
  let error = "";

  async function signIn() {
    error = "";

    const result = await authClient.signIn.email({
      email,
      password
    });

    if (result.error) {
      error = result.error.message ?? "ログインに失敗しました";
      return;
    }

    window.location.href = "/dashboard";
  }
</script>

<input bind:value={email} type="email" placeholder="メールアドレス" />
<input bind:value={password} type="password" placeholder="パスワード" />
<button on:click={signIn}>ログイン</button>

{#if error}<p>{error}</p>{/if}
```

better-auth はセッション管理も担うため、成功後はCookieベースで継続ログイン状態を維持する構成が基本になります。 [reddit](https://www.reddit.com/r/sveltejs/comments/1jm4hls/better_auth_integrates_amazingly_simple_with/)
そのため「ログインAPIを作る」「セッションCookieを別実装する」「セッション参照APIを作る」という分断が起きにくいです。 [reddit](https://www.reddit.com/r/sveltejs/comments/1jm4hls/better_auth_integrates_amazingly_simple_with/)

### 11. ログアウトを作る

ログアウトもクライアントメソッドで行います。 [github](https://github.com/sveltejs/svelte/issues/16997)

```svelte
<script lang="ts">
  import { authClient } from "$lib/auth-client";

  async function signOut() {
    await authClient.signOut();
    window.location.href = "/";
  }
</script>

<button on:click={signOut}>ログアウト</button>
```

これで「登録」「ログイン」「ログアウト」の最小セットが完成です。 [better-auth](https://www.better-auth.com/docs/basic-usage)
認証基盤の最初の山はここまでで越えられます。 [github](https://github.com/sveltejs/svelte/issues/16997)

## セッションを読む

次に大事なのは、「今ログインしているユーザーが誰か」をサーバー側で取得することです。 [svelte](https://svelte.dev/docs/svelte/context)
これができると、保護ページやSSRレンダリングが自然に書けます。 [svelte](https://svelte.dev/docs/svelte/context)

### 12. セッション取得の考え方

better-auth はアカウント管理だけでなくセッション管理も含むため、リクエストに紐づくユーザー情報を取得してSSRに流し込みやすいです。 [reddit](https://www.reddit.com/r/sveltejs/comments/1jm4hls/better_auth_integrates_amazingly_simple_with/)
SvelteKitでは通常 `hooks.server.ts` や `+layout.server.ts`、`+page.server.ts` でセッションを読む構成が相性よいです。 [awingender](https://awingender.com/blog/better-auth-svelte-5-authentication/)

概念例です。

```ts
// src/hooks.server.ts
import type { Handle } from "@sveltejs/kit";
import { auth } from "$lib/server/auth";

export const handle: Handle = async ({ event, resolve }) => {
  const session = await auth.api.getSession({
    headers: event.request.headers
  });

  event.locals.session = session;
  return resolve(event);
};
```

このパターンだと、全リクエストで `event.locals.session` を見られるようになります。 [awingender](https://awingender.com/blog/better-auth-svelte-5-authentication/)
SvelteKitの保護ページ実装ではかなり定番の流れです。 [github](https://github.com/vanbenj/better-auth-sveltekit5-example)

### 13. ログイン必須ページを保護する

SSR側でセッションがなければリダイレクトするだけで、ページ保護ができます。 [github](https://github.com/vanbenj/better-auth-sveltekit5-example)

```ts
// src/routes/dashboard/+page.server.ts
import { redirect } from "@sveltejs/kit";

export async function load({ locals }) {
  if (!locals.session) {
    throw redirect(302, "/login");
  }

  return {
    user: locals.session.user
  };
}
```

この方式の利点は、ブラウザで一瞬だけ秘密ページが見えるようなクライアント側ガードを避けやすい点です。 [github](https://github.com/vanbenj/better-auth-sveltekit5-example)
SSRベースで保護すると、セキュリティもUXも安定しやすいです。 [awingender](https://awingender.com/blog/better-auth-svelte-5-authentication/)

## Googleログインを追加する

better-auth の魅力は、メール/パスワードからソーシャルログインへ比較的滑らかに拡張できることです。 [better-auth](https://www.better-auth.com/docs/basic-usage)
公式の Basic Usage や移行ガイドでも GitHub や Google などの social providers が設定できる例が示されています。 [authjs](https://authjs.dev/getting-started/migrate-to-better-auth)

### 14. プロバイダ情報を設定する

Google OAuth を使うには、Google Cloud Consoleで OAuth クライアントを作成し、client ID と client secret を取得して環境変数に置きます。 [awingender](https://awingender.com/blog/better-auth-svelte-5-authentication/)
そのうえで `auth.ts` に social provider を設定します。 [authjs](https://authjs.dev/getting-started/migrate-to-better-auth)

```env
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...
```

```ts
// src/lib/server/auth.ts
import { betterAuth } from "better-auth";

export const auth = betterAuth({
  database: /* db */,
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!
    }
  }
});
```

移行ガイドでも GitHub provider を同様の形で設定する例が示されています。 [authjs](https://authjs.dev/getting-started/migrate-to-better-auth)
Googleでも考え方は同じです。 [awingender](https://awingender.com/blog/better-auth-svelte-5-authentication/)

### 15. Googleログインボタンを作る

クライアント側から provider 名を指定してログインを開始します。 [awingender](https://awingender.com/blog/better-auth-svelte-5-authentication/)

```svelte
<script lang="ts">
  import { authClient } from "$lib/auth-client";

  async function signInWithGoogle() {
    await authClient.signIn.social({
      provider: "google",
      callbackURL: "/dashboard"
    });
  }
</script>

<button on:click={signInWithGoogle}>
  Googleでログイン
</button>
```

外部プロバイダから戻った後、既存ユーザーなら既存レコードを再利用し、必要なセッションも作られるのが Better Auth の強みです。 [reddit](https://www.reddit.com/r/sveltejs/comments/1jm4hls/better_auth_integrates_amazingly_simple_with/)
「メール/パスワード」「Google」など複数ログイン手段を同じユーザー軸にまとめやすいのも運用上ありがたい点です。 [reddit](https://www.reddit.com/r/sveltejs/comments/1jm4hls/better_auth_integrates_amazingly_simple_with/)

## よく使う追加機能

better-auth は最小ログインだけでも使えますが、実務では次の機能がよく必要になります。 [better-auth](https://better-auth.com/docs/plugins)
しかも多くはプラグインや標準機能で足せます。 [better-auth](https://better-auth.com/docs/plugins)

### 16. メール検証

新規登録後にメール確認を求めると、偽メールアドレス登録を減らしやすいです。 [better-auth](https://better-auth.com/docs/infrastructure/getting-started)
本番運用では、未確認メールのまま重要操作をさせない設計が一般的です。 [better-auth](https://better-auth.com/docs/infrastructure/getting-started)

### 17. パスワードリセット

「ログインできない」が運用で一番多い問い合わせなので、早めに入れる価値があります。 [github](https://github.com/vanbenj/better-auth-sveltekit5-example)
SvelteKit の実装例でも password reset を含むサンプルが公開されています。 [github](https://github.com/vanbenj/better-auth-sveltekit5-example)

### 18. 2FA

公式 docs では Better Auth は 2FA にも対応すると紹介されています。 [svelte](https://svelte.dev/docs/svelte/context)
管理画面や社内向けアプリでは、権限の高いユーザーだけでも2FAを有効化するのが有効です。 [svelte](https://svelte.dev/docs/svelte/context)

### 19. 組織管理と権限制御

公式の plugins 一覧では、Organization、Admin、SSO、SCIM などが提供されています。 [better-auth](https://better-auth.com/docs/plugins)
特に Organization プラグインは、チーム・メンバー・ロール・権限管理を扱うため、SaaSや社内ツールで非常に実用的です。 [better-auth.vercel](https://better-auth.vercel.app/docs/plugins/organization)

## Organization の使い方

もし個人アプリではなく、チーム単位の利用を想定するなら Organization プラグインが重要です。 [better-auth.vercel](https://better-auth.vercel.app/docs/plugins/organization)
これは「1ユーザー=1人格」だけでなく、「ユーザーが複数組織に所属し、組織ごとに権限が違う」世界を扱うための仕組みです。 [better-auth.vercel](https://better-auth.vercel.app/docs/plugins/organization)

### 20. プラグインを有効化する

公式例では `organization()` を `plugins` に加えます。 [github](https://github.com/better-auth/better-auth/blob/723a4f4dde3365001bc0c6e4c554950a2e83374b/docs/content/docs/plugins/organization.mdx)

```ts
import { betterAuth } from "better-auth";
import { organization } from "better-auth/plugins";

export const auth = betterAuth({
  database: /* db */,
  plugins: [
    organization()
  ]
});
```

プラグイン追加後は必要なテーブルやフィールドをマイグレーションでDBへ反映する必要があります。 [better-auth.vercel](https://better-auth.vercel.app/docs/plugins/organization)
認証系プラグインは「コードだけ追加して終わり」ではなく「スキーマも増える」と覚えるとよいです。 [better-auth.vercel](https://better-auth.vercel.app/docs/plugins/organization)

### 21. 組織作成制御やフックを入れる

Organization プラグインでは、誰が組織を作れるか、作成前後に何をするかをカスタマイズできます。 [github](https://github.com/better-auth/better-auth/blob/723a4f4dde3365001bc0c6e4c554950a2e83374b/docs/content/docs/plugins/organization.mdx)
公式例では、サブスクリプションプランが `pro` のユーザーだけ組織を作れるようにしたり、作成後にデフォルトリソースを用意したりできます。 [github](https://github.com/better-auth/better-auth/blob/723a4f4dde3365001bc0c6e4c554950a2e83374b/docs/content/docs/plugins/organization.mdx)

```ts
import { betterAuth } from "better-auth";
import { organization } from "better-auth/plugins";

export const auth = betterAuth({
  plugins: [
    organization({
      allowUserToCreateOrganization: async (user) => {
        const subscription = await getSubscription(user.id);
        return subscription.plan === "pro";
      },
      organizationCreation: {
        disabled: false,
        beforeCreate: async ({ organization, user }, request) => {
          return {
            data: {
              ...organization,
              metadata: {
                createdBy: user.id
              }
            }
          };
        },
        afterCreate: async ({ organization, member, user }, request) => {
          await setupDefaultResources(organization.id);
        }
      }
    })
  ]
});
```

この仕組みがあると、「認証」と「SaaSの契約ロジック」や「初期セットアップ」をつなぎ込みやすいです。 [github](https://github.com/better-auth/better-auth/blob/723a4f4dde3365001bc0c6e4c554950a2e83374b/docs/content/docs/plugins/organization.mdx)
つまり better-auth は単なるログイン部品ではなく、業務ロジックの入口としても機能します。 [github](https://github.com/better-auth/better-auth/blob/723a4f4dde3365001bc0c6e4c554950a2e83374b/docs/content/docs/plugins/organization.mdx)

## 実務での設計パターン

ここからは、チュートリアルを少し超えて、実務で失敗しにくい設計をまとめます。 [better-auth](https://better-auth.com/docs/plugins)
TypeScript中心のプロジェクトほど、最初に方針を決める価値があります。 [svelte](https://svelte.dev/docs/svelte/context)

### 22. `hooks.server.ts` でセッション解決を一元化する

毎ページでセッション取得を書くより、共通フックで `locals.session` に入れる方が管理しやすいです。 [github](https://github.com/vanbenj/better-auth-sveltekit5-example)
保護ルート、ナビゲーション表示、監査ログ、権限制御の基盤にもなります。 [github](https://github.com/vanbenj/better-auth-sveltekit5-example)

### 23. 認可は「ログイン有無」と「権限」を分ける

「ログインしているか」と「何をしてよいか」は別問題です。 [better-auth.vercel](https://better-auth.vercel.app/docs/plugins/organization)
better-auth の Organization や Admin 系プラグインを使うと、後者を段階的に強化しやすいです。 [better-auth](https://better-auth.com/docs/plugins)

### 24. 認証ページだけCSR、保護ページはSSR基準で守る

ログインフォーム自体はクライアント主導でもよいですが、保護ページの可否判定はサーバー側で行う方が安定します。 [awingender](https://awingender.com/blog/better-auth-svelte-5-authentication/)
SvelteKit の強みはSSR前提のルート制御なので、そこを活かすと実装が自然です。 [awingender](https://awingender.com/blog/better-auth-svelte-5-authentication/)

### 25. 将来ソーシャルログインを入れる前提で user モデルを扱う

最初は email/password だけでも、後で Google や GitHub を足したくなることが多いです。 [authjs](https://authjs.dev/getting-started/migrate-to-better-auth)
better-auth はそこを見越した設計になっているため、初期段階から「アカウント連携前提」で考えると移行が楽です。 [reddit](https://www.reddit.com/r/sveltejs/comments/1jm4hls/better_auth_integrates_amazingly_simple_with/)

## よくあるつまずき

### 26. `BETTER_AUTH_URL` が違う

ローカルでは動くのにOAuthコールバックだけ失敗する、Cookieが付かない、リダイレクト先が変になる、といった問題は base URL 設定ミスが多いです。 [awingender](https://awingender.com/blog/better-auth-svelte-5-authentication/)
開発・本番でURLが違うなら、環境変数を厳密に分けるべきです。 [github](https://github.com/sveltejs/svelte/issues/16997)

### 27. catch-all route がない

`/api/auth/*` のハンドラを作っていないと、クライアントメソッドを呼んでも認証APIに到達できません。 [github](https://github.com/sveltejs/svelte/issues/16997)
このミスは初回導入時にかなり多いです。 [github](https://github.com/sveltejs/svelte/issues/16997)

### 28. DBスキーマを適用していない

`auth.ts` だけ書いても、必要テーブルがなければ登録やログインは動きません。 [github](https://github.com/sveltejs/svelte/issues/16997)
CLIによる `generate` / `migrate` を忘れないのが重要です。 [github](https://github.com/sveltejs/svelte/issues/16997)

### 29. OAuthのコールバックURLがずれている

GoogleやGitHub側に登録した callback URL と、実際の auth サーバーのURLが一致していないと失敗します。 [authjs](https://authjs.dev/getting-started/migrate-to-better-auth)
これはプロバイダ設定の定番トラブルです。 [awingender](https://awingender.com/blog/better-auth-svelte-5-authentication/)

### 30. UI入力値のバリデーションを後回しにしている

認証の本質はサーバーですが、UIの質はフォームバリデーションで大きく変わります。 [github](https://github.com/vanbenj/better-auth-sveltekit5-example)
SvelteKitではフォームライブラリやZodと組み合わせると扱いやすいです。 [github](https://github.com/vanbenj/better-auth-sveltekit5-example)

## 段階的な完成形

better-auth を導入するなら、次のような3段階で育てるのが現実的です。 [better-auth](https://better-auth.com/docs/plugins)

### フェーズ1

- メール/パスワード登録。 [better-auth](https://www.better-auth.com/docs/basic-usage)
- ログイン/ログアウト。 [better-auth](https://www.better-auth.com/docs/basic-usage)
- サーバー側セッション取得。 [reddit](https://www.reddit.com/r/sveltejs/comments/1jm4hls/better_auth_integrates_amazingly_simple_with/)
- ログイン必須ページ保護。 [github](https://github.com/vanbenj/better-auth-sveltekit5-example)

### フェーズ2

- GoogleまたはGitHubログイン追加。 [authjs](https://authjs.dev/getting-started/migrate-to-better-auth)
- メール検証。 [better-auth](https://better-auth.com/docs/infrastructure/getting-started)
- パスワードリセット。 [github](https://github.com/vanbenj/better-auth-sveltekit5-example)
- 監査やセキュリティ強化の検討。 [better-auth](https://better-auth.com/docs/infrastructure/getting-started)

### フェーズ3

- Organizationプラグインでチーム管理。 [better-auth.vercel](https://better-auth.vercel.app/docs/plugins/organization)
- 権限ロール設計。 [better-auth.vercel](https://better-auth.vercel.app/docs/plugins/organization)
- 2FAやSSOの導入。 [better-auth](https://better-auth.com/docs/plugins)
- 契約プランと組織作成制御の統合。 [github](https://github.com/better-auth/better-auth/blob/723a4f4dde3365001bc0c6e4c554950a2e83374b/docs/content/docs/plugins/organization.mdx)

この順番にすると、早い段階で動くものを作りつつ、将来のSaaS化にも備えられます。 [github](https://github.com/better-auth/better-auth/blob/723a4f4dde3365001bc0c6e4c554950a2e83374b/docs/content/docs/plugins/organization.mdx)
あなたのようにTypeScriptで堅実に積み上げたい場合、この「最小→拡張」の流れがかなり相性がよいです。

## SvelteKit向けのおすすめ構成

SvelteKitで始めるなら、ファイル分けは次のようにすると見通しがよいです。 [awingender](https://awingender.com/blog/better-auth-svelte-5-authentication/)

- `src/lib/server/auth.ts`、better-auth本体設定。 [github](https://github.com/sveltejs/svelte/issues/16997)
- `src/lib/auth-client.ts`、クライアントAPI。 [github](https://github.com/sveltejs/svelte/issues/16997)
- `src/routes/api/auth/[...all]/+server.ts`、catch-all route。 [github](https://github.com/sveltejs/svelte/issues/16997)
- `src/hooks.server.ts`、セッションを `locals` に注入。 [awingender](https://awingender.com/blog/better-auth-svelte-5-authentication/)
- `src/routes/login/+page.svelte`、ログインUI。 [awingender](https://awingender.com/blog/better-auth-svelte-5-authentication/)
- `src/routes/signup/+page.svelte`、新規登録UI。 [awingender](https://awingender.com/blog/better-auth-svelte-5-authentication/)
- `src/routes/dashboard/+page.server.ts`、認証保護。 [github](https://github.com/vanbenj/better-auth-sveltekit5-example)

この配置にしておくと、「認証設定」「クライアント呼び出し」「SSRでの保護」がきれいに分離されます。 [github](https://github.com/vanbenj/better-auth-sveltekit5-example)
保守もしやすく、将来的に Google や Organization を足すときも変更箇所が明確です。 [github](https://github.com/better-auth/better-auth/blob/723a4f4dde3365001bc0c6e4c554950a2e83374b/docs/content/docs/plugins/organization.mdx)

## 最後に押さえるべきこと

better-auth の価値は、ログイン機能を短く書けることより、認証・セッション・拡張機能を一つの枠組みで管理できる点にあります。 [reddit](https://www.reddit.com/r/sveltejs/comments/1jm4hls/better_auth_integrates_amazingly_simple_with/)
特に TypeScript + SvelteKit の文脈では、SSR保護、クライアント呼び出し、OAuth拡張、組織管理へ自然につながるのが大きな利点です。 [better-auth.vercel](https://better-auth.vercel.app/docs/plugins/organization)

もし次に進めるなら、あなた向けには「SvelteKit + PostgreSQL + better-auth で、メール/パスワード + Googleログイン + 保護ルートまで動く最小実装」を、実ファイル構成つきで1つの完成サンプルとして書くのが一番役立つと思います。 [github](https://github.com/vanbenj/better-auth-sveltekit5-example)
必要なら次にそれを、`src/routes` や `hooks.server.ts` まで含めた“コピペしやすい完全版チュートリアル”として書きますか。
