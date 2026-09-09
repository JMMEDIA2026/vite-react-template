import { Outlet } from "react-router-dom";

export default function RootLayout() {
	return (
		<>
			<div className="bg-orbs" aria-hidden="true">
				<span className="orb orb-a" />
				<span className="orb orb-b" />
				<span className="orb orb-c" />
			</div>
			<Outlet />
		</>
	);
}
