import { useParams, Link } from "wouter";
import { useExportAssessment } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, Download, FileJson } from "lucide-react";

export default function ExportAssessment() {
  const { id } = useParams<{ id: string }>();
  const assessmentId = parseInt(id || "0", 10);
  
  const { data, isLoading, error } = useExportAssessment(assessmentId, {
    query: { enabled: !!assessmentId }
  });

  const handleDownload = () => {
    if (!data) return;
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `assessment-${assessmentId}-export.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  if (isLoading) {
    return <div className="p-10"><Skeleton className="h-96 w-full" /></div>;
  }

  if (error || !data) {
    return <div className="p-10">Error loading export data.</div>;
  }

  return (
    <div className="p-6 md:p-10 max-w-5xl mx-auto space-y-6">
      <div className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors w-fit">
        <ArrowLeft className="h-4 w-4" />
        <Link href={`/assessments/${assessmentId}`}>Back to Review</Link>
      </div>

      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <FileJson className="h-6 w-6 text-primary" />
            Export Data
          </h1>
          <p className="text-muted-foreground">Structured JSON representation of the assessment.</p>
        </div>
        <Button onClick={handleDownload} className="gap-2 shadow-sm">
          <Download className="h-4 w-4" />
          Download JSON
        </Button>
      </div>

      <div className="bg-[#1e1e1e] rounded-lg border shadow-sm overflow-hidden flex flex-col h-[70vh]">
        <div className="bg-[#2d2d2d] border-b border-[#404040] px-4 py-2 flex items-center text-xs font-mono text-[#a0a0a0]">
          assessment-{assessmentId}.json
        </div>
        <div className="flex-1 overflow-auto p-4">
          <pre className="font-mono text-sm text-[#d4d4d4] leading-relaxed">
            {JSON.stringify(data, null, 2)}
          </pre>
        </div>
      </div>
    </div>
  );
}
