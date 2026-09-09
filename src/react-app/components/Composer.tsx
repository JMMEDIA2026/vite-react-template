import { useRef, useState } from "react";
import type { KeyboardEvent } from "react";

interface ComposerProps {
	onSend: (text: string) => void;
	onStop: () => void;
	isStreaming: boolean;
	disabled?: boolean;
}

export default function Composer({ onSend, onStop, isStreaming, disabled }: ComposerProps) {
	const [value, setValue] = useState("");
	const textareaRef = useRef<HTMLTextAreaElement>(null);

	const handleSend = () => {
		const trimmed = value.trim();
		if (!trimmed || isStreaming) return;
		onSend(trimmed);
		setValue("");
		if (textareaRef.current) textareaRef.current.style.height = "auto";
	};

	const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
		if (e.key === "Enter" && !e.shiftKey) {
			e.preventDefault();
			handleSend();
		}
	};

	const autoGrow = () => {
		const el = textareaRef.current;
		if (!el) return;
		el.style.height = "auto";
		el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
	};

	return (
		<div className="composer glass-panel">
			<textarea
				ref={textareaRef}
				className="composer-input"
				placeholder="메시지를 입력하세요..."
				rows={1}
				value={value}
				disabled={disabled}
				onChange={(e) => {
					setValue(e.target.value);
					autoGrow();
				}}
				onKeyDown={handleKeyDown}
			/>
			{isStreaming ? (
				<button type="button" className="composer-button composer-button--stop" onClick={onStop}>
					<span className="stop-icon" />
				</button>
			) : (
				<button
					type="button"
					className="composer-button composer-button--send"
					onClick={handleSend}
					disabled={disabled || value.trim().length === 0}
					aria-label="전송"
				>
					↑
				</button>
			)}
		</div>
	);
}
