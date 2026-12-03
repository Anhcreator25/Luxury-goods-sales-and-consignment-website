import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import * as authServices from "../../services/authServices.js";
import { authStorage } from "../../utils/authStorage.js";
import { validateLoginForm } from "../../utils/authValidation.js";
import AuthLayout from "../../components/auth/AuthLayout.jsx";

export default function LoginPage() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [fieldErrors, setFieldErrors] = useState({ email: "", password: "" });
    const [error, setError] = useState("");
    const [successMessage, setSuccessMessage] = useState("");
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    const handleLogin = async (e) => {
        e.preventDefault();
        setError("");
        setSuccessMessage("");

        const { isValid, errors } = validateLoginForm({ email, password });
        if (!isValid) {
            setFieldErrors(errors);
            return;
        }

        setLoading(true);

        try {
            const response = await authServices.loginApi({
                email: email.trim(),
                password,
            });

            if (response.token) {
                authStorage.setToken(response.token);
                authStorage.setUser(response.user || {});
            }

            setSuccessMessage("Đăng nhập thành công! Đang chuyển hướng...");
            setTimeout(() => {
                navigate("/");
            }, 1200);
        } catch (err) {
            setError(err.message || "Tài khoản hoặc mật khẩu không chính xác.");
        } finally {
            setLoading(false);
        }
    };

    const getInputClass = (hasError) =>
        `w-full bg-[#FAFAFA] border ${
            hasError ? "border-[#D93838]" : "border-[#EAEAE8]"
        } rounded-sm px-3.5 py-2.5 text-sm text-[#111111] placeholder-[#A0A09E] focus:outline-none focus:border-[#111111] focus:bg-white transition-all duration-300`;

    return (
        <AuthLayout
         
            title="Đăng nhập"
            subtitle="Truy cập vào nền tảng giao dịch và ký gửi hàng xa xỉ bảo chứng."
            successMessage={successMessage}
            error={error}
            footerPrompt="Chưa có tài khoản?"
            footerLinkText="Đăng ký tài khoản →"
            footerLinkTo="/register"
            maxWidthClass="max-w-[400px]"
        >
            <form onSubmit={handleLogin} noValidate className="space-y-4">
                <div>
                    <label className="block text-[11px] uppercase tracking-[0.15em] font-medium text-[#444444] mb-2 font-mono">
                        Địa chỉ Email
                    </label>
                    <input
                        type="email"
                        autoComplete="email"
                        value={email}
                        onChange={(e) => {
                            setEmail(e.target.value);
                            if (fieldErrors.email) {
                                setFieldErrors((prev) => ({ ...prev, email: "" }));
                            }
                        }}
                        placeholder="name@domain.com"
                        className={getInputClass(Boolean(fieldErrors.email))}
                    />
                    {fieldErrors.email && (
                        <p className="mt-1.5 text-[11px] text-[#9A2222]">{fieldErrors.email}</p>
                    )}
                </div>

                <div>
                    <label className="block text-[11px] uppercase tracking-[0.15em] font-medium text-[#444444] mb-2 font-mono">
                        Mật khẩu
                    </label>
                    <div className="relative">
                        <input
                            type={showPassword ? "text" : "password"}
                            autoComplete="current-password"
                            value={password}
                            onChange={(e) => {
                                setPassword(e.target.value);
                                if (fieldErrors.password) {
                                    setFieldErrors((prev) => ({ ...prev, password: "" }));
                                }
                            }}
                            placeholder="••••••••••••"
                            className={`${getInputClass(Boolean(fieldErrors.password))} pr-10`}
                        />
                        <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                            className="absolute inset-y-0 right-0 px-3 flex items-center text-[#666666] hover:text-[#111111] transition-colors cursor-pointer"
                        >
                            {showPassword ? (
                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 0 0 1.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.451 10.451 0 0 1 12 4.5c4.756 0 8.773 3.162 10.065 7.498a10.522 10.522 0 0 1-4.293 5.774M6.228 6.228 3 3m3.228 3.228 3.65 3.65m7.894 7.894L21 21m-3.228-3.228-3.65-3.65m0 0a3 3 0 1 0-4.243-4.243m4.242 4.242L9.88 9.88" />
                                </svg>
                            ) : (
                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 0 1 0-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178Z" />
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
                                </svg>
                            )}
                        </button>
                    </div>
                    {fieldErrors.password && (
                        <p className="mt-1.5 text-[11px] text-[#9A2222]">{fieldErrors.password}</p>
                    )}
                    <div className="flex justify-end mt-1.5">
                        <button
                            type="button"
                            onClick={() => {
                                setError("");
                                setSuccessMessage("Vui lòng liên hệ bộ phận hỗ trợ Aura Vault (support@auravault.vn) để được cấp lại mật khẩu.");
                            }}
                            className="text-[11px] text-[#666666] hover:text-[#111111] hover:underline underline-offset-4 transition-colors font-sans cursor-pointer"
                        >
                            Quên mật khẩu?
                        </button>
                    </div>
                </div>

                <button
                    type="submit"
                    disabled={loading || !!successMessage}
                    className="w-full mt-2 py-3 px-6 bg-[#111111] hover:bg-black text-white text-xs font-mono font-medium uppercase tracking-[0.2em] rounded-sm transition-colors duration-300 cursor-pointer disabled:opacity-50"
                >
                    {loading ? "Đang xác thực..." : "Tiếp tục đăng nhập"}
                </button>
            </form>
        </AuthLayout>
    );
}
