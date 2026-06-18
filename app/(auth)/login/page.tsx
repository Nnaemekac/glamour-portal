"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { motion } from "framer-motion";
import { Eye, EyeOff } from "lucide-react";
import Image from "next/image";
import toast from "react-hot-toast";
import Button from "@/components/ui/button";
import Input from "@/components/ui/input";
import { superAuthApi, adminAuthApi } from "@/lib/api";
import { setToken, setUser, setRole } from "@/lib/auth";

const schema = z.object({
  email: z.string().min(1, "Email is required"),
  password: z.string().min(1, "Password is required"),
});

type FormData = z.infer<typeof schema>;
type LoginMode = "admin" | "super";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<LoginMode>("admin");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormData>({ resolver: zodResolver(schema) });

  function devBypass(targetMode: LoginMode) {
    const fakeToken = "dev-token-" + Date.now();
    setToken(fakeToken);
    if (targetMode === "super") {
      setRole("SUPER_ADMIN");
      setUser({ email: "dev@test.com", role: "SUPER_ADMIN" });
      router.push("/super");
    } else {
      setRole("ADMIN");
      setUser({ id: "dev", email: "dev@test.com", phone: null, role: "ADMIN", is_active: true, created_at: "", updated_at: "", branches: [] });
      router.push("/dashboard");
    }
  }

  async function onSubmit(data: FormData) {
    if (process.env.NODE_ENV === "development" && data.email === "dev@test.com" && data.password === "dev") {
      devBypass(mode);
      return;
    }
    setLoading(true);
    try {
      if (mode === "super") {
        const res = await superAuthApi.login(data.email, data.password);
        setToken(res.data.token);
        setRole("SUPER_ADMIN");
        setUser({ email: data.email, role: "SUPER_ADMIN" });
        router.push("/super");
      } else {
        const res = await adminAuthApi.login(data.email, data.password);
        setToken(res.data.token);
        setRole("ADMIN");
        setUser(res.data.admin);
        router.push("/dashboard");
      }
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { error?: string } } })?.response?.data?.error ??
        "Invalid email or password.";
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F7F7F7] flex items-center justify-center p-4">
      <motion.div
        className="w-full max-w-[380px]"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
      >
        <div className="flex items-center gap-2.5 mb-8">
          <Image
            src="https://www.glamourgroupschools.com.ng/uploads/frontend/images/logo1.png"
            alt="Glamour Schools"
            width={36}
            height={36}
            className="object-contain"
          />
          <div>
            <p className="text-[15px] font-semibold text-[#111827] tracking-tight leading-none">Glamour</p>
            <p className="text-[11px] text-[#9CA3AF] mt-0.5">Group of Schools</p>
          </div>
        </div>

        <h1 className="text-[22px] font-semibold text-[#111827] tracking-tight mb-1">
          Sign in
        </h1>
        <p className="text-[13px] text-[#6B7280] mb-7">
          School Management & Learning Portal
        </p>

        <div className="flex rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] p-0.5 mb-6 gap-0.5">
          {(["admin", "super"] as LoginMode[]).map((m) => (
            <button
              key={m}
              onClick={() => setMode(m)}
              className={`flex-1 py-1.5 rounded-md text-[12px] font-medium transition-colors ${
                mode === m
                  ? "bg-white text-[#111827] border border-[#E5E7EB]"
                  : "text-[#6B7280] hover:text-[#374151]"
              }`}
            >
              {m === "admin" ? "Branch Admin" : "Super Admin"}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Input
            label="Email address"
            type="email"
            placeholder="admin@glamour.ng"
            error={errors.email?.message}
            autoComplete="email"
            {...register("email")}
          />

          <div className="relative">
            <Input
              label="Password"
              type={showPassword ? "text" : "password"}
              placeholder="••••••••"
              error={errors.password?.message}
              autoComplete="current-password"
              {...register("password")}
            />
            <button
              type="button"
              onClick={() => setShowPassword((p) => !p)}
              className="absolute right-3 top-[34px] text-[#9CA3AF] hover:text-[#6B7280] transition-colors"
            >
              {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
            </button>
          </div>

          <Button type="submit" loading={loading} className="w-full mt-2" size="lg">
            Sign in as {mode === "super" ? "Super Admin" : "Branch Admin"}
          </Button>
        </form>

        <p className="mt-8 text-center text-[11px] text-[#9CA3AF]">
          Glamour School Portal · Owerri & Port Harcourt
        </p>
      </motion.div>
    </div>
  );
}
