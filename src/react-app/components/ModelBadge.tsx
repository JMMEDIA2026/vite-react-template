import { getModelTheme } from "../lib/modelThemes";

interface ModelBadgeProps {
	modelId: string;
	size?: "sm" | "md" | "lg";
}

export default function ModelBadge({ modelId, size = "md" }: ModelBadgeProps) {
	const theme = getModelTheme(modelId);
	return (
		<span
			className={`model-badge model-badge--${size}`}
			style={{ background: theme.gradient, boxShadow: `0 4px 14px ${theme.glow}` }}
			aria-hidden="true"
		>
			{theme.icon}
		</span>
	);
}
