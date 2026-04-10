"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import Link from "next/link";
import { PlusCircle, FileText, CheckCircle2, ListChecks, Target, BrainCircuit } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";

export default function Dashboard() {
  const { data: stats, isLoading, error } = useQuery({
    queryKey: ["stats"],
    queryFn: api.getStats,
  });

  if (isLoading) {
    return (
      <div className="p-6 md:p-10 space-y-6 max-w-6xl mx-auto">
        <h1 className="text-2xl font-bold tracking-tight">Overview</h1>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <Card key={i}>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <Skeleton className="h-4 w-[100px]" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-8 w-[60px]" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="p-6 md:p-10 flex flex-col items-center justify-center min-h-[50vh]">
        <div className="text-destructive mb-4">
          <BrainCircuit className="h-12 w-12" />
        </div>
        <h2 className="text-xl font-bold mb-2">Failed to load statistics</h2>
        <p className="text-muted-foreground">Please check your connection and try again.</p>
      </div>
    );
  }

  const acceptanceRate =
    stats.totalQuestions > 0
      ? Math.round((stats.acceptedQuestions / stats.totalQuestions) * 100)
      : 0;

  return (
    <div className="p-6 md:p-10 space-y-8 max-w-6xl mx-auto">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-muted-foreground">Overview of assessment generation and review metrics.</p>
        </div>
        <Button asChild size="lg" className="shadow-sm">
          <Link href="/new" className="flex items-center gap-2">
            <PlusCircle className="h-4 w-4" />
            New Assessment
          </Link>
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Assessments</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalAssessments}</div>
            <p className="text-xs text-muted-foreground mt-1">
              <span className="font-medium text-foreground">{stats.curriculumCount}</span> Curriculum,{" "}
              <span className="font-medium text-foreground">{stats.jdCount}</span> Job Role
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Questions</CardTitle>
            <ListChecks className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalQuestions}</div>
            <p className="text-xs text-muted-foreground mt-1">Generated across all assessments</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Acceptance Rate</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{acceptanceRate}%</div>
            <p className="text-xs text-muted-foreground mt-1">
              {stats.acceptedQuestions} accepted / {stats.rejectedQuestions} rejected
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Review</CardTitle>
            <CheckCircle2 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.pendingQuestions}</div>
            <p className="text-xs text-muted-foreground mt-1">Questions requiring your action</p>
          </CardContent>
        </Card>
      </div>

      <div className="space-y-4">
        <h2 className="text-xl font-semibold tracking-tight">Recent Assessments</h2>
        {stats.recentAssessments.length === 0 ? (
          <Card className="flex flex-col items-center justify-center p-12 border-dashed">
            <FileText className="h-10 w-10 text-muted-foreground mb-4 opacity-50" />
            <h3 className="text-lg font-medium mb-1">No assessments yet</h3>
            <p className="text-muted-foreground mb-4">Generate your first assessment to see it here.</p>
            <Button asChild variant="outline">
              <Link href="/new">Create Assessment</Link>
            </Button>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {stats.recentAssessments.map((assessment) => (
              <Card key={assessment.id} className="hover:border-primary/50 transition-colors">
                <CardHeader className="pb-3">
                  <div className="flex justify-between items-start gap-2">
                    <CardTitle className="text-base line-clamp-1" title={assessment.title}>
                      {assessment.title}
                    </CardTitle>
                    <Badge
                      variant={
                        assessment.status === "ready"
                          ? "default"
                          : assessment.status === "generating"
                            ? "secondary"
                            : "outline"
                      }
                      className="capitalize whitespace-nowrap"
                    >
                      {assessment.status}
                    </Badge>
                  </div>
                  <CardDescription>{format(new Date(assessment.createdAt), "MMM d, yyyy")}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-2 mb-4">
                    <Badge variant="outline" className="uppercase text-[10px] tracking-wider font-semibold">
                      {assessment.mode === "jd" ? "Job Description" : "Curriculum"}
                    </Badge>
                    <span className="text-xs text-muted-foreground border-l border-border pl-2 capitalize">
                      {assessment.difficulty || "Mixed"}
                    </span>
                  </div>
                  <Button asChild variant="secondary" className="w-full">
                    <Link href={`/assessments/${assessment.id}`}>View Details</Link>
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
