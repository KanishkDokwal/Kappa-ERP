import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../lib/auth";
import { seedAPI } from "../lib/api";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { toast } from "sonner";
import { LogIn, UserPlus, Loader2, ShieldCheck } from "lucide-react";

export default function LoginPage() {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState("CLIENT");
  const [loading, setLoading] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const { login, register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      let user;
      if (isLogin) {
        user = await login(email, password);
      } else {
        user = await register({ email, password, name, role });
      }
      toast.success(`Welcome, ${user.name}`);
      navigate("/");
    } catch (err) {
      toast.error(err.response?.data?.detail || "Authentication failed");
    } finally {
      setLoading(false);
    }
  };

  const handleSeed = async () => {
    setSeeding(true);
    try {
      const res = await seedAPI.seed();
      toast.success(res.data.message);
    } catch (err) {
      toast.error(err.response?.data?.detail || "Seed failed");
    } finally {
      setSeeding(false);
    }
  };

  const quickLogin = async (email, password) => {
    setLoading(true);
    try {
      const user = await login(email, password);
      toast.success(`Welcome, ${user.name}`);
      navigate("/");
    } catch {
      toast.error("Quick login failed. Try seeding the database first.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#09090b] flex" data-testid="login-page">
      {/* Left - Branding */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden items-center justify-center">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage: `url(https://images.unsplash.com/photo-1704137926348-56efc3c3dafc?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjY2NzN8MHwxfHNlYXJjaHwyfHxzcG9ydHN3ZWFyJTIwbW9kZWwlMjBhdGhsZXRpYyUyMGRhcmslMjBiYWNrZ3JvdW5kJTIwc3R1ZGlvJTIwc2hvdHxlbnwwfHx8fDE3NzM2MzMzNzd8MA&ixlib=rb-4.1.0&q=85`,
            filter: "brightness(0.4)",
          }}
        />
        <div className="relative z-10 px-16">
          <h1 className="text-6xl font-black tracking-tighter uppercase text-white leading-none">
            KAPPA
          </h1>
          <h2 className="text-3xl font-bold tracking-tight uppercase text-zinc-400 mt-2">
            AUSTRALIA
          </h2>
          <div className="w-16 h-1 bg-red-600 mt-6" />
          <p className="text-zinc-500 mt-6 text-sm tracking-wider uppercase">
            B2B Apparel Order Portal
          </p>
        </div>
      </div>

      {/* Right - Form */}
      <div className="flex-1 flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-md">
          {/* Mobile brand */}
          <div className="lg:hidden mb-12">
            <h1 className="text-4xl font-black tracking-tighter uppercase text-white">
              KAPPA <span className="text-zinc-500">AUSTRALIA</span>
            </h1>
            <div className="w-12 h-1 bg-red-600 mt-3" />
          </div>

          <div className="mb-10">
            <h3 className="text-xs font-bold tracking-widest uppercase text-zinc-500 mb-2">
              {isLogin ? "Sign In" : "Create Account"}
            </h3>
            <h2 className="text-3xl font-bold tracking-tight uppercase text-white">
              {isLogin ? "Welcome Back" : "Get Started"}
            </h2>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5" data-testid="login-form">
            {!isLogin && (
              <div>
                <Label className="text-xs font-bold tracking-widest uppercase text-zinc-500">
                  Full Name
                </Label>
                <Input
                  data-testid="register-name-input"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-2 bg-zinc-950 border-zinc-800 focus:ring-1 focus:ring-white focus:border-white rounded-sm h-11 text-white"
                  placeholder="Your name"
                  required
                />
              </div>
            )}

            <div>
              <Label className="text-xs font-bold tracking-widest uppercase text-zinc-500">
                Email
              </Label>
              <Input
                data-testid="login-email-input"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-2 bg-zinc-950 border-zinc-800 focus:ring-1 focus:ring-white focus:border-white rounded-sm h-11 text-white"
                placeholder="you@company.com"
                required
              />
            </div>

            <div>
              <Label className="text-xs font-bold tracking-widest uppercase text-zinc-500">
                Password
              </Label>
              <Input
                data-testid="login-password-input"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-2 bg-zinc-950 border-zinc-800 focus:ring-1 focus:ring-white focus:border-white rounded-sm h-11 text-white"
                placeholder="••••••••"
                required
              />
            </div>

            {!isLogin && (
              <div>
                <Label className="text-xs font-bold tracking-widest uppercase text-zinc-500">
                  Role
                </Label>
                <div className="flex gap-2 mt-2">
                  {["CLIENT", "ADMIN", "DEVELOPER"].map((r) => (
                    <button
                      key={r}
                      type="button"
                      data-testid={`role-select-${r.toLowerCase()}`}
                      onClick={() => setRole(r)}
                      className={`flex-1 py-2.5 text-xs font-bold tracking-widest uppercase border rounded-sm transition-colors duration-200 ${
                        role === r
                          ? "bg-red-600 border-red-600 text-white"
                          : "bg-zinc-950 border-zinc-800 text-zinc-500 hover:border-zinc-600 hover:text-zinc-300"
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <Button
              type="submit"
              data-testid="login-submit-button"
              disabled={loading}
              className="w-full bg-white text-black hover:bg-zinc-200 rounded-sm font-bold uppercase tracking-wider h-11"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : isLogin ? (
                <>
                  <LogIn className="w-4 h-4 mr-2" />
                  Sign In
                </>
              ) : (
                <>
                  <UserPlus className="w-4 h-4 mr-2" />
                  Create Account
                </>
              )}
            </Button>
          </form>

          <div className="mt-6">
            <button
              data-testid="toggle-auth-mode"
              onClick={() => setIsLogin(!isLogin)}
              className="text-sm text-zinc-500 hover:text-white transition-colors duration-200 tracking-wider uppercase"
            >
              {isLogin ? "Need an account? Register" : "Already have an account? Sign In"}
            </button>
          </div>

          {/* Quick Login + Seed */}
          <div className="mt-10 border-t border-zinc-800 pt-8">
            <p className="text-xs font-bold tracking-widest uppercase text-zinc-600 mb-4">
              Quick Access
            </p>
            <button
              data-testid="seed-database-button"
              onClick={handleSeed}
              disabled={seeding}
              className="w-full mb-4 py-2.5 text-xs font-bold tracking-widest uppercase border border-dashed border-zinc-700 text-zinc-500 hover:text-white hover:border-zinc-500 rounded-sm transition-colors duration-200 flex items-center justify-center gap-2"
            >
              {seeding ? <Loader2 className="w-3 h-3 animate-spin" /> : <ShieldCheck className="w-3 h-3" />}
              {seeding ? "Seeding..." : "Seed Demo Data"}
            </button>
            <div className="grid grid-cols-3 gap-2">
              {[
                { label: "Client", email: "client@kappa.com", pw: "client123" },
                { label: "Admin", email: "admin@kappa.com", pw: "admin123" },
                { label: "Dev", email: "dev@kappa.com", pw: "dev123" },
              ].map((demo) => (
                <button
                  key={demo.label}
                  data-testid={`quick-login-${demo.label.toLowerCase()}`}
                  onClick={() => quickLogin(demo.email, demo.pw)}
                  disabled={loading}
                  className="py-2 text-[10px] font-bold tracking-widest uppercase border border-zinc-800 text-zinc-600 hover:text-white hover:border-zinc-500 rounded-sm transition-colors duration-200"
                >
                  {demo.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
