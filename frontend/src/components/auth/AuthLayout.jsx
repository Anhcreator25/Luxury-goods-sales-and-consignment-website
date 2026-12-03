import React from "react";
import { Link } from "react-router-dom";

/**
 * Shared editorial layout shell for Authentication pages (Login & Register).
 * Follows Aura Vault Haute Luxury styling guidelines.
 */
export default function AuthLayout({
    badge,
    title,
    subtitle,
    successMessage,
    error,
    footerPrompt,
    footerLinkText,
    footerLinkTo,
    maxWidthClass = "max-w-[400px]",
    children,
}) {
    return (
        <div className="min-h-screen bg-[#F9F9F8] flex flex-col justify-between selection:bg-[#111111] selection:text-white">
            {/* Top Brand Bar */}
            <header className="w-full px-8 py-4 border-b border-[#EAEAE8] bg-white flex justify-between items-center">
                <Link
                    to="/"
                    className="text-xl tracking-[0.25em] font-serif font-bold text-[#111111] uppercase"
                >
                    Aura Vault
                </Link>
                <span className="text-[10px] tracking-[0.2em] text-[#666666] uppercase font-mono">
                    Authentication Portal
                </span>
            </header>

            {/* Main Container */}
            <main className="flex-grow flex items-center justify-center px-4 py-6">
                <div
                    className={`w-full ${maxWidthClass} bg-white border border-[#EAEAE8] rounded-md shadow-[0_20px_50px_rgba(0,0,0,0.03)] p-7 sm:p-8`}
                >
                    {/* Header */}
                    <div className="mb-6 text-center">
                        {badge && (
                            <div className="inline-block px-2.5 py-0.5 text-[10px] tracking-[0.2em] uppercase font-mono font-medium bg-[#F9F9F8] text-[#444444] mb-3 border border-[#EAEAE8] rounded-sm">
                                {badge}
                            </div>
                        )}
                        <h1 className="text-2xl sm:text-[26px] font-serif text-[#111111] tracking-[0.04em] font-medium">
                            {title}
                        </h1>
                        <div className="w-8 h-[1px] bg-[#111111] mx-auto my-3" />
                        {subtitle && (
                            <p className="text-[13px] text-[#666666] leading-relaxed max-w-[310px] mx-auto">
                                {subtitle}
                            </p>
                        )}
                    </div>

                    {/* Success Notification Banner */}
                    {successMessage && (
                        <div className="mb-4 p-3 bg-[#F2F8F4] border-l-2 border-[#1E7E34] rounded-r-sm text-[#155724] text-xs leading-relaxed flex items-center space-x-2">
                            <span>✓</span>
                            <span>{successMessage}</span>
                        </div>
                    )}

                    {/* Error Notification */}
                    {error && (
                        <div className="mb-4 p-3 bg-[#FDF2F2] border-l-2 border-[#D93838] rounded-r-sm text-[#9A2222] text-xs leading-relaxed">
                            {error}
                        </div>
                    )}

                    {children}

                    {/* Footer link */}
                    {footerLinkTo && (
                        <div className="mt-6 pt-4 border-t border-[#EAEAE8] flex justify-between items-center text-xs text-[#666666]">
                            <span>{footerPrompt}</span>
                            <Link
                                to={footerLinkTo}
                                className="font-medium text-[#111111] hover:underline underline-offset-4 tracking-wide font-sans"
                            >
                                {footerLinkText}
                            </Link>
                        </div>
                    )}
                </div>
            </main>

            {/* Bottom Copyright */}
            <footer className="w-full px-8 py-3 border-t border-[#EAEAE8] text-center text-[10px] tracking-[0.15em] text-[#888888] font-mono uppercase">
                AURA VAULT © {new Date().getFullYear()} • ALL RIGHTS RESERVED
            </footer>
        </div>
    );
}
