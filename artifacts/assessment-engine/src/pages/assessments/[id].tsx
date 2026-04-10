import { useState } from "react";
import { useParams, Link, useLocation } from "wouter";
import {
  useGetAssessment,
  getGetAssessmentQueryKey,
  useUpdateQuestion,
  useDeleteQuestion,
  useGenerateAssessmentQuestions,
  useDeleteAssessment,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import {
  ArrowLeft, Download, RefreshCw, Trash2,
  CheckCircle2, XCircle, Clock, Check, X,
  Pencil, Save, Loader2, Tag, BarChart3,
  BookOpen, MessageSquare, Code2, Layers,
} from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Textarea } from "@/components/ui/textarea";

const SECTION_CONFIG: Record<string, { label: string; icon: React.ElementType; color: string }> = {
  mcq:     { label: "Quiz",         icon: BookOpen,      color: "text-blue-600" },
  saq:     { label: "Short Answer", icon: MessageSquare, color: "text-violet-600" },
  coding:  { label: "Coding",       icon: Code2,         color: "text-emerald-600" },
  caselet: { label: "Case Study",   icon: Layers,        color: "text-amber-600" },
};

export default function AssessmentReview() {
  const { id } = useParams<{ id: string }>();
  const assessmentId = parseInt(id || "0", 10);
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: assessment, isLoading, error } = useGetAssessment(assessmentId, {
    query: {
      enabled: !!assessmentId,
      refetchInterval: (query) =>
        query.state.data?.status === "generating" ? 3000 : false,
    },
  });

  const generateQuestions = useGenerateAssessmentQuestions();
  const deleteAssessment = useDeleteAssessment();

  const handleRegenerate = () => {
    generateQuestions.mutate(
      { id: assessmentId },
      {
        onSuccess: () => {
          toast({ title: "Regeneration started" });
          queryClient.invalidateQueries({ queryKey: getGetAssessmentQueryKey(assessmentId) });
        },
      }
    );
  };

  const handleDelete = () => {
    deleteAssessment.mutate(
      { id: assessmentId },
      {
        onSuccess: () => {
          toast({ title: "Assessment deleted" });
          setLocation("/assessments");
        },
      }
    );
  };

  if (isLoading) {
    return (
      <div className="p-10 space-y-6 max-w-5xl mx-auto">
        <Skeleton className="h-8 w-1/3" />
        <Skeleton className="h-5 w-1/2" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (error || !assessment) {
    return (
      <div className="p-10 text-center">
        <p className="text-destructive font-medium">Error loading assessment.</p>
        <Link href="/assessments" className="text-sm text-muted-foreground underline mt-2 block">
          Back to Assessments
        </Link>
      </div>
    );
  }

  const questions = assessment.questions ?? [];
  const skillCoverage = (assessment.skillCoverage ?? {}) as Record<string, number>;
  const extractedSkills = assessment.extractedSkills ?? [];
  const isGenerating = assessment.status === "generating";
  const isPending = assessment.status === "pending";

  const groupedQuestions = questions.reduce(
    (acc, q) => {
      if (!acc[q.questionType]) acc[q.questionType] = [];
      acc[q.questionType].push(q);
      return acc;
    },
    {} as Record<string, typeof questions>
  );

  const typeOrder = ["mcq", "saq", "coding", "caselet"];
  const availableTypes = typeOrder.filter((t) => groupedQuestions[t]?.length > 0);

  const accepted = questions.filter((q) => q.reviewStatus === "accepted").length;
  const rejected = questions.filter((q) => q.reviewStatus === "rejected").length;
  const pending = questions.filter((q) => q.reviewStatus === "pending").length;

  return (
    <div className="p-6 md:p-10 max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <Link
          href="/assessments"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors mb-4"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Assessments
        </Link>

        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold tracking-tight">{assessment.title}</h1>
              <Badge
                variant={isGenerating ? "secondary" : assessment.status === "error" ? "destructive" : "default"}
                className="capitalize"
              >
                {isGenerating && <Loader2 className="mr-1 h-3 w-3 animate-spin" />}
                {assessment.status}
              </Badge>
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <span className="uppercase tracking-wider font-semibold text-[10px] border px-2 py-0.5 rounded">
                {assessment.mode === "curriculum" ? "Curriculum" : "Job Role"}
              </span>
              <span>•</span>
              <span className="capitalize">{assessment.difficulty || "Mixed"} Difficulty</span>
              <span>•</span>
              <span>{assessment.targetQuestionCount} target questions</span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Button
              variant="outline"
              size="sm"
              onClick={handleRegenerate}
              disabled={isGenerating}
              className="gap-1.5"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isGenerating ? "animate-spin" : ""}`} />
              Regenerate
            </Button>
            <Button
              variant="outline"
              size="sm"
              asChild
              disabled={isGenerating || questions.length === 0}
            >
              <Link href={`/assessments/${assessment.id}/export`} className="gap-1.5 inline-flex items-center">
                <Download className="h-3.5 w-3.5" />
                Export JSON
              </Link>
            </Button>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="destructive" size="sm">
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete Assessment?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This will permanently delete this assessment and all its questions.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={handleDelete}
                    className="bg-destructive text-destructive-foreground"
                  >
                    Delete
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </div>
      </div>

      {/* Generating State */}
      {(isGenerating || isPending) ? (
        <div className="flex flex-col items-center justify-center p-20 border border-dashed rounded-xl bg-muted/20">
          <Loader2 className="h-10 w-10 text-primary animate-spin mb-4" />
          <h3 className="text-lg font-semibold mb-2">Generating Assessment...</h3>
          <p className="text-sm text-muted-foreground text-center max-w-sm">
            The AI is identifying key skills and synthesizing evaluation questions across all sections. This takes about 30–60 seconds.
          </p>
        </div>
      ) : (
        <div className="space-y-6">

          {/* ── EXTRACTED KEYWORDS — shown first, prominent ── */}
          {extractedSkills.length > 0 && (
            <div className="bg-card border rounded-xl p-5 space-y-3">
              <div className="flex items-center gap-2">
                <Tag className="h-4 w-4 text-primary shrink-0" />
                <h2 className="font-semibold text-sm">Extracted Skills & Keywords</h2>
                <span className="text-xs text-muted-foreground ml-auto">{extractedSkills.length} identified</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {extractedSkills.map((skill, i) => (
                  <Badge
                    key={i}
                    variant="secondary"
                    className="text-xs font-medium px-2.5 py-1 rounded-full"
                  >
                    {skill}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {/* ── SKILL COVERAGE ── */}
          {Object.keys(skillCoverage).length > 0 && (
            <div className="bg-card border rounded-xl p-5 space-y-3">
              <div className="flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-primary shrink-0" />
                <h2 className="font-semibold text-sm">Skill Coverage</h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3">
                {Object.entries(skillCoverage).map(([skill, pct]) => (
                  <div key={skill} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-medium truncate pr-2" title={skill}>{skill}</span>
                      <span className="text-muted-foreground shrink-0">{pct}%</span>
                    </div>
                    <Progress value={pct} className="h-1.5" />
                  </div>
                ))}
              </div>
            </div>
          )}

          <Separator />

          {/* ── QUESTION SECTIONS ── */}
          {questions.length === 0 ? (
            <div className="text-center p-16 border border-dashed rounded-xl text-muted-foreground">
              <p className="font-medium mb-1">No questions generated yet.</p>
              <Button variant="outline" size="sm" onClick={handleRegenerate} className="mt-3 gap-1.5">
                <RefreshCw className="h-3.5 w-3.5" />
                Generate Now
              </Button>
            </div>
          ) : (
            <>
              {/* Review summary bar */}
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium text-muted-foreground">{questions.length} questions across {availableTypes.length} section{availableTypes.length !== 1 ? "s" : ""}</span>
                <div className="flex items-center gap-4">
                  <span className="flex items-center gap-1.5 text-emerald-600">
                    <CheckCircle2 className="h-4 w-4" /> {accepted} accepted
                  </span>
                  <span className="flex items-center gap-1.5 text-destructive">
                    <XCircle className="h-4 w-4" /> {rejected} rejected
                  </span>
                  <span className="flex items-center gap-1.5 text-muted-foreground">
                    <Clock className="h-4 w-4" /> {pending} pending
                  </span>
                </div>
              </div>

              <Tabs defaultValue={availableTypes[0] || "mcq"}>
                <TabsList className="flex gap-1 h-auto p-1 flex-wrap">
                  {availableTypes.map((type) => {
                    const cfg = SECTION_CONFIG[type] ?? { label: type, icon: BookOpen, color: "" };
                    const Icon = cfg.icon;
                    return (
                      <TabsTrigger
                        key={type}
                        value={type}
                        className="flex items-center gap-1.5 data-[state=active]:shadow-sm"
                      >
                        <Icon className={`h-3.5 w-3.5 ${cfg.color}`} />
                        {cfg.label}
                        <Badge
                          variant="secondary"
                          className="ml-1 px-1.5 py-0 text-[10px] min-w-5 text-center"
                        >
                          {groupedQuestions[type].length}
                        </Badge>
                      </TabsTrigger>
                    );
                  })}
                </TabsList>

                {availableTypes.map((type) => {
                  const cfg = SECTION_CONFIG[type] ?? { label: type, icon: BookOpen, color: "" };
                  return (
                    <TabsContent key={type} value={type} className="space-y-3 mt-4 focus-visible:outline-none">
                      <div className="flex items-center gap-2 mb-1">
                        <span className={`text-xs font-semibold uppercase tracking-wider ${cfg.color}`}>
                          {cfg.label} Section
                        </span>
                        <span className="text-xs text-muted-foreground">
                          — {groupedQuestions[type].length} question{groupedQuestions[type].length !== 1 ? "s" : ""}
                        </span>
                      </div>
                      {groupedQuestions[type].map((question) => (
                        <QuestionCard key={question.id} question={question} />
                      ))}
                    </TabsContent>
                  );
                })}
              </Tabs>
            </>
          )}
        </div>
      )}
    </div>
  );
}

function QuestionCard({ question }: { question: any }) {
  const [isEditing, setIsEditing] = useState(false);
  const [editedText, setEditedText] = useState(question.questionText);
  const updateQuestion = useUpdateQuestion();
  const deleteQuestion = useDeleteQuestion();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const handleStatusChange = (status: "accepted" | "rejected" | "pending") => {
    updateQuestion.mutate(
      { id: question.id, data: { reviewStatus: status } },
      {
        onSuccess: () => {
          queryClient.setQueryData(getGetAssessmentQueryKey(question.assessmentId), (old: any) => {
            if (!old) return old;
            return {
              ...old,
              questions: old.questions.map((q: any) =>
                q.id === question.id ? { ...q, reviewStatus: status } : q
              ),
            };
          });
        },
      }
    );
  };

  const handleSaveEdit = () => {
    updateQuestion.mutate(
      { id: question.id, data: { questionText: editedText } },
      {
        onSuccess: () => {
          setIsEditing(false);
          queryClient.setQueryData(getGetAssessmentQueryKey(question.assessmentId), (old: any) => {
            if (!old) return old;
            return {
              ...old,
              questions: old.questions.map((q: any) =>
                q.id === question.id ? { ...q, questionText: editedText } : q
              ),
            };
          });
          toast({ title: "Question updated" });
        },
      }
    );
  };

  const handleDelete = () => {
    deleteQuestion.mutate(
      { id: question.id },
      {
        onSuccess: () => {
          queryClient.setQueryData(getGetAssessmentQueryKey(question.assessmentId), (old: any) => {
            if (!old) return old;
            return {
              ...old,
              questions: old.questions.filter((q: any) => q.id !== question.id),
            };
          });
          toast({ title: "Question deleted" });
        },
      }
    );
  };

  const statusStyles: Record<string, string> = {
    pending:  "border-border bg-card",
    accepted: "border-emerald-500/40 bg-emerald-50/50 dark:bg-emerald-950/20",
    rejected: "border-destructive/30 bg-destructive/5 opacity-70",
  };

  const difficultyStyles: Record<string, string> = {
    easy:   "text-emerald-600 border-emerald-300 bg-emerald-50 dark:bg-emerald-950/30",
    medium: "text-amber-600 border-amber-300 bg-amber-50 dark:bg-amber-950/30",
    hard:   "text-red-600 border-red-300 bg-red-50 dark:bg-red-950/30",
  };

  return (
    <div
      className={`border rounded-xl p-5 transition-all duration-200 ${statusStyles[question.reviewStatus] ?? statusStyles.pending}`}
    >
      {/* Top row: meta + actions */}
      <div className="flex justify-between items-start gap-4 mb-3">
        <div className="flex items-center gap-2 flex-wrap">
          <span className={`text-[11px] font-semibold px-2 py-0.5 rounded border capitalize ${difficultyStyles[question.difficulty] ?? ""}`}>
            {question.difficulty}
          </span>
          <span className="text-xs text-muted-foreground">{question.skill}</span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {isEditing ? (
            <Button size="sm" variant="ghost" onClick={handleSaveEdit} className="h-8 text-primary gap-1">
              <Save className="h-3.5 w-3.5" /> Save
            </Button>
          ) : (
            <Button
              size="icon"
              variant="ghost"
              onClick={() => setIsEditing(true)}
              className="h-8 w-8 text-muted-foreground hover:text-foreground"
            >
              <Pencil className="h-3.5 w-3.5" />
            </Button>
          )}
          <div className="w-px h-4 bg-border mx-0.5" />
          <Button
            size="icon"
            variant="ghost"
            onClick={() => handleStatusChange("accepted")}
            title="Accept"
            className={`h-8 w-8 ${question.reviewStatus === "accepted" ? "text-emerald-600 bg-emerald-50 dark:bg-emerald-950/30" : "text-muted-foreground hover:text-emerald-600"}`}
          >
            <Check className="h-3.5 w-3.5" />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            onClick={() => handleStatusChange("rejected")}
            title="Reject"
            className={`h-8 w-8 ${question.reviewStatus === "rejected" ? "text-destructive bg-destructive/10" : "text-muted-foreground hover:text-destructive"}`}
          >
            <X className="h-3.5 w-3.5" />
          </Button>
          <div className="w-px h-4 bg-border mx-0.5" />
          <Button
            size="icon"
            variant="ghost"
            onClick={handleDelete}
            title="Delete"
            className="h-8 w-8 text-muted-foreground hover:text-destructive"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      {/* Question text */}
      {isEditing ? (
        <Textarea
          value={editedText}
          onChange={(e) => setEditedText(e.target.value)}
          className="mb-4 text-base font-medium"
          rows={3}
          autoFocus
        />
      ) : (
        <p className="text-base font-medium mb-4 leading-relaxed">{question.questionText}</p>
      )}

      {/* MCQ Options */}
      {question.questionType === "mcq" && question.options && (
        <div className="space-y-1.5 mb-4">
          {(question.options as string[]).map((opt: string, i: number) => (
            <div
              key={i}
              className={`px-3 py-2 rounded-lg text-sm flex gap-3 border ${
                opt === question.correctAnswer
                  ? "border-primary/40 bg-primary/5 font-medium text-primary"
                  : "border-border bg-muted/40 text-muted-foreground"
              }`}
            >
              <span className="font-mono shrink-0 opacity-60">{String.fromCharCode(65 + i)}.</span>
              <span>{opt}</span>
              {opt === question.correctAnswer && (
                <CheckCircle2 className="h-4 w-4 text-primary ml-auto shrink-0 mt-0.5" />
              )}
            </div>
          ))}
        </div>
      )}

      {/* Coding block */}
      {question.questionType === "coding" && question.correctAnswer && (
        <div className="bg-zinc-950 rounded-lg p-4 font-mono text-sm text-zinc-100 mb-4 overflow-x-auto">
          <div className="text-[10px] text-zinc-500 uppercase tracking-wider mb-2">Sample Solution</div>
          <pre><code>{question.correctAnswer}</code></pre>
        </div>
      )}

      {/* SAQ expected answer */}
      {question.questionType === "saq" && question.correctAnswer && (
        <div className="bg-muted/60 border border-border/60 rounded-lg px-4 py-3 text-sm mb-4">
          <span className="font-semibold text-[11px] uppercase tracking-wider text-muted-foreground block mb-1">
            Expected Answer
          </span>
          <p>{question.correctAnswer}</p>
        </div>
      )}

      {/* Caselet scenario note */}
      {question.questionType === "caselet" && question.correctAnswer && (
        <div className="bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200/60 rounded-lg px-4 py-3 text-sm mb-4">
          <span className="font-semibold text-[11px] uppercase tracking-wider text-amber-700 dark:text-amber-400 block mb-1">
            Model Answer / Key Points
          </span>
          <p className="text-muted-foreground">{question.correctAnswer}</p>
        </div>
      )}

      {/* Explanation */}
      {question.explanation && (
        <div className="text-sm text-muted-foreground border-t border-border/60 pt-3 mt-2 leading-relaxed">
          <span className="font-semibold text-foreground">Explanation:</span>{" "}
          {question.explanation}
        </div>
      )}
    </div>
  );
}
