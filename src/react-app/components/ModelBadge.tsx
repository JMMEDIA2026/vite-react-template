import { getModelTheme } from "../lib/modelThemes";

interface ModelBadgeProps {
	modelId: string;
	size?: "sm" | "md" | "lg";
	icon?: string;
	gradientFrom?: string;
	gradientTo?: string;
}

export default function ModelBadge({ modelId, size = "md", icon, gradientFrom, gradientTo }: ModelBadgeProps) {
	const theme = getModelTheme(modelId, { icon, gradientFrom, gradientTo });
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
