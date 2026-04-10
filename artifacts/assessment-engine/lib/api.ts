export type Assessment = {
  id: number;
  mode: string;
  title: string;
  inputText: string | null;
  difficulty: string;
  targetQuestionCount: number;
  status: string;
  skillCoverage: Record<string, number> | null;
  extractedSkills: string[] | null;
  createdAt: string;
  updatedAt: string;
};

export type Question = {
  id: number;
  assessmentId: number;
  questionText: string;
  questionType: string;
  difficulty: string;
  skill: string;
  options: string[] | null;
  correctAnswer: string | null;
  explanation: string | null;
  reviewStatus: string;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
};

export type AssessmentWithQuestions = Assessment & { questions: Question[] };

export type AssessmentStats = {
  totalAssessments: number;
  curriculumCount: number;
  jdCount: number;
  totalQuestions: number;
  acceptedQuestions: number;
  rejectedQuestions: number;
  pendingQuestions: number;
  recentAssessments: Assessment[];
};

export type ExportData = {
  assessment: Assessment;
  questions: Question[];
  skillCoverage: Record<string, number>;
  difficultyDistribution: Record<string, number>;
  typeDistribution: Record<string, number>;
  totalAccepted: number;
  totalRejected: number;
  totalPending: number;
};

async function apiFetch<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: "Request failed" }));
    throw new Error(err.error ?? "Request failed");
  }
  if (res.status === 204) return undefined as T;
  return res.json();
}

export const api = {
  getStats: () => apiFetch<AssessmentStats>("/api/assessments/stats"),

  listAssessments: () => apiFetch<Assessment[]>("/api/assessments"),

  getAssessment: (id: number) =>
    apiFetch<AssessmentWithQuestions>(`/api/assessments/${id}`),

  createAssessment: (data: {
    mode: string;
    title: string;
    difficulty?: string;
    targetQuestionCount?: number;
  }) =>
    apiFetch<Assessment>("/api/assessments", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  generateQuestions: (id: number) =>
    apiFetch<AssessmentWithQuestions>(`/api/assessments/${id}/generate`, {
      method: "POST",
    }),

  deleteAssessment: (id: number) =>
    apiFetch<void>(`/api/assessments/${id}`, { method: "DELETE" }),

  exportAssessment: (id: number) =>
    apiFetch<ExportData>(`/api/assessments/${id}/export`),

  updateQuestion: (
    id: number,
    data: Partial<{
      questionText: string;
      options: string[];
      correctAnswer: string;
      explanation: string;
      difficulty: string;
      reviewStatus: string;
    }>
  ) =>
    apiFetch<Question>(`/api/questions/${id}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),

  deleteQuestion: (id: number) =>
    apiFetch<void>(`/api/questions/${id}`, { method: "DELETE" }),
};
