<script lang="ts">
	let { data } = $props();
</script>

<h1>Todo App</h1>

{#if data.user}
	<p>ようこそ、{data.user.name}さん！</p>
	<a href="/todos">Todo一覧へ</a>
{:else}
	<p>メール/パスワード認証付きTodoアプリです。</p>
	<div>
		<a href="/login">ログイン</a>
		<a href="/signup">新規登録</a>
	</div>
{/if}
