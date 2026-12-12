import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Eye, EyeOff } from "lucide-react";
import { useState, type ReactNode } from "react";
import { useForm, type UseFormRegisterReturn } from "react-hook-form";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router";
import type { z } from "zod";
import { ErrorState, Eyebrow } from "../../components/common/common";
import { Seo } from "../../components/common/seo";
import { Button } from "../../components/ui/button";
import { Field } from "../../components/ui/fields";
import { config } from "../../config/site";
import {
  demoCredentials,
  forgotSchema,
  loginSchema,
  registerSchema,
  resetSchema,
} from "../../features/auth/schemas";
import { exchangeAuthCode } from "../../features/auth/callback";
import { requireSupabase } from "../../services/supabase";
import { ServiceError } from "../../lib/query";
import { keys } from "../../lib/query";
import { services } from "../../services";
import { useAuthLifecycle } from "../../features/auth/provider";

export function PasswordField({
  label = "Password",
  error,
  registration,
  autocomplete = "current-password",
}: {
  label?: string;
  error?: string;
  registration: UseFormRegisterReturn;
  autocomplete?: string;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="password-field">
      <Field label={label} error={error}>
        <input
          required
          type={visible ? "text" : "password"}
          autoComplete={autocomplete}
          {...registration}
        />
      </Field>
      <button
        type="button"
        className="password-toggle icon-button"
        aria-label={
          visible
            ? "Hide " + label.toLowerCase()
            : "Show " + label.toLowerCase()
        }
        onClick={() => setVisible(!visible)}
      >
        {visible ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </div>
  );
}

function Frame({
  title,
  path,
  children,
}: {
  title: string;
  path: string;
  children: ReactNode;
}) {
  return (
    <>
      <Seo
        title={title}
        path={path}
        description="Krishna Narmada Agro customer account."
        noIndex
      />
      <section className="section auth-section">
        <div className="container">
          <div className="form-panel auth-panel">
            <Eyebrow>
              {config.preview ? "Account preview" : "Your account"}
            </Eyebrow>
            <h1>{title}</h1>
            {children}
          </div>
        </div>
      </section>
    </>
  );
}

export function Login() {
  const { signedOut, expired } = useAuthLifecycle();
  const [params] = useSearchParams();
  const client = useQueryClient();
  const navigate = useNavigate();
  const admin = params.get("workspace") === "admin";
  const session = useQuery({
    queryKey: keys.session,
    queryFn: services.auth.session,
  });
  const form = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });
  const {
    register,
    formState: { errors },
  } = form;
  const mutation = useMutation({
    mutationFn: services.auth.login,
    onSuccess: (value) => {
      client.setQueryData(keys.session, value);
      navigate(value.profile.role === "admin" ? "/admin" : "/account", {
        replace: true,
      });
    },
  });

  if (session.data)
    return (
      <Navigate
        to={session.data.profile.role === "admin" ? "/admin" : "/account"}
        replace
      />
    );
  return (
    <Frame title={admin ? "Admin sign in" : "Sign in"} path="/login">
      {config.preview ? (
        <p>
          Use a sample account. The session ends when you reload or sign out.
        </p>
      ) : (
        <p>Sign in with your verified email and password.</p>
      )}
      {(signedOut || params.get("notice") === "signed-out") && (
        <p className="notice success" role="status">
          You have signed out successfully.
        </p>
      )}
      {(expired || params.get("notice") === "expired") && (
        <p className="notice" role="status">
          Your session expired. Sign in again to continue.
        </p>
      )}
      {config.preview && (
        <div className="button-row sample-login">
          <Button
            variant="outline"
            disabled={mutation.isPending}
            onClick={() => {
              form.reset(demoCredentials.customer);
              mutation.reset();
            }}
          >
            Fill buyer demo
          </Button>
          <Button
            variant="outline"
            disabled={mutation.isPending}
            onClick={() => {
              form.reset(demoCredentials.admin);
              mutation.reset();
            }}
          >
            Fill admin demo
          </Button>
        </div>
      )}
      <form
        className="form-stack"
        noValidate
        onSubmit={form.handleSubmit((values) => mutation.mutate(values))}
      >
        <Field label="Email" error={errors.email?.message}>
          <input
            required
            type="email"
            autoComplete="username"
            {...register("email")}
          />
        </Field>
        <PasswordField
          error={errors.password?.message}
          registration={register("password")}
        />
        {mutation.isError && <ErrorState error={mutation.error} />}
        <Button type="submit" disabled={mutation.isPending}>
          {mutation.isPending ? "Signing in…" : "Sign in"}
        </Button>
      </form>
      <div className="auth-links">
        <Link to="/forgot-password">Forgot password?</Link>
        <Link to="/register">Create an account</Link>
      </div>
    </Frame>
  );
}

