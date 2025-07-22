import { Link, useLocation } from "wouter";
import { LoginForm } from "@/components/auth/login-form";
import { useAuth } from "@/hooks/use-auth";
import { useEffect } from "react";

export default function Login() {
  const { user } = useAuth();
  const [, navigate] = useLocation();

  // If user is already logged in, redirect to dashboard
  useEffect(() => {
    if (user) {
      navigate("/");
    }
  }, [user, navigate]);

  if (user) {
    return null; // Render nothing while redirecting
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 relative overflow-hidden">
      {/* Premium Background Elements */}
      <div className="absolute inset-0">
        <div className="absolute top-0 -left-4 w-72 h-72 bg-purple-300 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-blob"></div>
        <div className="absolute top-0 -right-4 w-72 h-72 bg-yellow-300 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-blob animation-delay-2000"></div>
        <div className="absolute -bottom-8 left-20 w-72 h-72 bg-pink-300 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-blob animation-delay-4000"></div>
      </div>

      <div className="relative min-h-screen flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-6xl">
          <div className="grid lg:grid-cols-2 gap-8 lg:gap-16 items-center">
            
            {/* Left Panel - Enterprise Branding */}
            <div className="hidden lg:block relative">
              <div className="relative bg-white/70 backdrop-blur-xl rounded-3xl p-12 shadow-2xl border border-white/30">
                <div className="absolute inset-0 bg-gradient-to-br from-indigo-600/5 to-purple-600/5 rounded-3xl"></div>
                
                <div className="relative">
                  {/* Logo and Company Info */}
                  <div className="flex items-center space-x-4 mb-8">
                    <div className="w-16 h-16 bg-gradient-to-br from-indigo-600 to-purple-600 rounded-2xl flex items-center justify-center shadow-lg">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-8 h-8 text-white">
                        <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
                        <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
                      </svg>
                    </div>
                    <div>
                      <h1 className="text-2xl font-bold text-slate-900">QPG Professional</h1>
                      <p className="text-slate-600 font-medium">Enterprise Assessment Platform</p>
                    </div>
                  </div>

                  {/* Key Features */}
                  <div className="space-y-6">
                    <h2 className="text-3xl font-bold text-slate-900 leading-tight">
                      Advanced Academic<br />Assessment Solutions
                    </h2>
                    
                    <p className="text-lg text-slate-700 leading-relaxed">
                      Transform your institutional assessment processes with our enterprise-grade question paper generation platform, trusted by leading educational institutions worldwide.
                    </p>

                    <div className="grid grid-cols-1 gap-4 pt-4">
                      <div className="flex items-start space-x-4 p-4 bg-white/50 rounded-xl border border-white/40">
                        <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center flex-shrink-0">
                          <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4" />
                          </svg>
                        </div>
                        <div>
                          <h3 className="font-semibold text-slate-900">AI-Powered Question Classification</h3>
                          <p className="text-sm text-slate-600">Intelligent categorization with difficulty analysis</p>
                        </div>
                      </div>

                      <div className="flex items-start space-x-4 p-4 bg-white/50 rounded-xl border border-white/40">
                        <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center flex-shrink-0">
                          <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
                          </svg>
                        </div>
                        <div>
                          <h3 className="font-semibold text-slate-900">Automated Paper Generation</h3>
                          <p className="text-sm text-slate-600">Professional templates with institutional branding</p>
                        </div>
                      </div>

                      <div className="flex items-start space-x-4 p-4 bg-white/50 rounded-xl border border-white/40">
                        <div className="w-8 h-8 bg-purple-100 rounded-lg flex items-center justify-center flex-shrink-0">
                          <svg className="w-5 h-5 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                          </svg>
                        </div>
                        <div>
                          <h3 className="font-semibold text-slate-900">Advanced Analytics</h3>
                          <p className="text-sm text-slate-600">Comprehensive insights and performance metrics</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Panel - Premium Login Form */}
            <div className="w-full max-w-md mx-auto lg:mx-0">
              {/* Mobile Header */}
              <div className="text-center mb-8 lg:hidden">
                <div className="w-20 h-20 bg-gradient-to-br from-indigo-600 to-purple-600 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-xl">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-10 h-10 text-white">
                    <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
                    <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
                  </svg>
                </div>
                <h1 className="text-3xl font-bold text-slate-900 mb-2">QPG Professional</h1>
                <p className="text-slate-600">Enterprise Assessment Platform</p>
              </div>

              {/* Desktop Header */}
              <div className="hidden lg:block mb-8">
                <h2 className="text-4xl font-bold text-slate-900 mb-3">Welcome Back</h2>
                <p className="text-lg text-slate-600">Access your professional dashboard</p>
              </div>

              {/* Premium Form Container */}
              <div className="relative">
                <div className="absolute inset-0 bg-gradient-to-r from-indigo-600/20 to-purple-600/20 rounded-3xl blur-xl"></div>
                <div className="relative bg-white/90 backdrop-blur-2xl rounded-3xl shadow-2xl border border-white/50 p-8 lg:p-10">
                  <LoginForm />
                </div>
              </div>

              {/* Footer */}
              <div className="mt-8 text-center">
                <p className="text-slate-600">
                  Need institutional access?{" "}
                  <Link href="/contact">
                    <span className="text-indigo-600 hover:text-indigo-700 font-semibold cursor-pointer transition-colors">
                      Contact Enterprise Sales
                    </span>
                  </Link>
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
