function escapeHtml(input: string): string {
	return input.replace(/[&<>"']/g, (char) => {
		switch (char) {
			case "&":
				return "&amp;";
			case "<":
				return "&lt;";
			case ">":
				return "&gt;";
			case '"':
				return "&quot;";
			default:
				return "&#39;";
		}
	});
}

function codeBlockMarker(index: number): string {
	return `@@CODEBLOCK_${index}@@`;
}

/**
 * 아주 가벼운 마크다운 렌더러. 사용자가 볼 텍스트는 항상 이스케이프한 뒤
 * 허용된 태그로만 감싸므로 임의 HTML이 주입될 수 없습니다.
 */
export function renderMarkdownLite(text: string): string {
	const codeBlocks: string[] = [];
	let working = text.replace(/```(?:[a-zA-Z0-9_-]*\n)?([\s\S]*?)```/g, (_match, code: string) => {
		codeBlocks.push(code.replace(/\n$/, ""));
		return codeBlockMarker(codeBlocks.length - 1);
	});

	working = escapeHtml(working);
	working = working.replace(/`([^`\n]+)`/g, '<code class="inline-code">$1</code>');
	working = working.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
	working = working.replace(/(?<!\*)\*([^*\n]+)\*(?!\*)/g, "<em>$1</em>");
	working = working.replace(/\n/g, "<br/>");

	codeBlocks.forEach((code, index) => {
		working = working
			.split(codeBlockMarker(index))
			.join(`<pre class="code-block"><code>${escapeHtml(code)}</code></pre>`);
	});

	return working;
}
