import { useState } from "react";
import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useCreateAssessment } from "@workspace/api-client-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Brain, FileText, Briefcase, Loader2, Sparkles } from "lucide-react";

const formSchema = z.object({
  title: z.string().min(3, "Title must be at least 3 characters").max(100),
  difficulty: z.enum(["easy", "medium", "hard", "mixed"]).default("mixed"),
  targetQuestionCount: z.coerce.number().min(5).max(50).default(10),
  inputText: z.string().min(50, "Please provide enough context (min 50 characters)"),
});

export default function NewAssessment() {
  const [mode, setMode] = useState<"curriculum" | "jd">("curriculum");
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const createAssessment = useCreateAssessment();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: "",
      difficulty: "mixed",
      targetQuestionCount: 15,
      inputText: "",
    },
  });

  function onSubmit(values: z.infer<typeof formSchema>) {
    createAssessment.mutate({
      data: {
        ...values,
        mode,
      }
    }, {
      onSuccess: (data) => {
        toast({
          title: "Assessment created",
          description: "AI is now generating your questions.",
        });
        setLocation(`/assessments/${data.id}`);
      },
      onError: (error) => {
        toast({
          title: "Error creating assessment",
          description: "Please try again later.",
          variant: "destructive"
        });
      }
    });
  }

  return (
    <div className="p-6 md:p-10 space-y-8 max-w-4xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Create Assessment</h1>
        <p className="text-muted-foreground">Generate a structured assessment from your content.</p>
      </div>

      <Tabs value={mode} onValueChange={(v) => setMode(v as "curriculum" | "jd")} className="w-full">
        <TabsList className="grid w-full grid-cols-2 mb-8">
          <TabsTrigger value="curriculum" className="flex items-center gap-2">
            <FileText className="h-4 w-4" />
            From Curriculum / Course
          </TabsTrigger>
          <TabsTrigger value="jd" className="flex items-center gap-2">
            <Briefcase className="h-4 w-4" />
            From Job Description
          </TabsTrigger>
        </TabsList>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Brain className="h-5 w-5 text-primary" />
              {mode === "curriculum" ? "Curriculum Configuration" : "Role Configuration"}
            </CardTitle>
            <CardDescription>
              {mode === "curriculum" 
                ? "Paste course syllabus, modules, or reading materials. AI will extract key concepts."
                : "Paste the job description. AI will extract required skills and competencies."}
            </CardDescription>
          </CardHeader>
          
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)}>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <FormField
                    control={form.control}
                    name="title"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Assessment Title</FormLabel>
                        <FormControl>
                          <Input placeholder={mode === "curriculum" ? "e.g. Advanced React Patterns" : "e.g. Senior Frontend Engineer"} {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="difficulty"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Difficulty</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select..." />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="easy">Easy</SelectItem>
                              <SelectItem value="medium">Medium</SelectItem>
                              <SelectItem value="hard">Hard</SelectItem>
                              <SelectItem value="mixed">Mixed</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="targetQuestionCount"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Questions</FormLabel>
                          <FormControl>
                            <Input type="number" min={5} max={50} {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </div>

                <FormField
                  control={form.control}
                  name="inputText"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Source Material</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder={mode === "curriculum" 
                            ? "Paste syllabus, chapters, learning objectives..." 
                            : "Paste job responsibilities, requirements, technical stack..."} 
                          className="min-h-[250px] font-mono text-sm"
                          {...field} 
                        />
                      </FormControl>
                      <FormDescription>
                        The more detailed your input, the more targeted the questions will be.
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
              <CardFooter className="bg-muted/50 border-t px-6 py-4 flex justify-end">
                <Button 
                  type="submit" 
                  size="lg" 
                  disabled={createAssessment.isPending}
                  className="gap-2"
                >
                  {createAssessment.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Sparkles className="h-4 w-4" />
                  )}
                  Generate Assessment
                </Button>
              </CardFooter>
            </form>
          </Form>
        </Card>
      </Tabs>
    </div>
  );
}
