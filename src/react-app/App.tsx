import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { SiteSettingsProvider } from "./context/SiteSettingsContext";
import ProtectedRoute from "./components/ProtectedRoute";
import RootLayout from "./components/RootLayout";
import ChatPage from "./pages/ChatPage";
import DownloadPage from "./pages/DownloadPage";
import ToolsPage from "./pages/ToolsPage";
import LoginPage from "./pages/LoginPage";
import SignupPage from "./pages/SignupPage";
import AdminPage from "./pages/AdminPage";
import "./App.css";

function App() {
	return (
		<SiteSettingsProvider>
			<AuthProvider>
				<BrowserRouter>
					<Routes>
						<Route element={<RootLayout />}>
							<Route path="/login" element={<LoginPage />} />
							<Route path="/signup" element={<SignupPage />} />
							<Route
								path="/admin"
								element={
									<ProtectedRoute requireAdminRole>
										<AdminPage />
									</ProtectedRoute>
								}
							/>
							<Route
								path="/"
								element={
									<ProtectedRoute>
										<ChatPage />
									</ProtectedRoute>
								}
							/>
							<Route
								path="/download"
								element={
									<ProtectedRoute>
										<DownloadPage />
									</ProtectedRoute>
								}
							/>
							<Route
								path="/tools"
								element={
									<ProtectedRoute>
										<ToolsPage />
									</ProtectedRoute>
								}
							/>
							<Route path="*" element={<Navigate to="/" replace />} />
						</Route>
					</Routes>
				</BrowserRouter>
			</AuthProvider>
		</SiteSettingsProvider>
	);
}

export default App;
