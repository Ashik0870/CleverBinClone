import { Link, useLocation } from "wouter";
import { RegisterForm } from "@/components/auth/register-form";
import { useAuth } from "@/hooks/use-auth";
import { useEffect } from "react";

export default function Register() {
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
    <div className="min-h-screen bg-gradient-to-br from-emerald-500 via-green-500 to-blue-500 flex items-center justify-center p-4 relative overflow-hidden">
      {/* Animated Background Elements */}
      <div className="absolute inset-0 opacity-30">
        <div className="absolute top-1/4 right-1/4 w-32 h-32 bg-white/20 rounded-full animate-pulse"></div>
        <div className="absolute bottom-3/4 left-1/4 w-24 h-24 bg-white/10 rounded-full animate-pulse delay-1000"></div>
        <div className="absolute top-1/3 left-1/3 w-40 h-40 bg-white/5 rounded-full animate-pulse delay-500"></div>
      </div>

      <div className="w-full max-w-md relative z-10">
        {/* Logo and Header */}
        <div className="text-center mb-8">
          <div className="mx-auto w-20 h-20 bg-white/20 backdrop-blur-sm rounded-2xl flex items-center justify-center mb-6 shadow-xl">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="w-10 h-10 text-white"
            >
              <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
              <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
            </svg>
          </div>
          <h1 className="text-4xl font-bold text-white mb-2">
            Join QPG Today! 🚀
          </h1>
          <p className="text-xl text-white/80 mb-2">
            Question Paper Generator
          </p>
          <p className="text-white/70">
            Create your account and start building amazing question papers
          </p>
        </div>

        {/* Register Form Card */}
        <div className="bg-white/95 backdrop-blur-lg rounded-2xl shadow-2xl p-8 border border-white/20">
          <RegisterForm />
        </div>

        {/* Footer */}
        <div className="mt-8 text-center">
          <p className="text-white/80">
            Already have an account?{" "}
            <Link href="/auth/login">
              <span className="font-semibold text-white hover:text-yellow-200 transition-colors cursor-pointer underline decoration-2 underline-offset-4">
                Sign in
              </span>
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