export function Register() {
  const form = useForm<z.infer<typeof registerSchema>>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: "", email: "", company: "", password: "" },
  });
  const {
    register,
    formState: { errors },
  } = form;
  const mutation = useMutation({ mutationFn: services.auth.register });

  return (
    <Frame title="Create an account" path="/register">
      {mutation.isSuccess ? (
        <div className="notice success" role="status">
          <div>
            <h3>
              {config.preview
                ? "Verification step simulated"
                : "Check your email"}
            </h3>
            <p>
              {config.preview
                ? "No email was sent. Sign in with the sample buyer to explore the account."
                : "If registration was accepted, use the verification email in this browser, then sign in. If you already have an account, sign in or reset your password."}
            </p>
            <Link to="/login">Back to sign in</Link>
          </div>
        </div>
      ) : (
        <form
          className="form-stack"
          noValidate
          onSubmit={form.handleSubmit((values) => mutation.mutate(values))}
        >
          <p>
            {config.preview
              ? "Preview registration simulates email verification."
              : "Create an account to keep track of enquiries submitted while signed in. Verify your email before signing in."}
          </p>
          <Field label="Full name" error={errors.name?.message}>
            <input required autoComplete="name" {...register("name")} />
          </Field>
          <Field label="Company (optional)" error={errors.company?.message}>
            <input autoComplete="organization" {...register("company")} />
          </Field>
          <Field label="Email" error={errors.email?.message}>
            <input
              required
              type="email"
              autoComplete="email"
              {...register("email")}
            />
          </Field>
          <PasswordField
            error={errors.password?.message}
            registration={register("password")}
            autocomplete="new-password"
          />
          {mutation.isError && <ErrorState error={mutation.error} />}
          <Button type="submit" disabled={mutation.isPending}>
            {mutation.isPending ? "Registering…" : "Register"}
          </Button>
        </form>
      )}
      {!mutation.isSuccess && (
        <div className="auth-links">
          <Link to="/login">Already have an account?</Link>
        </div>
      )}
    </Frame>
  );
}

export function ForgotPassword() {
  const form = useForm<z.infer<typeof forgotSchema>>({
    resolver: zodResolver(forgotSchema),
    defaultValues: { email: "" },
  });
  const mutation = useMutation({ mutationFn: services.auth.requestReset });

  return (
    <Frame title="Forgot your password?" path="/forgot-password">
      {mutation.isSuccess ? (
        <div className="notice success" role="status">
          <div>
            <h3>
              {config.preview ? "Reset request simulated" : "Check your email"}
            </h3>
            <p>
              {config.preview
                ? "No email was sent. Continue to test the reset screen."
                : "If this email belongs to an account, a recovery link will arrive shortly. Open it in this browser."}
            </p>
            {config.preview && (
              <Link to="/reset-password">Open preview reset</Link>
            )}
          </div>
        </div>
      ) : (
        <form
          className="form-stack"
          noValidate
          onSubmit={form.handleSubmit((values) =>
            mutation.mutate(values.email),
          )}
        >
          <Field label="Email" error={form.formState.errors.email?.message}>
            <input
              required
              type="email"
              autoComplete="email"
              {...form.register("email")}
            />
          </Field>
          {mutation.isError && <ErrorState error={mutation.error} />}
          <Button type="submit" disabled={mutation.isPending}>
            {mutation.isPending
              ? "Requesting reset…"
              : "Request password reset"}
          </Button>
        </form>
      )}
      <div className="auth-links">
        <Link to="/login">Back to sign in</Link>
      </div>
    </Frame>
  );
}

export function ResetPassword() {
  const form = useForm<z.infer<typeof resetSchema>>({
    resolver: zodResolver(resetSchema),
    defaultValues: { password: "", confirmation: "" },
  });
  const recovery = useQuery({
    queryKey: ["auth-recovery"],
    enabled: !config.preview,
    retry: false,
    queryFn: async () => {
      await exchangeAuthCode();
      const { data } = await requireSupabase().auth.getUser();
      if (!data.user)
        throw new ServiceError(
          "INVALID_SESSION",
          "Open a valid recovery email link in this browser first.",
        );
      return true;
    },
  });
  const mutation = useMutation({ mutationFn: services.auth.resetPassword });
  const {
    formState: { errors },
    register,
  } = form;

  return (
    <Frame title="Set a new password" path="/reset-password">
      {!config.preview && recovery.isError && (
        <ErrorState error={recovery.error} />
      )}
      {mutation.isSuccess ? (
        <div className="notice success" role="status">
          <div>
            <h3>
              {config.preview ? "Password reset simulated" : "Password updated"}
            </h3>
            <p>
              {config.preview
                ? "No account password was changed."
                : "Sign in again with your new password."}
            </p>
            <Link to="/login">Back to sign in</Link>
          </div>
        </div>
      ) : (
        <form
          className="form-stack"
          noValidate
          onSubmit={form.handleSubmit((values) =>
            mutation.mutate(values.password),
          )}
        >
          <p>
            Start with a{" "}
            <Link to="/forgot-password">password reset request</Link>.
          </p>
          <PasswordField
            label="New password"
            error={errors.password?.message}
            registration={register("password")}
            autocomplete="new-password"
          />
          <PasswordField
            label="Confirm password"
            error={errors.confirmation?.message}
            registration={register("confirmation")}
            autocomplete="new-password"
          />
          {mutation.isError && <ErrorState error={mutation.error} />}
          <Button
            type="submit"
            disabled={mutation.isPending || (!config.preview && !recovery.data)}
          >
            {mutation.isPending ? "Resetting…" : "Update password"}
          </Button>
        </form>
      )}
    </Frame>
  );
}
