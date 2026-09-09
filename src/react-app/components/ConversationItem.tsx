import { useState } from "react";
import type { Conversation } from "../types";

interface ConversationItemProps {
	conversation: Conversation;
	isActive: boolean;
	onSelect: () => void;
	onRename: (title: string) => void;
	onDelete: () => void;
}

export default function ConversationItem({ conversation, isActive, onSelect, onRename, onDelete }: ConversationItemProps) {
	const [isEditing, setIsEditing] = useState(false);
	const [draft, setDraft] = useState(conversation.title);

	const commit = () => {
		setIsEditing(false);
		const trimmed = draft.trim();
		if (trimmed && trimmed !== conversation.title) onRename(trimmed);
		else setDraft(conversation.title);
	};

	return (
		<div className={`conversation-item ${isActive ? "conversation-item--active" : ""}`}>
			{isEditing ? (
				<input
					className="conversation-item-input"
					value={draft}
					autoFocus
					onChange={(e) => setDraft(e.target.value)}
					onBlur={commit}
					onKeyDown={(e) => {
						if (e.key === "Enter") commit();
						if (e.key === "Escape") {
							setDraft(conversation.title);
							setIsEditing(false);
						}
					}}
				/>
			) : (
				<button type="button" className="conversation-item-title" onClick={onSelect} onDoubleClick={() => setIsEditing(true)}>
					{conversation.title}
				</button>
			)}
			<div className="conversation-item-actions">
				<button
					type="button"
					className="conversation-item-icon-button"
					onClick={() => setIsEditing(true)}
					aria-label="이름 변경"
				>
					✎
				</button>
				<button
					type="button"
					className="conversation-item-icon-button"
					onClick={() => {
						if (window.confirm("이 대화를 삭제할까요?")) onDelete();
					}}
					aria-label="삭제"
				>
					🗑
				</button>
			</div>
		</div>
	);
}
