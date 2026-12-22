import {
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  MapPin,
  ShieldCheck,
  Sparkles,
  User,
} from "lucide-react";
import { motion } from "framer-motion";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";

import { useAuthStore } from "@/store/authStore";

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

const registerSchema = z
  .object({
    name: z.string().min(2),
    email: z.string().email(),
    password: z.string().min(6),
    confirmPassword: z.string().min(6),
  })
  .refine((values) => values.password === values.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match",
  });

type LoginValues = z.infer<typeof loginSchema>;
type RegisterValues = z.infer<typeof registerSchema>;

export default function Login() {
  const [tab, setTab] = useState<"login" | "register">("login");
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const isAdminLogin = location.pathname === "/admin/login";
  const { login, register } = useAuthStore();
  const loginForm = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    mode: "onChange",
    reValidateMode: "onChange",
  });
  const registerForm = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    mode: "onChange",
    reValidateMode: "onChange",
  });

  const getInputClassName = (hasError: boolean) =>
    `w-full rounded-2xl border bg-slate-50/80 py-2.5 pl-10 pr-10 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:bg-white dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:bg-slate-950 ${
      hasError
        ? "border-red-500 focus:border-red-500 dark:border-red-400 dark:focus:border-red-400"
        : "border-slate-200 focus:border-brand dark:border-slate-700 dark:focus:border-brand"
    }`;

  const submitLogin = (values: LoginValues) => {
    const success = login(values.email, values.password);
    if (!success) {
      toast.error("Invalid credentials or account suspended");
      return;
    }
    const loggedInUser = useAuthStore.getState().user;
    if (isAdminLogin && loggedInUser?.role !== "admin") {
      toast.error("Please use an admin account (admin@demo.com)");
      return;
    }
    toast.success(
      loggedInUser?.role === "admin"
        ? "Signed in to NestIQ Admin"
        : "Welcome back to NestIQ!",
    );
    navigate(loggedInUser?.role === "admin" ? "/admin" : "/");
  };

  const quickAdminLogin = () => {
    const success = login("admin@demo.com", "demo123");
    if (success) {
      toast.success("Signed in as NestIQ Admin");
      navigate("/admin");
    }
  };

  const submitRegister = (values: RegisterValues) => {
    const created = register(values.name, values.email, values.password);
    if (!created) {
      toast.error("An account with this email already exists");
      return;
    }
    toast.success("Account created! Welcome to NestIQ.");
    navigate("/");
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-4.5rem)] max-w-6xl items-center px-4 py-8 lg:px-6">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="grid w-full overflow-hidden rounded-[2rem] border border-slate-200/80 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900 lg:min-h-[620px] lg:grid-cols-[1.1fr_1fr]"
      >
        <div className="relative hidden flex-col justify-between overflow-hidden bg-slate-950 p-10 text-white lg:flex">
          <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=1200')] bg-cover bg-center opacity-35" />
          <div className="absolute inset-0 bg-gradient-to-br from-brand/90 via-slate-950/80 to-slate-950/95" />

          <div className="relative z-10 space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-medium backdrop-blur">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              NestIQ — Smart Real Estate Discovery
            </div>
            <h1 className="text-4xl font-extrabold leading-tight tracking-tight">
              Discover, compare &amp; book homes with confidence.
            </h1>
            <p className="text-sm leading-relaxed text-slate-200/90">
              Explore RERA-verified apartments, villas, and studios across
              Chennai, Mumbai, Bengaluru, Pune, Hyderabad, and Delhi.
            </p>
          </div>

          <div className="relative z-10 space-y-4">
            <div className="space-y-2.5 text-sm text-slate-100">
              {[
                {
                  icon: ShieldCheck,
                  text: "RERA & CMDA/MahaRERA verified property details",
                },
                {
                  icon: MapPin,
                  text: "Interactive cluster map with live price pins",
                },
                {
                  icon: Building2,
                  text: "Switch to Seller mode anytime with the same account",
                },
              ].map(({ icon: Icon, text }) => (
                <div key={text} className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4 shrink-0 text-emerald-300" />
                  <span>{text}</span>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-3 gap-3 rounded-2xl border border-white/15 bg-white/10 p-3.5 text-center backdrop-blur">
              <div>
                <p className="text-lg font-bold">6 Cities</p>
                <p className="text-[11px] text-slate-300">Pan-India</p>
              </div>
              <div>
                <p className="text-lg font-bold">100%</p>
                <p className="text-[11px] text-slate-300">Real-Time Sync</p>
              </div>
              <div>
                <p className="text-lg font-bold">AI</p>
                <p className="text-[11px] text-slate-300">Smart Assistant</p>
              </div>
            </div>
          </div>
        </div>

        <div className="flex min-h-[560px] flex-col justify-center p-6 sm:p-10 lg:min-h-[620px]">
          {isAdminLogin ? (
            <div className="mb-6 flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand/10 text-brand">
                <ShieldCheck className="h-6 w-6" />
              </span>
              <div>
                <h2 className="text-2xl font-bold">NestIQ Admin Portal</h2>
                <p className="text-xs text-slate-500">
                  Sign in to review listings, visits, and users.
                </p>
              </div>
            </div>
          ) : (
            <>
              <div className="mb-5">
                <h2 className="text-2xl font-bold tracking-tight">
                  {tab === "login" ? "Welcome back" : "Create your account"}
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  {tab === "login"
                    ? "Sign in to access saved homes, visits, and Seller Studio."
                    : "Join NestIQ to save favorites, book visits, or list properties."}
                </p>
              </div>

              <div className="mb-6 grid grid-cols-2 gap-1 rounded-2xl bg-slate-100 p-1.5 dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => setTab("login")}
                  className={`rounded-xl py-2.5 text-sm font-semibold transition ${
                    tab === "login"
                      ? "bg-brand text-white shadow-sm"
                      : "bg-transparent text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => setTab("register")}
                  className={`rounded-xl py-2.5 text-sm font-semibold transition ${
                    tab === "register"
                      ? "bg-brand text-white shadow-sm"
                      : "bg-transparent text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
                  }`}
                >
                  Create Account
                </button>
              </div>
            </>
          )}

          {isAdminLogin || tab === "login" ? (
            <form
              onSubmit={loginForm.handleSubmit(submitLogin)}
              className="space-y-4"
            >
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    {...loginForm.register("email")}
                    placeholder="you@example.com"
                    aria-invalid={Boolean(loginForm.formState.errors.email)}
                    className={getInputClassName(
                      Boolean(loginForm.formState.errors.email),
                    )}
                  />
                </div>
                {loginForm.formState.errors.email ? (
                  <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                    {loginForm.formState.errors.email.message}
                  </p>
                ) : null}
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type={showPassword ? "text" : "password"}
                    {...loginForm.register("password")}
                    placeholder="••••••"
                    aria-invalid={Boolean(loginForm.formState.errors.password)}
                    className={getInputClassName(
                      Boolean(loginForm.formState.errors.password),
                    )}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label="Toggle password visibility"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
                {loginForm.formState.errors.password ? (
                  <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                    {loginForm.formState.errors.password.message}
                  </p>
                ) : null}
              </div>

              <button
                className="w-full rounded-full bg-brand px-4 py-3 text-sm font-semibold text-white shadow-md transition hover:bg-brand-800"
                type="submit"
              >
                {isAdminLogin ? "Sign In to Admin" : "Sign In"}
              </button>

              <div className="rounded-2xl border border-brand/20 bg-brand/5 p-4">
                <div className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold text-brand">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Quick Demo Access (password: demo123)
                </div>
                <div className="flex flex-wrap gap-2">
                  {!isAdminLogin ? (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          if (login("user@demo.com", "demo123")) {
                            toast.success("Signed in as Demo Buyer");
                            navigate("/");
                          }
                        }}
                        className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-brand hover:text-brand dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                      >
                        Buyer (user@demo.com)
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (login("seller@demo.com", "demo123")) {
                            toast.success("Signed in as Demo Seller");
                            navigate("/seller/dashboard");
                          }
                        }}
                        className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-brand hover:text-brand dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                      >
                        Seller (seller@demo.com)
                      </button>
                    </>
                  ) : null}
                  <button
                    type="button"
                    onClick={quickAdminLogin}
                    className="rounded-full bg-brand px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-brand-800"
                  >
                    Admin (admin@demo.com)
                  </button>
                </div>
              </div>
            </form>
          ) : (
            <form
              onSubmit={registerForm.handleSubmit(submitRegister)}
              className="space-y-4"
            >
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Full Name
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    {...registerForm.register("name")}
                    placeholder="Ajithkumar"
                    aria-invalid={Boolean(registerForm.formState.errors.name)}
                    className={getInputClassName(
                      Boolean(registerForm.formState.errors.name),
                    )}
                  />
                </div>
                {registerForm.formState.errors.name ? (
                  <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                    {registerForm.formState.errors.name.message}
                  </p>
                ) : null}
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    {...registerForm.register("email")}
                    placeholder="you@example.com"
                    aria-invalid={Boolean(registerForm.formState.errors.email)}
                    className={getInputClassName(
                      Boolean(registerForm.formState.errors.email),
                    )}
                  />
                </div>
                {registerForm.formState.errors.email ? (
                  <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                    {registerForm.formState.errors.email.message}
                  </p>
                ) : null}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="password"
                      {...registerForm.register("password")}
                      placeholder="••••••"
                      aria-invalid={Boolean(
                        registerForm.formState.errors.password,
                      )}
                      className={getInputClassName(
                        Boolean(registerForm.formState.errors.password),
                      )}
                    />
                  </div>
                  {registerForm.formState.errors.password ? (
                    <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                      {registerForm.formState.errors.password.message}
                    </p>
                  ) : null}
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Confirm
                  </label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="password"
                      {...registerForm.register("confirmPassword")}
                      placeholder="••••••"
                      aria-invalid={Boolean(
                        registerForm.formState.errors.confirmPassword,
                      )}
                      className={getInputClassName(
                        Boolean(registerForm.formState.errors.confirmPassword),
                      )}
                    />
                  </div>
                  {registerForm.formState.errors.confirmPassword ? (
                    <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                      {registerForm.formState.errors.confirmPassword.message}
                    </p>
                  ) : null}
                </div>
              </div>

              <button
                className="w-full rounded-full bg-brand px-4 py-3 text-sm font-semibold text-white shadow-md transition hover:bg-brand-800"
                type="submit"
              >
                Create Account
              </button>
            </form>
          )}
        </div>
      </motion.div>
    </div>
  );
}
