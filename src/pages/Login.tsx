import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Gift, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import CountryPhoneField from "@/components/CountryPhoneField";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { ensureUserRecords, normalizeEmail } from "@/lib/ensureUserRecords";
import { validatePhoneNumber, type SupportedCountry } from "@/lib/phoneRegistration";

const Login = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [country, setCountry] = useState<SupportedCountry | null>(null);
  const [loginMethod, setLoginMethod] = useState<"email" | "phone">("email");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const checkSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session) navigate("/dashboard", { replace: true });
    };
    checkSession();
  }, [navigate]);

  const handleLogin = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!password) {
      toast({ title: "Error", description: "Please enter your password", variant: "destructive" });
      return;
    }

    const cleanEmail = normalizeEmail(email);
    let signInResult;

    if (loginMethod === "email") {
      if (!cleanEmail) {
        toast({ title: "Error", description: "Please enter your email", variant: "destructive" });
        return;
      }
      signInResult = await supabase.auth.signInWithPassword({ email: cleanEmail, password });
    } else {
      const phoneResult = validatePhoneNumber(country, phone);
      if (phoneResult.valid === false) {
        toast({
          title: "Phone number",
          description: phoneResult.reason === "country-required"
            ? "Please select your country first."
            : phoneResult.reason === "country-mismatch"
              ? "This number does not match the selected country."
              : "Enter a valid phone number for the selected country.",
          variant: "destructive",
        });
        return;
      }
      signInResult = await supabase.auth.signInWithPassword({ phone: phoneResult.e164, password });
    }

    const { data, error } = signInResult;
    if (error || !data.session) {
      toast({
        title: "Login Failed",
        description: "Invalid email/phone number or password.",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      await ensureUserRecords();
    } catch (error) {
      console.error("ensureUserRecords failed", error);
    }

    setLoading(false);
    toast({ title: "Success", description: "Login successful!" });
    navigate("/dashboard", { replace: true });
  };

  return (
    <div className="min-h-screen bg-background max-w-md mx-auto flex flex-col py-8 px-6">
      <Button
        type="button"
        variant="ghost"
        onClick={() => navigate("/welcome")}
        className="mb-8 w-fit justify-start px-0 text-muted-foreground"
      >
        <ArrowLeft className="h-5 w-5" />
        Back
      </Button>

      <div className="flex justify-center mb-8">
        <div className="w-20 h-20 rounded-full bg-primary flex items-center justify-center shadow-lg">
          <Gift className="w-10 h-10 text-primary-foreground" />
        </div>
      </div>

      <h1 className="text-2xl font-bold text-foreground text-center mb-8">
        Login to SmartPay
      </h1>

      <form onSubmit={handleLogin} className="space-y-6 flex-1">
        <div className="grid grid-cols-2 gap-2" aria-label="Login method">
          <Button
            type="button"
            variant={loginMethod === "email" ? "default" : "outline"}
            aria-pressed={loginMethod === "email"}
            onClick={() => setLoginMethod("email")}
            className="h-11 rounded-xl"
          >
            Email
          </Button>
          <Button
            type="button"
            variant={loginMethod === "phone" ? "default" : "outline"}
            aria-pressed={loginMethod === "phone"}
            onClick={() => setLoginMethod("phone")}
            className="h-11 rounded-xl"
          >
            Phone
          </Button>
        </div>

        {loginMethod === "email" ? (
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              inputMode="email"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              autoComplete="email"
              placeholder="Enter your email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="py-6 rounded-xl"
            />
          </div>
        ) : (
          <CountryPhoneField
            country={country}
            phone={phone}
            onCountryChange={setCountry}
            onPhoneChange={setPhone}
          />
        )}

        <div className="space-y-2">
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            type="password"
            autoComplete="current-password"
            placeholder="Enter your password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="py-6 rounded-xl"
          />
        </div>

        <Button
          type="submit"
          disabled={loading}
          className="w-full py-6 text-lg font-semibold bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl mt-8"
        >
          {loading ? "Logging in..." : "Login"}
        </Button>

        <p className="text-center text-muted-foreground">
          Don&apos;t have an account?{" "}
          <span
            onClick={() => navigate("/register")}
            className="text-primary cursor-pointer hover:underline font-medium"
          >
            Create Account
          </span>
        </p>
      </form>
    </div>
  );
};

export default Login;