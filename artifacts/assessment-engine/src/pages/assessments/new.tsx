import { useState } from "react";
import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useCreateAssessment, useGenerateAssessmentQuestions } from "@workspace/api-client-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Brain, FileText, Briefcase, Loader2, Sparkles, GraduationCap, UserCheck } from "lucide-react";

const formSchema = z.object({
  title: z.string().min(3, "Title must be at least 3 characters").max(100),
  difficulty: z.enum(["easy", "medium", "hard", "mixed"]).default("mixed"),
  targetQuestionCount: z.coerce.number().min(5).max(50).default(15),
});

const CURRICULUM_EXAMPLES = [
  "Data Structures & Algorithms",
  "React & Modern JavaScript",
  "Machine Learning Fundamentals",
  "System Design",
  "Database Management Systems",
  "Operating Systems",
];

const JD_EXAMPLES = [
  "Senior Frontend Engineer",
  "Product Manager",
  "Data Scientist",
  "DevOps Engineer",
  "Backend Engineer (Python)",
  "UX Designer",
];

export default function NewAssessment() {
  const [mode, setMode] = useState<"curriculum" | "jd">("curriculum");
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const createAssessment = useCreateAssessment();
  const generateQuestions = useGenerateAssessmentQuestions();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: "",
      difficulty: "mixed",
      targetQuestionCount: 15,
    },
  });

  const examples = mode === "curriculum" ? CURRICULUM_EXAMPLES : JD_EXAMPLES;

  function onSubmit(values: z.infer<typeof formSchema>) {
    createAssessment.mutate(
      {
        data: {
          mode,
          title: values.title,
          difficulty: values.difficulty,
          targetQuestionCount: values.targetQuestionCount,
        },
      },
      {
        onSuccess: (data) => {
          generateQuestions.mutate(
            { id: data.id },
            {
              onSuccess: () => {
                toast({
                  title: "Assessment created",
                  description: "AI is now generating your questions.",
                });
                setLocation(`/assessments/${data.id}`);
              },
              onError: () => {
                setLocation(`/assessments/${data.id}`);
              },
            }
          );
        },
        onError: () => {
          toast({
            title: "Error creating assessment",
            description: "Please try again later.",
            variant: "destructive",
          });
        },
      }
    );
  }

  const isPending = createAssessment.isPending || generateQuestions.isPending;

  return (
    <div className="p-6 md:p-10 max-w-2xl mx-auto space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Create Assessment</h1>
        <p className="text-muted-foreground">
          Enter a topic or role — the AI will extract key skills and generate a structured assessment.
        </p>
      </div>

      <Tabs value={mode} onValueChange={(v) => { setMode(v as "curriculum" | "jd"); form.setValue("title", ""); }}>
        <TabsList className="grid w-full grid-cols-2 mb-2">
          <TabsTrigger value="curriculum" className="flex items-center gap-2">
            <GraduationCap className="h-4 w-4" />
            Course / Curriculum
          </TabsTrigger>
          <TabsTrigger value="jd" className="flex items-center gap-2">
            <UserCheck className="h-4 w-4" />
            Job Role / Hiring
          </TabsTrigger>
        </TabsList>
      </Tabs>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Brain className="h-5 w-5 text-primary" />
            {mode === "curriculum" ? "Course or Topic" : "Role or Position"}
          </CardTitle>
          <CardDescription>
            {mode === "curriculum"
              ? "Name the course, module, or subject area. The AI knows the standard skills and concepts."
              : "Name the job role or position. The AI will identify the required competencies automatically."}
          </CardDescription>
        </CardHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)}>
            <CardContent className="space-y-6">
              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      {mode === "curriculum" ? "Course / Topic Name" : "Job Title / Role Name"}
                    </FormLabel>
                    <FormControl>
                      <Input
                        placeholder={
                          mode === "curriculum"
                            ? "e.g. Data Structures & Algorithms"
                            : "e.g. Senior Product Manager"
                        }
                        className="text-base"
                        {...field}
                      />
                    </FormControl>
                    <FormDescription>
                      Quick examples — click to fill:
                    </FormDescription>
                    <div className="flex flex-wrap gap-2 pt-1">
                      {examples.map((ex) => (
                        <button
                          key={ex}
                          type="button"
                          onClick={() => form.setValue("title", ex, { shouldValidate: true })}
                          className="text-xs px-2.5 py-1 rounded-full border border-border hover:border-primary hover:text-primary transition-colors text-muted-foreground"
                        >
                          {ex}
                        </button>
                      ))}
                    </div>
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
                      <FormLabel>Difficulty Level</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="easy">Easy</SelectItem>
                          <SelectItem value="medium">Medium</SelectItem>
                          <SelectItem value="hard">Hard</SelectItem>
                          <SelectItem value="mixed">Mixed (Recommended)</SelectItem>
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
                      <FormLabel>Number of Questions</FormLabel>
                      <FormControl>
                        <Input type="number" min={5} max={50} {...field} />
                      </FormControl>
                      <FormDescription>Between 5 and 50</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </CardContent>

            <CardFooter className="bg-muted/40 border-t px-6 py-4 flex justify-between items-center">
              <p className="text-xs text-muted-foreground">
                AI will auto-extract skills and generate questions across Quiz, Short Answer, Coding, and Case Study sections.
              </p>
              <Button type="submit" size="lg" disabled={isPending} className="gap-2 ml-4 shrink-0">
                {isPending ? (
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
    </div>
  );
}
