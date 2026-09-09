import { useEffect, useState } from "react";
import type { ModelInfo } from "../types";

export function useModels() {
	const [models, setModels] = useState<ModelInfo[]>([]);
	const [defaultModelId, setDefaultModelId] = useState<string>("auto");
	const [isLoading, setIsLoading] = useState(true);

	useEffect(() => {
		let cancelled = false;

		(async () => {
			try {
				const res = await fetch("/api/models");
				const data = (await res.json()) as { data?: ModelInfo[]; default?: string };
				if (!cancelled && Array.isArray(data.data) && data.data.length > 0) {
					setModels(data.data);
					if (data.default) setDefaultModelId(data.default);
				}
			} catch {
				// 워커 자체 폴백이 있으므로 여기서는 조용히 무시합니다.
			} finally {
				if (!cancelled) setIsLoading(false);
			}
		})();

		return () => {
			cancelled = true;
		};
	}, []);

	return { models, defaultModelId, isLoading };
}
