import { useState, useEffect } from "react";
import { useParams, Link, useLocation } from "wouter";
import { 
  useGetAssessment, 
  getGetAssessmentQueryKey, 
  useUpdateQuestion, 
  useDeleteQuestion,
  useGenerateAssessmentQuestions,
  useDeleteAssessment
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { 
  ArrowLeft, Download, RefreshCw, Trash2, 
  CheckCircle2, XCircle, Clock, Check, X,
  Pencil, Save, Loader2, Target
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

// We'll put QuestionCard inline here for simplicity and fast iteration,
// or extract it if it gets too large. It needs inline editing state.

export default function AssessmentReview() {
  const { id } = useParams<{ id: string }>();
  const assessmentId = parseInt(id || "0", 10);
  const [, setLocation] = useLocation(); // Not actually imported, I'll fix this
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: assessment, isLoading, error } = useGetAssessment(assessmentId, {
    query: { 
      enabled: !!assessmentId,
      // Poll every 3 seconds if generating
      refetchInterval: (query) => 
        query.state.data?.status === 'generating' ? 3000 : false
    }
  });

  const generateQuestions = useGenerateAssessmentQuestions();
  const deleteAssessment = useDeleteAssessment();

  const handleRegenerate = () => {
    generateQuestions.mutate({ id: assessmentId }, {
      onSuccess: () => {
        toast({ title: "Regeneration started" });
        queryClient.invalidateQueries({ queryKey: getGetAssessmentQueryKey(assessmentId) });
      }
    });
  };

  const handleDelete = () => {
    deleteAssessment.mutate({ id: assessmentId }, {
      onSuccess: () => {
        toast({ title: "Assessment deleted" });
        window.location.href = "/assessments"; // simplified nav
      }
    });
  };

  if (isLoading) {
    return <div className="p-10 space-y-6"><Skeleton className="h-10 w-1/3" /><Skeleton className="h-64 w-full" /></div>;
  }

  if (error || !assessment) {
    return <div className="p-10">Error loading assessment.</div>;
  }

  const { questions = [], skillCoverage = {} } = assessment;

  // Group questions by type
  const groupedQuestions = questions.reduce((acc, q) => {
    if (!acc[q.questionType]) acc[q.questionType] = [];
    acc[q.questionType].push(q);
    return acc;
  }, {} as Record<string, typeof questions>);

  const isGenerating = assessment.status === 'generating';

  return (
    <div className="p-6 md:p-10 max-w-7xl mx-auto space-y-8">
      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors w-fit">
          <ArrowLeft className="h-4 w-4" />
          <Link href="/assessments">Back to Assessments</Link>
        </div>

        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <h1 className="text-3xl font-bold tracking-tight">{assessment.title}</h1>
              <Badge variant={isGenerating ? "secondary" : "default"} className="capitalize">
                {isGenerating && <Loader2 className="mr-1 h-3 w-3 animate-spin" />}
                {assessment.status}
              </Badge>
            </div>
            <div className="flex items-center gap-3 text-sm text-muted-foreground">
              <span className="uppercase tracking-wider font-semibold text-[10px] border px-2 py-0.5 rounded">
                {assessment.mode}
              </span>
              <span>•</span>
              <span className="capitalize">{assessment.difficulty || "Mixed"} Difficulty</span>
              <span>•</span>
              <span>{assessment.targetQuestionCount} target questions</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={handleRegenerate} disabled={isGenerating}>
              <RefreshCw className={`h-4 w-4 mr-2 ${isGenerating ? 'animate-spin' : ''}`} />
              Regenerate
            </Button>
            <Button variant="outline" size="sm" asChild disabled={isGenerating || questions.length === 0}>
              <Link href={`/assessments/${assessment.id}/export`}>
                <Download className="h-4 w-4 mr-2" />
                Export JSON
              </Link>
            </Button>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="destructive" size="sm">
                  <Trash2 className="h-4 w-4" />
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
                  <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground">
                    Delete
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </div>
      </div>

      {isGenerating ? (
        <div className="flex flex-col items-center justify-center p-24 border border-dashed rounded-lg bg-muted/20">
          <Loader2 className="h-12 w-12 text-primary animate-spin mb-4" />
          <h3 className="text-xl font-semibold mb-2">Generating Intelligence...</h3>
          <p className="text-muted-foreground text-center max-w-md">
            The AI is analyzing the {assessment.mode} context, extracting key skills, and synthesizing high-quality evaluation questions. This usually takes 30-60 seconds.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          <div className="lg:col-span-1 space-y-6">
            {/* Skill Coverage Sidebar */}
            <div className="bg-card border rounded-lg p-5">
              <h3 className="font-semibold flex items-center gap-2 mb-4">
                <Target className="h-4 w-4 text-primary" />
                Skill Coverage
              </h3>
              
              {!skillCoverage || Object.keys(skillCoverage).length === 0 ? (
                <p className="text-sm text-muted-foreground">No skill data available.</p>
              ) : (
                <div className="space-y-4">
                  {Object.entries(skillCoverage).map(([skill, pct]) => (
                    <div key={skill} className="space-y-1.5">
                      <div className="flex justify-between text-xs">
                        <span className="font-medium truncate pr-2" title={skill}>{skill}</span>
                        <span className="text-muted-foreground">{pct}%</span>
                      </div>
                      <Progress value={pct} className="h-1.5" />
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Extracted Skills List */}
            {assessment.extractedSkills && assessment.extractedSkills.length > 0 && (
              <div className="bg-card border rounded-lg p-5">
                <h3 className="font-semibold mb-3 text-sm text-muted-foreground uppercase tracking-wider">
                  Extracted Concepts
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {assessment.extractedSkills.map((s, i) => (
                    <Badge key={i} variant="secondary" className="text-xs font-normal">
                      {s}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="lg:col-span-3">
            <Tabs defaultValue={Object.keys(groupedQuestions)[0] || "mcq"}>
              <div className="flex items-center justify-between mb-4">
                <TabsList>
                  {Object.entries(groupedQuestions).map(([type, qs]) => (
                    <TabsTrigger key={type} value={type} className="capitalize">
                      {type} <Badge variant="secondary" className="ml-2 px-1 py-0 text-[10px] min-w-5 text-center">{qs.length}</Badge>
                    </TabsTrigger>
                  ))}
                </TabsList>
                <div className="text-sm text-muted-foreground flex gap-4">
                  <span className="flex items-center gap-1"><CheckCircle2 className="h-4 w-4 text-success" /> {questions.filter(q => q.reviewStatus === 'accepted').length}</span>
                  <span className="flex items-center gap-1"><XCircle className="h-4 w-4 text-destructive" /> {questions.filter(q => q.reviewStatus === 'rejected').length}</span>
                  <span className="flex items-center gap-1"><Clock className="h-4 w-4 text-warning" /> {questions.filter(q => q.reviewStatus === 'pending').length}</span>
                </div>
              </div>

              {Object.entries(groupedQuestions).map(([type, qs]) => (
                <TabsContent key={type} value={type} className="space-y-4 focus-visible:outline-none">
                  {qs.map((question) => (
                    <QuestionCard key={question.id} question={question} />
                  ))}
                </TabsContent>
              ))}
            </Tabs>
          </div>
        </div>
      )}
    </div>
  );
}

// Question Card Component (Inline)
function QuestionCard({ question }: { question: any }) {
  const [isEditing, setIsEditing] = useState(false);
  const [editedText, setEditedText] = useState(question.questionText);
  const updateQuestion = useUpdateQuestion();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const handleStatusChange = (status: 'accepted' | 'rejected' | 'pending') => {
    updateQuestion.mutate({ id: question.id, data: { reviewStatus: status } }, {
      onSuccess: (data) => {
        // Optimistic update
        queryClient.setQueryData(getGetAssessmentQueryKey(question.assessmentId), (old: any) => {
          if (!old) return old;
          return {
            ...old,
            questions: old.questions.map((q: any) => q.id === question.id ? { ...q, reviewStatus: status } : q)
          };
        });
      }
    });
  };

  const handleSaveEdit = () => {
    updateQuestion.mutate({ id: question.id, data: { questionText: editedText } }, {
      onSuccess: (data) => {
        setIsEditing(false);
        queryClient.setQueryData(getGetAssessmentQueryKey(question.assessmentId), (old: any) => {
          if (!old) return old;
          return {
            ...old,
            questions: old.questions.map((q: any) => q.id === question.id ? { ...q, questionText: editedText } : q)
          };
        });
        toast({ title: "Question updated" });
      }
    });
  };

  const statusColors = {
    pending: "border-border bg-card",
    accepted: "border-success/50 bg-success/5",
    rejected: "border-destructive/50 bg-destructive/5 opacity-75"
  };

  const deleteQuestion = useDeleteQuestion();
  
  const handleDeleteQuestion = () => {
    deleteQuestion.mutate({ id: question.id }, {
      onSuccess: () => {
        queryClient.setQueryData(getGetAssessmentQueryKey(question.assessmentId), (old: any) => {
          if (!old) return old;
          return {
            ...old,
            questions: old.questions.filter((q: any) => q.id !== question.id)
          };
        });
        toast({ title: "Question deleted" });
      }
    });
  };

  return (
    <div className={`border rounded-lg p-5 transition-all duration-200 ${statusColors[question.reviewStatus as keyof typeof statusColors]}`}>
      <div className="flex justify-between items-start gap-4 mb-4">
        <div className="flex items-center gap-2 text-xs">
          <Badge variant="outline" className="capitalize">{question.difficulty}</Badge>
          <span className="text-muted-foreground">•</span>
          <span className="font-medium text-muted-foreground">{question.skill}</span>
        </div>
        
        <div className="flex items-center gap-1">
          {isEditing ? (
            <Button size="sm" variant="ghost" onClick={handleSaveEdit} className="h-8 text-primary">
              <Save className="h-4 w-4 mr-1" /> Save
            </Button>
          ) : (
            <Button size="icon" variant="ghost" onClick={() => setIsEditing(true)} className="h-8 w-8 text-muted-foreground hover:text-foreground">
              <Pencil className="h-4 w-4" />
            </Button>
          )}
          <div className="w-px h-4 bg-border mx-1"></div>
          <Button 
            size="icon" 
            variant="ghost" 
            onClick={() => handleStatusChange('accepted')}
            className={`h-8 w-8 ${question.reviewStatus === 'accepted' ? 'text-success bg-success/10' : 'text-muted-foreground hover:text-success'}`}
          >
            <Check className="h-4 w-4" />
          </Button>
          <Button 
            size="icon" 
            variant="ghost" 
            onClick={() => handleStatusChange('rejected')}
            className={`h-8 w-8 ${question.reviewStatus === 'rejected' ? 'text-destructive bg-destructive/10' : 'text-muted-foreground hover:text-destructive'}`}
          >
            <X className="h-4 w-4" />
          </Button>
          <div className="w-px h-4 bg-border mx-1"></div>
          <Button 
            size="icon" 
            variant="ghost" 
            onClick={handleDeleteQuestion}
            className="h-8 w-8 text-muted-foreground hover:text-destructive"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {isEditing ? (
        <Textarea 
          value={editedText} 
          onChange={(e) => setEditedText(e.target.value)} 
          className="mb-4 text-base font-medium"
          rows={3}
        />
      ) : (
        <p className="text-base font-medium mb-4">{question.questionText}</p>
      )}

      {/* Type specific rendering */}
      {question.questionType === 'mcq' && question.options && (
        <div className="space-y-2 mb-4">
          {question.options.map((opt: string, i: number) => (
            <div key={i} className={`p-2 rounded text-sm flex gap-3 border ${opt === question.correctAnswer ? 'border-primary bg-primary/5 text-primary-foreground font-medium' : 'border-transparent bg-muted/50 text-muted-foreground'}`}>
              <span className="font-mono opacity-50 select-none">{String.fromCharCode(65 + i)}.</span>
              <span>{opt}</span>
            </div>
          ))}
        </div>
      )}

      {question.questionType === 'coding' && (
        <div className="bg-zinc-950 rounded p-4 font-mono text-sm text-zinc-50 mb-4 overflow-x-auto">
          <pre><code>{question.correctAnswer || "// Code implementation here"}</code></pre>
        </div>
      )}

      {question.questionType === 'saq' && question.correctAnswer && (
        <div className="bg-muted p-3 rounded text-sm mb-4 border border-border/50">
          <span className="font-semibold text-xs uppercase tracking-wider mb-1 block text-muted-foreground">Expected Answer:</span>
          {question.correctAnswer}
        </div>
      )}

      {question.explanation && (
        <div className="text-sm text-muted-foreground border-t pt-3 mt-2">
          <span className="font-semibold">Explanation:</span> {question.explanation}
        </div>
      )}
    </div>
  );
}
