<script lang="ts">
	import { enhance } from '$app/forms';

	let { data, form } = $props();
</script>

<h1>Todos</h1>

<form method="POST" action="?/add" use:enhance>
	<div class="add-form">
		<input name="title" placeholder="新しいTodoを入力..." required />
		<button type="submit">追加</button>
	</div>
	{#if form?.error}
		<p class="error">{form.error}</p>
	{/if}
</form>

{#if data.todos.length === 0}
	<p class="empty">Todoはまだありません</p>
{:else}
	<ul>
		{#each data.todos as todo (todo.id)}
			<li class:completed={todo.completed}>
				<form method="POST" action="?/toggle" use:enhance>
					<input type="hidden" name="id" value={todo.id} />
					<button type="submit" class="toggle">
						{todo.completed ? '✓' : '○'}
					</button>
				</form>

				<span class="title">{todo.title}</span>

				<form method="POST" action="?/delete" use:enhance>
					<input type="hidden" name="id" value={todo.id} />
					<button type="submit" class="delete">✕</button>
				</form>
			</li>
		{/each}
	</ul>
{/if}

<style>
	.add-form {
		display: flex;
		gap: 0.5rem;
	}

	.add-form input {
		flex: 1;
		padding: 0.5rem;
		border: 1px solid #ccc;
		border-radius: 4px;
	}

	.add-form button {
		padding: 0.5rem 1rem;
		background: #333;
		color: white;
		border: none;
		border-radius: 4px;
		cursor: pointer;
	}

	ul {
		list-style: none;
		padding: 0;
		margin-top: 1rem;
	}

	li {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		padding: 0.5rem 0;
		border-bottom: 1px solid #eee;
	}

	.completed .title {
		text-decoration: line-through;
		opacity: 0.5;
	}

	.toggle {
		background: none;
		border: none;
		font-size: 1.2rem;
		cursor: pointer;
		padding: 0;
		width: 2rem;
	}

	.title {
		flex: 1;
	}

	.delete {
		background: none;
		border: none;
		color: #c00;
		cursor: pointer;
		font-size: 1rem;
		padding: 0 0.25rem;
	}

	.error {
		color: red;
		margin: 0.5rem 0 0;
	}

	.empty {
		color: #999;
		text-align: center;
		margin-top: 2rem;
	}
</style>
