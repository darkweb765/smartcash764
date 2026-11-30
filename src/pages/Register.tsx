import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Gift, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import CountryPhoneField from "@/components/CountryPhoneField";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { ensureUserRecords, normalizeEmail } from "@/lib/ensureUserRecords";
import { validatePhoneNumber, type SupportedCountry } from "@/lib/phoneRegistration";

const Register = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [country, setCountry] = useState<SupportedCountry | null>(null);
  const [registrationMethod, setRegistrationMethod] = useState<"email" | "phone">("email");
  const [password, setPassword] = useState("");
  const [acceptedPolicy, setAcceptedPolicy] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resendingCode, setResendingCode] = useState(false);
  const [pendingPhone, setPendingPhone] = useState<string | null>(null);
  const [pendingPrivacyAcceptedAt, setPendingPrivacyAcceptedAt] = useState<string | null>(null);
  const [verificationCode, setVerificationCode] = useState("");

  useEffect(() => {
    const checkSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session) navigate("/dashboard", { replace: true });
    };
    checkSession();
  }, [navigate]);

  const finishPhoneRegistration = async (acceptedAt: string) => {
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) throw new Error("Your phone number was verified, but your account could not be loaded.");

    await ensureUserRecords(username.trim());
    const { error: profileError } = await supabase
      .from("profiles")
      .update({ privacy_accepted_at: acceptedAt })
      .eq("user_id", user.id);
    if (profileError) throw profileError;

    toast({ title: "Success", description: "Account created successfully!" });
    navigate("/dashboard", { replace: true });
  };

  const handleRegister = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!username.trim() || !password || (registrationMethod === "email" && !email.trim())) {
      toast({ title: "Error", description: "Please fill in all fields", variant: "destructive" });
      return;
    }
    if (password.length < 6) {
      toast({ title: "Error", description: "Password must be at least 6 characters", variant: "destructive" });
      return;
    }
    if (!acceptedPolicy) {
      toast({
        title: "Privacy Policy",
        description: "Please review and accept the Privacy Policy to continue",
        variant: "destructive",
      });
      return;
    }

    if (registrationMethod === "email") {
      setLoading(true);
      await supabase.auth.signOut();
      const { error } = await supabase.auth.signUp({
        email: normalizeEmail(email),
        password,
        options: {
          emailRedirectTo: window.location.origin,
          data: { username: username.trim() },
        },
      });
      setLoading(false);

      if (error) {
        toast({
          title: "Registration Failed",
          description: error.message.toLowerCase().includes("already")
            ? "User already exists, please login"
            : error.message,
          variant: "destructive",
        });
        return;
      }

      try {
        await ensureUserRecords(username.trim());
      } catch (error) {
        console.error("ensureUserRecords failed", error);
      }
      toast({ title: "Success", description: "Account created successfully!" });
      navigate("/dashboard", { replace: true });
      return;
    }

    const phoneResult = validatePhoneNumber(country, phone);
    if (phoneResult.valid === false) {
      toast({
        title: "Phone number",
        description: phoneResult.reason === "country-required"
          ? "Please select a country first."
          : phoneResult.reason === "country-mismatch"
            ? "This number does not match the selected country."
            : "Enter a valid phone number for the selected country.",
        variant: "destructive",
      });
      return;
    }

    if (!country) return;
    const acceptedAt = new Date().toISOString();
    setLoading(true);
    await supabase.auth.signOut();
    const { data, error } = await supabase.auth.signUp({
      phone: phoneResult.e164,
      password,
      options: {
        data: {
          username: username.trim(),
          country_name: country.name,
          country_iso2: country.iso2,
          country_calling_code: country.callingCode,
          privacy_accepted_at: acceptedAt,
        },
      },
    });

    if (error) {
      setLoading(false);
      toast({
        title: "Registration Failed",
        description: error.message.toLowerCase().includes("already")
          ? "This phone number already has an account. Please log in."
          : error.message,
        variant: "destructive",
      });
      return;
    }

    if (data.session) {
      try {
        await finishPhoneRegistration(acceptedAt);
      } catch (error) {
        setLoading(false);
        console.error("phone account setup failed", error);
        toast({
          title: "Account setup incomplete",
          description: error instanceof Error ? error.message : "Please log in and try again.",
          variant: "destructive",
        });
      }
      return;
    }

    setLoading(false);
    setPendingPhone(phoneResult.e164);
    setPendingPrivacyAcceptedAt(acceptedAt);
    setVerificationCode("");
    toast({
      title: "Verify your phone",
      description: "A verification code has been sent to your phone number.",
    });
  };

  const handleVerifyPhone = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!pendingPhone || verificationCode.trim().length < 6) {
      toast({ title: "Verification code", description: "Enter the code sent to your phone.", variant: "destructive" });
      return;
    }

    setLoading(true);
    const { error } = await supabase.auth.verifyOtp({
      phone: pendingPhone,
      token: verificationCode.trim(),
      type: "sms",
    });
    if (error) {
      setLoading(false);
      toast({
        title: "Verification Failed",
        description: "That code is invalid or expired. Please try again or request a new code.",
        variant: "destructive",
      });
      return;
    }

    try {
      await finishPhoneRegistration(pendingPrivacyAcceptedAt ?? new Date().toISOString());
    } catch (error) {
      console.error("phone account setup failed", error);
      toast({
        title: "Account setup incomplete",
        description: error instanceof Error ? error.message : "Please log in and try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleResendCode = async () => {
    if (!pendingPhone) return;
    setResendingCode(true);
    const { error } = await supabase.auth.resend({ type: "sms", phone: pendingPhone });
    setResendingCode(false);
    toast(error
      ? { title: "Could not resend code", description: error.message, variant: "destructive" }
      : { title: "Code sent", description: "A new verification code has been sent." });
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
        Create Account
      </h1>

      <form onSubmit={pendingPhone ? handleVerifyPhone : handleRegister} className="space-y-6 flex-1">
        {pendingPhone ? (
          <div className="space-y-5">
            <p className="text-sm text-muted-foreground" role="status">
              A verification code was sent to {pendingPhone}.
            </p>
            <div className="space-y-2">
              <Label htmlFor="phone-verification-code">Verification code</Label>
              <Input
                id="phone-verification-code"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={8}
                placeholder="Enter code"
                value={verificationCode}
                onChange={(event) => setVerificationCode(event.target.value.replace(/\D/g, "").slice(0, 8))}
                className="py-6 rounded-xl"
              />
            </div>
            <div className="flex items-center justify-between gap-3">
              <Button type="button" variant="link" onClick={handleResendCode} disabled={resendingCode} className="px-0">
                {resendingCode ? "Sending..." : "Resend code"}
              </Button>
              <Button
                type="button"
                variant="link"
                onClick={() => {
                  setPendingPhone(null);
                  setPendingPrivacyAcceptedAt(null);
                  setVerificationCode("");
                }}
                className="px-0"
              >
                Change number
              </Button>
            </div>
          </div>
        ) : (
          <>
            <div className="space-y-2">
              <Label htmlFor="username">Username</Label>
              <Input
                id="username"
                type="text"
                autoComplete="username"
                placeholder="Enter your username"
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                className="py-6 rounded-xl"
              />
            </div>

            <div className="grid grid-cols-2 gap-2" aria-label="Registration method">
              <Button
                type="button"
                variant={registrationMethod === "email" ? "default" : "outline"}
                aria-pressed={registrationMethod === "email"}
                onClick={() => setRegistrationMethod("email")}
                className="h-11 rounded-xl"
              >
                Email
              </Button>
              <Button
                type="button"
                variant={registrationMethod === "phone" ? "default" : "outline"}
                aria-pressed={registrationMethod === "phone"}
                onClick={() => setRegistrationMethod("phone")}
                className="h-11 rounded-xl"
              >
                Phone
              </Button>
            </div>

            {registrationMethod === "email" ? (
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
                autoComplete="new-password"
                placeholder="Enter your password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="py-6 rounded-xl"
              />
            </div>

            <div className="flex items-center gap-2 mt-8">
              <Checkbox
                id="policy"
                checked={acceptedPolicy}
                onCheckedChange={(checked) => setAcceptedPolicy(checked === true)}
                className="border-muted-foreground"
              />
              <label htmlFor="policy" className="text-sm text-muted-foreground">
                I have reviewed and accept the{" "}
                <span
                  onClick={() => navigate("/privacy")}
                  className="text-primary cursor-pointer hover:underline"
                >
                  Privacy Policy
                </span>
              </label>
            </div>
          </>
        )}

        <Button
          type="submit"
          disabled={loading || (pendingPhone ? verificationCode.trim().length < 6 : !acceptedPolicy)}
          className="w-full py-6 text-lg font-semibold bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl mt-2"
        >
          {loading
            ? pendingPhone ? "Verifying..." : "Creating Account..."
            : pendingPhone ? "Verify phone" : "Create Account"}
        </Button>

        {!pendingPhone && (
          <p className="text-center text-muted-foreground">
            Already have an account?{" "}
            <span
              onClick={() => navigate("/login")}
              className="text-primary cursor-pointer hover:underline font-medium"
            >
              Login
            </span>
          </p>
        )}
      </form>
    </div>
  );
};

export default Register;
