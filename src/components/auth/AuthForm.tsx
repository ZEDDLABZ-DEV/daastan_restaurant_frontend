import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { motion } from "framer-motion";
import { useAuth } from "../../lib/AuthContext";
import { authApi } from "../../lib/api/user";
import { useNavigate } from "react-router-dom";
import { shiftApi } from '../../lib/api/shift';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "../../components/ui/form";
import { Input } from "../../components/ui/input";
import { Button } from "../../components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "../../components/ui/card";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

// Form validation schemas
const loginSchema = z.object({
  email: z
    .string()
    .min(1, { message: "User ID, Email, or Phone number is required" }),
  password: z
    .string()
    .min(6, { message: "Password must be at least 6 characters" }),
});

const signupSchema = z
  .object({
    name: z.string().min(2, { message: "Name must be at least 2 characters" }),
    userCode: z.string().min(2, { message: "User ID is required" }),
    aadharCard: z
      .string()
      .min(12, { message: "Aadhar Card Number must be 12 digits" })
      .max(12, { message: "Aadhar Card Number must be 12 digits" })
      .regex(/^[0-9]+$/, { message: "Aadhar Card must contain numbers only" }),
    password: z
      .string()
      .min(6, { message: "Password must be at least 6 characters" }),
    confirmPassword: z.string(),
    termsAccepted: z.boolean().refine((val) => val === true, {
      message: "You must accept the Terms & Conditions to register",
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords don't match",
    path: ["confirmPassword"],
  });

type LoginFormValues = z.infer<typeof loginSchema>;
type SignupFormValues = z.infer<typeof signupSchema>;

interface AuthFormProps {
  type: "login" | "signup";
  onSuccess?: () => void;
}

export function AuthForm({ type, onSuccess }: AuthFormProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [registrationPending, setRegistrationPending] = useState(false);
  const [pendingMessage, setPendingMessage] = useState<string>("");
  const [loginError, setLoginError] = useState<string>("");
  const { login } = useAuth();
  const navigate = useNavigate();
  const [showShiftPrompt, setShowShiftPrompt] = useState(false);
  const [activeShift, setActiveShift] = useState<any>(null);

  const isLogin = type === "login";
  const schema = isLogin ? loginSchema : signupSchema;

  const form = useForm<any>({
    resolver: zodResolver(schema),
    defaultValues: isLogin
      ? { email: "", password: "" }
      : {
          name: "",
          userCode: "",
          aadharCard: "",
          password: "",
          confirmPassword: "",
          termsAccepted: false,
        },
  });

  const onSubmit = async (values: any) => {
    setIsLoading(true);
    setLoginError("");
    try {
      if (isLogin) {
        const { token, user } = await authApi.login(
          (values as LoginFormValues).email,
          (values as LoginFormValues).password
        );
        login(token, user.role);
        // Check for shift roles
        if (["waiter", "chef", "pos-admin"].includes(user.role)) {
          try {
            const shift = await shiftApi.getActive();
            if (!shift) setShowShiftPrompt(true);
            else setActiveShift(shift);
          } catch {
            setShowShiftPrompt(true);
          }
        }
        toast.success(`Welcome back, ${user.name}!`);
        if (onSuccess) onSuccess();
      } else {
        const result = await authApi.signup({
          name: (values as SignupFormValues).name,
          userCode: (values as SignupFormValues).userCode,
          aadharCard: (values as SignupFormValues).aadharCard,
          password: (values as SignupFormValues).password,
          termsAccepted: (values as SignupFormValues).termsAccepted,
        });

        setPendingMessage(
          result.message ||
            "Registration submitted successfully! Your account is currently pending Admin Approval.",
        );
        setRegistrationPending(true);
        toast.success("Registration request submitted!");
      }
    } catch (error: any) {
      console.error("Auth error:", error);
      const serverMsg =
        error.response?.data?.message ||
        error.message ||
        "An unexpected error occurred.";

      if (error.response?.status === 403 || serverMsg.includes("pending Admin Approval")) {
        setLoginError(serverMsg);
        toast.error("Account Pending Approval");
      } else {
        setLoginError(serverMsg);
        toast.error(serverMsg);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const formVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.4 } },
  };

  const inputVariants = {
    hidden: { opacity: 0, x: -20 },
    visible: (i: number) => ({
      opacity: 1,
      x: 0,
      transition: { delay: i * 0.1, duration: 0.3 },
    }),
  };

  if (registrationPending) {
    return (
      <motion.div initial="hidden" animate="visible" variants={formVariants}>
        <Card className="w-full max-w-md mx-auto border-amber-200 bg-amber-50/40">
          <CardHeader className="text-center">
            <div className="mx-auto w-12 h-12 rounded-full bg-amber-100 flex items-center justify-center mb-2">
              <Loader2 className="h-6 w-6 text-amber-600 animate-spin" />
            </div>
            <CardTitle className="text-xl font-bold text-amber-950">
              Registration Submitted!
            </CardTitle>
            <CardDescription className="text-amber-800/90 text-sm mt-1">
              Awaiting Admin Approval
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-center text-xs text-amber-900 leading-relaxed">
            <p>{pendingMessage}</p>
            <p className="bg-white p-3 rounded-lg border border-amber-200 text-gray-700 font-medium">
              Once an Administrator reviews and approves your registration, you will be able to sign in with your credentials.
            </p>
          </CardContent>
          <CardFooter>
            <Button
              className="w-full bg-amber-600 hover:bg-amber-700 text-white font-bold"
              onClick={() => {
                setRegistrationPending(false);
                navigate("/login");
              }}
            >
              Back to Sign In
            </Button>
          </CardFooter>
        </Card>
      </motion.div>
    );
  }

  return (
    <motion.div initial="hidden" animate="visible" variants={formVariants}>
      <Card className="w-full max-w-md mx-auto">
        <CardHeader>
          <CardTitle className="text-2xl font-bold text-center">
            {isLogin ? "Welcome Back" : "Create Account"}
          </CardTitle>
          <CardDescription className="text-center">
            {isLogin
              ? "Enter your credentials to access your account"
              : "Fill in your details to submit account registration"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loginError && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-800 font-medium leading-relaxed">
              {loginError}
            </div>
          )}

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3.5">
              {!isLogin && (
                <>
                  <motion.div
                    custom={0}
                    variants={inputVariants}
                    initial="hidden"
                    animate="visible"
                  >
                    <FormField
                      control={form.control}
                      name="name"
                      render={({ field }: { field: any }) => (
                        <FormItem>
                          <FormLabel>Full Name</FormLabel>
                          <FormControl>
                            <Input placeholder="Your full name" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </motion.div>

                  <motion.div
                    custom={1}
                    variants={inputVariants}
                    initial="hidden"
                    animate="visible"
                  >
                    <FormField
                      control={form.control}
                      name="userCode"
                      render={({ field }: { field: any }) => (
                        <FormItem>
                          <FormLabel>User ID / Employee ID</FormLabel>
                          <FormControl>
                            <Input placeholder="e.g. USR-1001" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </motion.div>
                </>
              )}

              {isLogin && (
                <motion.div
                  custom={0}
                  variants={inputVariants}
                  initial="hidden"
                  animate="visible"
                >
                  <FormField
                    control={form.control}
                    name="email"
                    render={({ field }: { field: any }) => (
                      <FormItem>
                        <FormLabel>User ID, Email or Phone Number</FormLabel>
                        <FormControl>
                          <Input
                            type="text"
                            placeholder="User ID, name@example.com or phone"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </motion.div>
              )}

              {!isLogin && (
                <motion.div
                  custom={3}
                  variants={inputVariants}
                  initial="hidden"
                  animate="visible"
                >
                  <FormField
                    control={form.control}
                    name="aadharCard"
                    render={({ field }: { field: any }) => (
                      <FormItem>
                        <FormLabel>Aadhar Card Number</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="12-digit Aadhar Card Number"
                            maxLength={12}
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </motion.div>
              )}

              <motion.div
                custom={isLogin ? 1 : 4}
                variants={inputVariants}
                initial="hidden"
                animate="visible"
              >
                <FormField
                  control={form.control}
                  name="password"
                  render={({ field }: { field: any }) => (
                    <FormItem>
                      <FormLabel>Password</FormLabel>
                      <FormControl>
                        <Input
                          type="password"
                          placeholder="••••••••"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </motion.div>

              {!isLogin && (
                <>
                  <motion.div
                    custom={5}
                    variants={inputVariants}
                    initial="hidden"
                    animate="visible"
                  >
                    <FormField
                      control={form.control}
                      name="confirmPassword"
                      render={({ field }: { field: any }) => (
                        <FormItem>
                          <FormLabel>Confirm Password</FormLabel>
                          <FormControl>
                            <Input
                              type="password"
                              placeholder="••••••••"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </motion.div>

                  <motion.div
                    custom={6}
                    variants={inputVariants}
                    initial="hidden"
                    animate="visible"
                  >
                    <FormField
                      control={form.control}
                      name="termsAccepted"
                      render={({ field }: { field: any }) => (
                        <FormItem className="flex flex-row items-start space-x-2.5 space-y-0 rounded-md border p-3 bg-gray-50/50">
                          <FormControl>
                            <input
                              type="checkbox"
                              checked={field.value}
                              onChange={field.onChange}
                              className="h-4 w-4 mt-0.5 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                            />
                          </FormControl>
                          <div className="space-y-0.5 leading-none">
                            <FormLabel className="text-xs font-normal text-gray-700 cursor-pointer">
                              I accept the <span className="font-semibold text-indigo-700">Terms & Conditions</span> and verify that my Aadhar details are accurate.
                            </FormLabel>
                            <FormMessage />
                          </div>
                        </FormItem>
                      )}
                    />
                  </motion.div>
                </>
              )}

              <motion.div
                className="pt-2"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.3, duration: 0.3 }}
              >
                <Button type="submit" className="w-full font-bold" disabled={isLoading}>
                  {isLoading && (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  )}
                  {isLogin ? "Sign In" : "Submit Registration for Approval"}
                </Button>
              </motion.div>
            </form>
          </Form>
        </CardContent>
      </Card>
      {showShiftPrompt && (
        <div className="p-4 bg-yellow-100 rounded mt-4">
          <div className="mb-2">
            You have not started your shift. Would you like to start now?
          </div>
          <Button
            onClick={async () => {
              await shiftApi.start();
              setShowShiftPrompt(false);
              toast.success("Shift started!");
            }}
          >
            Start Shift
          </Button>
        </div>
      )}
      {activeShift && (
        <div className="p-4 bg-green-100 rounded mt-4">
          <div className="mb-2">
            Active Shift started at:{" "}
            {new Date(activeShift.startTime).toLocaleString()}
          </div>
          <Button
            onClick={async () => {
              await shiftApi.end();
              setActiveShift(null);
              toast.success("Shift ended!");
            }}
          >
            End Shift
          </Button>
        </div>
      )}
    </motion.div>
  );
}
