import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useNavigate, useSearchParams, Link } from "react-router-dom";
import toast from "react-hot-toast";
import api from "../../lib/axios";
import { setPasswordSchema } from "@/schemas/authSchema";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";

export default function SetPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [linkInvalid, setLinkInvalid] = useState(false);
  const [resendEmail, setResendEmail] = useState("");
  const [isResending, setIsResending] = useState(false);
  const [resendSent, setResendSent] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(setPasswordSchema),
    mode: "onBlur",
  });

  // No token in the URL at all — don't even show the form.
  if (!token) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted/40 px-4">
        <Card className="w-full max-w-sm">
          <CardHeader>
            <CardTitle>Invalid link</CardTitle>
            <CardDescription>
              This invite link is missing its token. Please use the link from your email.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  const onSubmit = async (formData) => {
    setIsSubmitting(true);
    try {
      await api.post("/auth/set-password", { token, password: formData.password });
      setIsSuccess(true);
      toast.success("Password set successfully");
      setTimeout(() => navigate("/login", { replace: true }), 2000);
    } catch (error) {
      const message = error.response?.data?.message;
      toast.error(message || "This invite link is invalid or has expired.");
      setLinkInvalid(true); // reveal the resend form below the main form
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResendRequest = async () => {
    setIsResending(true);
    try {
      await api.post("/auth/resend-invite", { email: resendEmail });
      setResendSent(true);
    } catch {
      // The endpoint always returns 200 with a generic message by design —
      // a catch here would only fire on a genuine network/server failure.
      toast.error("Something went wrong. Please try again.");
    } finally {
      setIsResending(false);
    }
  };

  if (isSuccess) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted/40 px-4">
        <Card className="w-full max-w-sm">
          <CardHeader>
            <CardTitle>Password set!</CardTitle>
            <CardDescription>Redirecting you to login...</CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/40 px-4">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle className="text-2xl">Set your password</CardTitle>
          <CardDescription>Create a password to activate your account</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="password">New Password</Label>
              <Input
                id="password"
                type="password"
                autoComplete="new-password"
                {...register("password")}
                aria-invalid={!!errors.password}
              />
              {errors.password && (
                <p className="text-sm text-destructive">{errors.password.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirmPassword">Confirm Password</Label>
              <Input
                id="confirmPassword"
                type="password"
                autoComplete="new-password"
                {...register("confirmPassword")}
                aria-invalid={!!errors.confirmPassword}
              />
              {errors.confirmPassword && (
                <p className="text-sm text-destructive">{errors.confirmPassword.message}</p>
              )}
            </div>

            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? "Setting password..." : "Set Password"}
            </Button>
          </form>
          {linkInvalid && (
            <div className="mt-6 space-y-3 border-t pt-4">
              {resendSent ? (
                <p className="text-sm text-muted-foreground">
                  If an invite is pending for that email, a new link is on its way. Check your inbox.
                </p>
              ) : (
                <>
                  <p className="text-sm text-muted-foreground">
                    Link expired? Enter your email to request a new one.
                  </p>
                  <div className="flex gap-2">
                    <Input
                      type="email"
                      placeholder="you@example.com"
                      value={resendEmail}
                      onChange={(e) => setResendEmail(e.target.value)}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleResendRequest}
                      disabled={isResending || !resendEmail}
                    >
                      {isResending ? "Sending..." : "Resend"}
                    </Button>
                  </div>
                </>
              )}
            </div>
          )}
        </CardContent>
      </Card>
      <p className="sr-only">
        <Link to="/login">Back to login</Link>
      </p>
    </div>
  );
}