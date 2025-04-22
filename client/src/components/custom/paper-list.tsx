import { PAPER_STATUS, PAPER_STATUS_COLORS, PAPER_STATUS_LABELS } from "@/lib/constants";
import { Badge } from "@/components/ui/badge";
import { formatDistanceToNow } from "date-fns";
import { ChevronRight, FileText } from "lucide-react";
import { Link } from "wouter";

interface Paper {
  id: number;
  title: string;
  totalMarks: number;
  duration: number;
  status: string;
  createdAt: string;
  subjectName?: string;
}

interface PaperListProps {
  papers: Paper[];
  isLoading?: boolean;
  viewAllLink?: string;
}

export function PaperList({ papers, isLoading, viewAllLink }: PaperListProps) {
  if (isLoading) {
    return (
      <div className="flex justify-center py-8">
        <div className="animate-pulse space-y-4 w-full">
          {[1, 2, 3].map((i) => (
            <div key={i} className="flex space-x-4 border border-neutral-200 p-4 rounded-md">
              <div className="h-12 w-12 rounded-full bg-neutral-200"></div>
              <div className="flex-1 space-y-2">
                <div className="h-4 bg-neutral-200 rounded w-3/4"></div>
                <div className="h-4 bg-neutral-200 rounded w-1/2"></div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (papers.length === 0) {
    return (
      <div className="text-center py-8 text-neutral-500">
        No papers found. Create your first question paper to get started!
      </div>
    );
  }

  const getBadgeVariant = (status: string) => {
    const color = PAPER_STATUS_COLORS[status as keyof typeof PAPER_STATUS_COLORS];
    switch (color) {
      case 'green': return 'default'; // Using default for success
      case 'red': return 'destructive';
      case 'blue': return 'secondary';
      default: return 'outline';
    }
  };

  return (
    <ul className="divide-y divide-neutral-200">
      {papers.map((paper) => (
        <li key={paper.id}>
          <Link href={`/paper-generator/${paper.id}`}>
            <div className="block hover:bg-neutral-50 cursor-pointer">
              <div className="px-6 py-4 flex items-center">
                <div className="min-w-0 flex-1 flex items-center">
                  <div className="flex-shrink-0">
                    <div className="h-12 w-12 flex items-center justify-center rounded-full bg-primary-100 text-primary-700">
                      <FileText className="h-6 w-6" />
                    </div>
                  </div>
                  <div className="min-w-0 flex-1 px-4">
                    <div>
                      <p className="text-sm font-medium text-primary-600 truncate">{paper.title}</p>
                      <p className="mt-1 flex items-center text-sm text-neutral-500">
                        <span className="truncate">
                          {paper.totalMarks} marks • {paper.duration} minutes
                          {paper.subjectName ? ` • ${paper.subjectName}` : ''}
                          {' • '}
                          {formatDistanceToNow(new Date(paper.createdAt), { addSuffix: true })}
                        </span>
                      </p>
                    </div>
                  </div>
                </div>
                <div className="ml-6 flex-shrink-0 flex items-center space-x-4">
                  <Badge variant={getBadgeVariant(paper.status)}>
                    {PAPER_STATUS_LABELS[paper.status as keyof typeof PAPER_STATUS_LABELS]}
                  </Badge>
                  <ChevronRight className="h-5 w-5 text-neutral-400" />
                </div>
              </div>
            </div>
          </Link>
        </li>
      ))}

      {viewAllLink && (
        <div className="bg-neutral-50 px-6 py-3 flex justify-center">
          <Link href={viewAllLink}>
            <div className="inline-flex items-center px-4 py-2 border border-neutral-300 text-sm leading-5 font-medium rounded-md text-neutral-700 bg-white hover:text-neutral-500 focus:outline-none focus:shadow-outline-blue focus:border-blue-300 active:text-neutral-800 active:bg-neutral-50 transition duration-150 ease-in-out cursor-pointer">
              View all papers
            </div>
          </Link>
        </div>
      )}
    </ul>
  );
}
