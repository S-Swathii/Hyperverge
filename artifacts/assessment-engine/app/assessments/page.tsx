"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { format } from "date-fns";
import { BrainCircuit, PlusCircle, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useState } from "react";

export default function AssessmentsList() {
  const { data: assessments, isLoading, error } = useQuery({
    queryKey: ["assessments"],
    queryFn: api.listAssessments,
  });
  const [search, setSearch] = useState("");

  if (isLoading) {
    return (
      <div className="p-6 md:p-10 space-y-6 max-w-6xl mx-auto">
        <div className="flex justify-between items-center">
          <h1 className="text-2xl font-bold tracking-tight">Assessments</h1>
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Card key={i} className="animate-pulse">
              <CardHeader className="pb-2">
                <div className="h-5 bg-muted rounded w-2/3 mb-2"></div>
                <div className="h-4 bg-muted rounded w-1/3"></div>
              </CardHeader>
              <CardContent>
                <div className="h-8 bg-muted rounded w-full mt-4"></div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (error || !assessments) {
    return (
      <div className="p-6 md:p-10 flex flex-col items-center justify-center min-h-[50vh]">
        <div className="text-destructive mb-4">
          <BrainCircuit className="h-12 w-12" />
        </div>
        <h2 className="text-xl font-bold mb-2">Failed to load assessments</h2>
        <p className="text-muted-foreground">Please check your connection and try again.</p>
      </div>
    );
  }

  const filtered = assessments.filter(
    (a) =>
      a.title.toLowerCase().includes(search.toLowerCase()) ||
      a.mode.toLowerCase().includes(search.toLowerCase()) ||
      (a.difficulty && a.difficulty.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className="p-6 md:p-10 space-y-8 max-w-6xl mx-auto">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Assessments</h1>
          <p className="text-muted-foreground">Manage and review your generated assessments.</p>
        </div>
        <Button asChild size="lg" className="shadow-sm">
          <Link href="/new" className="flex items-center gap-2">
            <PlusCircle className="h-4 w-4" />
            New Assessment
          </Link>
        </Button>
      </div>

      <div className="flex items-center space-x-2 max-w-sm">
        <div className="relative flex-1">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search assessments..."
            className="pl-8"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <Card className="flex flex-col items-center justify-center p-12 border-dashed">
          <h3 className="text-lg font-medium mb-1">No assessments found</h3>
          <p className="text-muted-foreground">Try adjusting your search or create a new assessment.</p>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((assessment) => (
            <Card key={assessment.id} className="hover:border-primary/50 transition-colors flex flex-col">
              <CardHeader className="pb-3 flex-1">
                <div className="flex justify-between items-start gap-2">
                  <CardTitle className="text-base leading-tight" title={assessment.title}>
                    {assessment.title}
                  </CardTitle>
                  <Badge
                    variant={
                      assessment.status === "ready"
                        ? "default"
                        : assessment.status === "generating"
                          ? "secondary"
                          : assessment.status === "error"
                            ? "destructive"
                            : "outline"
                    }
                    className="capitalize whitespace-nowrap"
                  >
                    {assessment.status}
                  </Badge>
                </div>
                <CardDescription className="flex items-center gap-2 mt-1">
                  <span>{format(new Date(assessment.createdAt), "MMM d, yyyy")}</span>
                </CardDescription>
                <div className="flex flex-wrap items-center gap-2 mt-4 pt-2">
                  <Badge variant="outline" className="uppercase text-[10px] tracking-wider font-semibold">
                    {assessment.mode === "jd" ? "Job Description" : "Curriculum"}
                  </Badge>
                  <Badge variant="outline" className="capitalize text-[10px]">
                    {assessment.difficulty || "Mixed"}
                  </Badge>
                  {assessment.targetQuestionCount && (
                    <span className="text-xs text-muted-foreground">{assessment.targetQuestionCount} Qs</span>
                  )}
                </div>
              </CardHeader>
              <CardContent className="pt-0">
                <Button asChild variant="secondary" className="w-full">
                  <Link href={`/assessments/${assessment.id}`}>Open Assessment</Link>
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
