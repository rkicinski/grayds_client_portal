
import { useState } from "react";
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogHeader, 
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
import { Lock } from "lucide-react";

const formSchema = z.object({
  password: z.string().min(1, { message: "Password is required" })
});

type PasswordModalProps = {
  isOpen: boolean;
  correctPassword: string | string[] | undefined;
  onPasswordSubmit: (isValid: boolean) => void;
  title: string;
  description: string;
};

export function PasswordModal({ 
  isOpen, 
  correctPassword, 
  onPasswordSubmit, 
  title, 
  description 
}: PasswordModalProps) {
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      password: "",
    },
  });

  const onSubmit = (values: z.infer<typeof formSchema>) => {
    setIsLoading(true);
    setError(null);
    
    // Add debug logging to check the password values
    console.log("Entered password:", values.password);
    console.log("Correct password:", correctPassword);
    
    setTimeout(() => {
      // Use trim() to remove any whitespace from the entered password
      const enteredPassword = values.password.trim();
      
      // Handle different correctPassword types (string, array, undefined)
      let isValid = false;
      
      if (typeof correctPassword === 'string') {
        // Single string password
        const expectedPassword = correctPassword.trim();
        console.log("Trimmed entered password:", enteredPassword);
        console.log("Trimmed correct password:", expectedPassword);
        isValid = enteredPassword === expectedPassword;
      } 
      else if (Array.isArray(correctPassword)) {
        // Array of passwords (any match is valid)
        isValid = correctPassword.some(pwd => {
          if (typeof pwd === 'string') {
            return pwd.trim() === enteredPassword;
          }
          return false;
        });
      }
      
      console.log("Password match result:", isValid);
      
      if (!isValid) {
        setError("Incorrect password. Please try again.");
        form.reset();
      } else {
        onPasswordSubmit(true);
      }
      
      setIsLoading(false);
    }, 500); // Small delay to simulate validation
  };

  return (
    <Dialog open={isOpen} onOpenChange={() => {}}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Lock className="h-5 w-5 text-primary" />
            {title}
          </DialogTitle>
          <DialogDescription>
            {description}
          </DialogDescription>
        </DialogHeader>
        
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Password</FormLabel>
                  <FormControl>
                    <Input
                      type="password"
                      placeholder="Enter password"
                      autoComplete="current-password"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            {error && (
              <div className="text-destructive text-sm mt-2">{error}</div>
            )}
            
            <Button 
              type="submit" 
              className="w-full"
              disabled={isLoading}
            >
              {isLoading ? "Verifying..." : "Submit"}
            </Button>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
