import { useState } from "react";
import type { FormEvent } from "react";
import { runToolJob } from "../../lib/sse";

interface FieldConfig {
	name: string;
	label: string;
	type: "text" | "url" | "number";
	placeholder?: string;
	defaultValue?: string;
}

interface ImageJobToolProps {
	description: string;
	endpoint: string;
	fields: FieldConfig[];
	buildPayload: (values: Record<string, string>) => Record<string, unknown>;
	submitLabel?: string;
}

export default function ImageJobTool({ description, endpoint, fields, buildPayload, submitLabel }: ImageJobToolProps) {
	const [values, setValues] = useState<Record<string, string>>(() =>
		Object.fromEntries(fields.map((f) => [f.name, f.defaultValue ?? ""])),
	);
	const [isLoading, setIsLoading] = useState(false);
	const [progress, setProgress] = useState<string | null>(null);
	const [error, setError] = useState<string | null>(null);
	const [resultUrl, setResultUrl] = useState<string | null>(null);

	const handleSubmit = async (e: FormEvent) => {
		e.preventDefault();
		if (isLoading) return;
		setIsLoading(true);
		setError(null);
		setResultUrl(null);
		setProgress("시작하는 중...");
		try {
			const result = await runToolJob(endpoint, buildPayload(values), setProgress);
			const url =
				(result.url as string | undefined) ??
				((result.images as string[] | undefined)?.[0] ?? undefined);
			if (!url) throw new Error("결과 이미지를 찾을 수 없습니다.");
			setResultUrl(url);
		} catch (err) {
			setError(err instanceof Error ? err.message : "처리에 실패했습니다.");
		} finally {
			setIsLoading(false);
			setProgress(null);
		}
	};

	return (
		<form className="tool-job-form" onSubmit={handleSubmit}>
			<p className="tool-job-description">{description}</p>

			{fields.map((field) => (
				<label key={field.name} className="form-field">
					<span>{field.label}</span>
					<input
						type={field.type}
						value={values[field.name]}
						placeholder={field.placeholder}
						onChange={(e) => setValues((prev) => ({ ...prev, [field.name]: e.target.value }))}
						required
					/>
				</label>
			))}

			<button type="submit" className="auth-submit" disabled={isLoading}>
				{isLoading ? progress ?? "처리 중..." : (submitLabel ?? "실행")}
			</button>

			{error && <div className="auth-error">{error}</div>}

			{resultUrl && (
				<div className="tool-result-image-wrap">
					<img src={resultUrl} alt="결과" className="tool-result-image" />
					<a href={resultUrl} target="_blank" rel="noreferrer" className="table-action-button">
						새 탭에서 열기 / 다운로드
					</a>
				</div>
			)}
		</form>
	);
}
