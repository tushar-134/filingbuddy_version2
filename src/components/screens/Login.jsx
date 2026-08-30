import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { CheckCircle2, ShieldCheck, Zap, ArrowRight, Eye, EyeOff } from "lucide-react";
import Button from "../ui/Button";
import Logo from "../ui/Logo";
import { useAuth } from "../../context/AuthContext";

export default function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [form, setForm] = useState({ email: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // Brand Colors matching sidebar post login
  const brandYellow = "#eab308";

  async function submit(event) {
    event.preventDefault();
    setLoading(true);
    try {
      await login(form.email, form.password);
      navigate("/dashboard");
    } catch (error) {
      const message = error.response?.data?.message
        || (error.request ? "Unable to reach the server. Please check that the API is running." : null)
        || error.message
        || "Sign in failed";
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }

  const features = [
    {
      icon: <ShieldCheck className="h-6 w-6" style={{ color: brandYellow }} />,
      title: "UAE Corporate Tax & VAT",
      desc: "Expert assistance with UAE tax registration and compliance."
    },
    {
      icon: <Zap className="h-6 w-6" style={{ color: brandYellow }} />,
      title: "PRO & Company Setup",
      desc: "Seamless business incorporation and local sponsorship services."
    },
    {
      icon: <CheckCircle2 className="h-6 w-6" style={{ color: brandYellow }} />,
      title: "Accounting & Audit",
      desc: "Reliable financial reporting and external audit assurance."
    }
  ];

  return (
    <div className="relative flex h-screen w-full bg-[#f8fafc] text-slate-900 overflow-hidden">
      {/* Brand-Split Layout */}
      <div className="flex w-full h-full">
        {/* Left Side: Navy Blue Gradient Panel matching sidebar post login (Hidden on Mobile) */}
        <div className="hidden lg:flex flex-col flex-[0.85] xl:flex-1 justify-between p-6 xl:p-10 h-full bg-gradient-to-b from-[#1e3a8a] via-[#1c357f] to-[#172d6b] text-white relative overflow-hidden shadow-[4px_0_32px_rgba(0,0,0,0.15)] z-10">
          {/* Decorative Subtle Ambient Glows & Pattern */}
          <div className="absolute top-[-10%] left-[-10%] w-[500px] h-[500px] rounded-full blur-[100px] opacity-30 bg-[#2563eb] pointer-events-none" />
          <div className="absolute bottom-[-10%] right-[-10%] w-[400px] h-[400px] rounded-full blur-[90px] opacity-20 bg-[#eab308] pointer-events-none" />
          <div className="absolute inset-0 opacity-[0.04] pointer-events-none" style={{ backgroundImage: 'radial-gradient(#fff 1px, transparent 1px)', backgroundSize: '24px 24px' }} />

          {/* Header Logo & Title */}
          <div className="relative z-10 flex items-center gap-3.5 shrink-0">
            <div className="flex h-11 items-center justify-center px-3 py-1.5 rounded-xl bg-white/10 border border-white/15 shadow-lg backdrop-blur-md">
              <Logo variant="light" className="h-7 w-auto" />
            </div>
            <div className="flex flex-col">
              <span className="text-xl font-black tracking-tight uppercase leading-none text-white">Filing Buddy</span>
              <span className="text-[9.5px] font-extrabold tracking-[0.2em] uppercase mt-1 text-[#eab308]">UAE Compliance Experts</span>
            </div>
          </div>

          {/* Center Information */}
          <div className="relative z-10 max-w-lg my-auto py-4">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white/10 border border-white/15 text-[9.5px] font-bold uppercase tracking-widest mb-4 backdrop-blur-md text-white/90">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#eab308] opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-[#eab308]"></span>
              </span>
              <span>Trusted by 2000+ Businesses</span>
            </div>
            
            <h2 className="text-3xl xl:text-4xl font-black leading-[1.1] tracking-tight mb-3 text-white">
              Empowering Your <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-white via-amber-100 to-[#eab308]">Growth in the UAE</span>
            </h2>
            
            <p className="text-xs xl:text-sm text-blue-100/80 leading-relaxed font-medium mb-6">
              Simplifying Corporate Tax, VAT, and PRO services so you can focus on building your empire.
            </p>

            <div className="space-y-3">
              {features.map((feature, i) => (
                <div key={i} className="flex items-center gap-3.5 p-3.5 rounded-2xl bg-white/10 hover:bg-white/[0.14] transition-all duration-300 border border-white/15 backdrop-blur-md shadow-sm">
                  <div className="flex-shrink-0 rounded-xl bg-white/15 p-2.5 ring-1 ring-white/20 shadow-inner">
                    {React.cloneElement(feature.icon, { className: "h-4 w-4 text-[#eab308]" })}
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-white mb-0.5">{feature.title}</h3>
                    <p className="text-[11px] text-blue-100/70 font-medium leading-snug">{feature.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Footer */}
          <div className="relative z-10 flex items-center flex-wrap gap-x-5 gap-y-1.5 text-[10px] font-bold text-white/60 pt-4 border-t border-white/10 shrink-0">
            <span>&copy; 2026 Filing Buddy Accounting LLC</span>
            <div className="h-1 w-1 rounded-full bg-white/40" />
            <a href="#" className="hover:text-white transition-colors uppercase tracking-wider">Privacy Policy</a>
            <a href="#" className="hover:text-white transition-colors uppercase tracking-wider">Terms of Service</a>
          </div>
        </div>

        {/* Right Side: Off-White Panel & Login Form Card */}
        <div className="flex-1 flex flex-col justify-center items-center px-4 sm:px-6 py-6 h-full overflow-y-auto custom-scrollbar bg-[#f8fafc]">
          <div className="w-full max-w-[420px] bg-white p-7 sm:p-9 rounded-[32px] border border-slate-200/80 shadow-[0_20px_50px_rgba(30,58,138,0.07),0_4px_12px_rgba(0,0,0,0.02)] my-auto shrink-0 relative overflow-hidden">
            
            {/* Form Header */}
            <div className="flex flex-col items-center mb-6 relative">
              <div className="flex h-12 items-center justify-center px-4 py-2 rounded-2xl bg-slate-50 border border-slate-200/80 shadow-sm mb-3.5 transition-transform hover:scale-105 duration-300">
                <Logo variant="dark" className="h-8 w-auto" />
              </div>
              <h1 className="text-xl font-black text-slate-900 tracking-tight uppercase text-center">Welcome Back</h1>
              <p className="text-slate-500 font-bold text-[9.5px] mt-1 uppercase tracking-[0.22em]">Portal Authorization Required</p>
            </div>

            {/* Login Form */}
            <form onSubmit={submit} className="space-y-4 relative">
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-600 ml-1 uppercase tracking-[0.18em]">Registered Email</label>
                <div className="relative">
                  <input 
                    id="login-email" 
                    name="email" 
                    className="h-11 w-full px-4 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400 focus:bg-white focus:border-[#1e3a8a] focus:ring-4 focus:ring-[#1e3a8a]/10 transition-all outline-none text-xs font-medium" 
                    type="email" 
                    autoComplete="email" 
                    placeholder="name@company.com"
                    required 
                    value={form.email} 
                    onChange={(e) => setForm({ ...form, email: e.target.value })} 
                  />
                </div>
              </div>
              
              <div className="space-y-1.5">
                <div className="flex items-center justify-between ml-1">
                  <label className="text-[10px] font-bold text-slate-600 uppercase tracking-[0.18em]">Password</label>
                  <button type="button" className="text-[10px] font-bold text-[#1e3a8a] hover:text-[#172d6b] hover:underline transition-colors uppercase tracking-wider">Recover?</button>
                </div>
                <div className="relative">
                  <input 
                    id="login-password" 
                    name="password" 
                    className="h-11 w-full px-4 pr-11 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400 focus:bg-white focus:border-[#1e3a8a] focus:ring-4 focus:ring-[#1e3a8a]/10 transition-all outline-none text-xs font-medium" 
                    type={showPassword ? "text" : "password"} 
                    autoComplete="current-password" 
                    placeholder="••••••••"
                    required 
                    value={form.password} 
                    onChange={(e) => setForm({ ...form, password: e.target.value })} 
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div className="pt-2">
                <Button 
                  type="submit"
                  className="w-full h-11 text-[11px] font-black rounded-xl shadow-lg shadow-[#1e3a8a]/20 hover:shadow-xl hover:shadow-[#1e3a8a]/30 active:scale-[0.98] transition-all uppercase tracking-[0.2em] text-white border-none overflow-hidden relative bg-gradient-to-r from-[#1e3a8a] to-[#172d6b] hover:from-[#172d6b] hover:to-[#1e3a8a]" 
                  disabled={loading}
                >
                  {loading ? "Verifying Credentials..." : (
                    <span className="flex items-center justify-center gap-2 relative z-10">
                      Secure Login <ArrowRight className="h-4 w-4" />
                    </span>
                  )}
                </Button>
              </div>
            </form>

            <div className="mt-6 flex flex-col items-center gap-3 relative">
              <div className="w-full h-px bg-slate-100" />
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                Need Help? <a href="https://filingbuddy.global/en-ae/contact-us" target="_blank" rel="noreferrer" className="text-[#1e3a8a] font-black hover:underline transition-colors ml-1">Contact Support</a>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}


