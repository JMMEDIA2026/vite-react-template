import { useState } from "react";
import type { ChatMessage } from "../types";
import { renderMarkdownLite } from "../lib/markdownLite";
import ModelBadge from "./ModelBadge";

interface MessageBubbleProps {
	message: ChatMessage;
}

export default function MessageBubble({ message }: MessageBubbleProps) {
	const [showReasoning, setShowReasoning] = useState(false);
	const isUser = message.role === "user";
	const hasReasoning = Boolean(message.reasoning && message.reasoning.trim().length > 0);

	return (
		<div className={`message-row ${isUser ? "message-row--user" : "message-row--assistant"}`}>
			{!isUser && <ModelBadge modelId={message.modelId ?? "auto"} size="sm" />}
			<div className="message-column">
				{!isUser && (
					<span className="message-model-label">
						{message.modelLabel ?? message.modelId ?? "AI"}
						{message.pending && <span className="typing-indicator" aria-hidden="true" />}
					</span>
				)}

				{hasReasoning && (
					<div className="reasoning-block">
						<button
							type="button"
							className="reasoning-toggle"
							onClick={() => setShowReasoning((v) => !v)}
						>
							{showReasoning ? "생각 과정 숨기기" : "생각 과정 보기"}
						</button>
						{showReasoning && <p className="reasoning-text">{message.reasoning}</p>}
					</div>
				)}

				<div
					className={`message-bubble ${isUser ? "message-bubble--user" : "message-bubble--assistant"} ${
						message.error ? "message-bubble--error" : ""
					}`}
				>
					{message.content ? (
						<span dangerouslySetInnerHTML={{ __html: renderMarkdownLite(message.content) }} />
					) : (
						message.pending && (
							<span className="typing-dots" aria-label="응답 생성 중">
								<span />
								<span />
								<span />
							</span>
						)
					)}
				</div>
			</div>
		</div>
	);
}
