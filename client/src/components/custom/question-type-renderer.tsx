import {
  DIFFICULTY_LABELS, 
  DIFFICULTY_LEVELS, 
  QUESTION_TYPE_LABELS, 
  QUESTION_TYPES
} from "@/lib/constants";
import { Badge } from "../ui/badge";

interface QuestionTypeRendererProps {
  question: any;
  showMetadata?: boolean;
  showSolution?: boolean;
}

export function QuestionTypeRenderer({ 
  question, 
  showMetadata = false,
  showSolution = false 
}: QuestionTypeRendererProps) {
  const renderMCQSingle = () => {
    const choices = question.options.choices || [];
    return (
      <div className="space-y-2 mt-2">
        {choices.map((choice: any, index: number) => (
          <div 
            key={choice.id || index} 
            className={`flex items-center p-2 rounded-md ${choice.isCorrect && showSolution ? 'bg-green-50 border border-green-200' : ''}`}
          >
            <div className="w-8 h-8 rounded-full bg-neutral-100 flex items-center justify-center text-neutral-700 font-medium mr-3">
              {String.fromCharCode(65 + index)}
            </div>
            <div className="flex-1">{choice.text}</div>
            {choice.isCorrect && showSolution && (
              <Badge variant="success" className="ml-2">Correct</Badge>
            )}
          </div>
        ))}
      </div>
    );
  };

  const renderMCQMultiple = () => {
    const choices = question.options.choices || [];
    return (
      <div className="space-y-2 mt-2">
        <div className="mb-2 text-xs text-neutral-500 font-medium">
          (Multiple correct options)
        </div>
        {choices.map((choice: any, index: number) => (
          <div 
            key={choice.id || index} 
            className={`flex items-center p-2 rounded-md ${choice.isCorrect && showSolution ? 'bg-green-50 border border-green-200' : ''}`}
          >
            <div className="w-8 h-8 rounded-full bg-neutral-100 flex items-center justify-center text-neutral-700 font-medium mr-3">
              {String.fromCharCode(65 + index)}
            </div>
            <div className="flex-1">{choice.text}</div>
            {choice.isCorrect && showSolution && (
              <Badge variant="success" className="ml-2">Correct</Badge>
            )}
          </div>
        ))}
      </div>
    );
  };

  const renderShortAnswer = () => {
    const correctAnswer = question.options.correctAnswers?.[0] || "";
    return (
      <div className="space-y-2 mt-2">
        <div className="p-2 border border-dashed border-neutral-300 bg-neutral-50 rounded-md h-20 flex items-center justify-center text-neutral-400">
          Short answer space
        </div>
        {showSolution && correctAnswer && (
          <div className="mt-4">
            <div className="font-medium text-sm mb-1">Correct Answer:</div>
            <div className="p-2 bg-green-50 border border-green-200 rounded-md">
              {correctAnswer}
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderLongAnswer = () => {
    const correctAnswer = question.options.correctAnswers?.[0] || "";
    return (
      <div className="space-y-2 mt-2">
        <div className="p-2 border border-dashed border-neutral-300 bg-neutral-50 rounded-md h-32 flex items-center justify-center text-neutral-400">
          Long answer space
        </div>
        {showSolution && correctAnswer && (
          <div className="mt-4">
            <div className="font-medium text-sm mb-1">Correct Answer:</div>
            <div className="p-2 bg-green-50 border border-green-200 rounded-md">
              {correctAnswer}
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderAssertionReason = () => {
    const correctAnswer = question.options.correctAnswers?.[0] || "";
    return (
      <div className="space-y-2 mt-2">
        <div className="p-2 border-l-4 border-blue-400 bg-blue-50 rounded-md mb-2">
          <div className="font-medium">Assertion & Reason type question</div>
          <div className="text-xs text-neutral-500 mt-1">
            Choose the correct option based on the assertion and reason statements.
          </div>
        </div>
        {showSolution && correctAnswer && (
          <div className="mt-4">
            <div className="font-medium text-sm mb-1">Correct Answer:</div>
            <div className="p-2 bg-green-50 border border-green-200 rounded-md">
              {correctAnswer}
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderMatchFollowing = () => {
    const matchItems = question.options.matchItems || [];
    return (
      <div className="space-y-2 mt-2">
        <div className="grid grid-cols-2 gap-4">
          <div className="text-center font-medium text-sm pb-2 border-b border-neutral-200">Column A</div>
          <div className="text-center font-medium text-sm pb-2 border-b border-neutral-200">Column B</div>
          
          {matchItems.map((item: any, index: number) => (
            <React.Fragment key={index}>
              <div className="p-2 bg-neutral-50 border border-neutral-200 rounded-md">
                {index + 1}. {item.left}
              </div>
              <div className="p-2 bg-neutral-50 border border-neutral-200 rounded-md">
                {String.fromCharCode(65 + index)}. {item.right}
              </div>
            </React.Fragment>
          ))}
        </div>
        
        {showSolution && matchItems.length > 0 && (
          <div className="mt-4">
            <div className="font-medium text-sm mb-1">Correct Matches:</div>
            <div className="p-2 bg-green-50 border border-green-200 rounded-md flex flex-wrap gap-2">
              {matchItems.map((_, index: number) => (
                <Badge key={index} variant="outline" className="bg-white">
                  {index + 1} → {String.fromCharCode(65 + index)}
                </Badge>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderFillBlanks = () => {
    const correctAnswer = question.options.correctAnswers?.[0] || "";
    return (
      <div className="space-y-2 mt-2">
        <div className="p-2 border border-dashed border-neutral-300 bg-neutral-50 rounded-md h-20 flex items-center justify-center text-neutral-400">
          Fill in the blanks
        </div>
        {showSolution && correctAnswer && (
          <div className="mt-4">
            <div className="font-medium text-sm mb-1">Correct Answer:</div>
            <div className="p-2 bg-green-50 border border-green-200 rounded-md">
              {correctAnswer}
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderSolution = () => {
    const solution = question.options.solution;
    if (!solution || !showSolution) return null;
    
    return (
      <div className="mt-6 border-t border-neutral-200 pt-4">
        <div className="font-medium mb-2">Solution:</div>
        <div className="p-3 bg-neutral-50 border border-neutral-200 rounded-md">
          {solution}
        </div>
      </div>
    );
  };

  const renderContent = () => {
    switch (question.type) {
      case QUESTION_TYPES.MCQ_SINGLE:
        return renderMCQSingle();
      case QUESTION_TYPES.MCQ_MULTIPLE:
        return renderMCQMultiple();
      case QUESTION_TYPES.SHORT_ANSWER:
        return renderShortAnswer();
      case QUESTION_TYPES.LONG_ANSWER:
        return renderLongAnswer();
      case QUESTION_TYPES.ASSERTION_REASON:
        return renderAssertionReason();
      case QUESTION_TYPES.MATCH_FOLLOWING:
        return renderMatchFollowing();
      case QUESTION_TYPES.FILL_BLANKS:
        return renderFillBlanks();
      default:
        return <div className="text-neutral-500">Unknown question type</div>;
    }
  };

  return (
    <div className="question-renderer">
      {showMetadata && (
        <div className="flex flex-wrap gap-2 mb-2">
          <Badge variant="outline">
            {QUESTION_TYPE_LABELS[question.type as keyof typeof QUESTION_TYPE_LABELS]}
          </Badge>
          <Badge variant={
            question.difficulty === DIFFICULTY_LEVELS.EASY 
              ? "success" 
              : question.difficulty === DIFFICULTY_LEVELS.MEDIUM 
                ? "warning" 
                : "destructive"
          }>
            {DIFFICULTY_LABELS[question.difficulty as keyof typeof DIFFICULTY_LABELS]}
          </Badge>
          <Badge variant="outline" className="bg-white">
            {question.marks} {question.marks === 1 ? "mark" : "marks"}
          </Badge>
        </div>
      )}
      
      <div className="question-content" dangerouslySetInnerHTML={{ __html: question.content }} />
      
      {renderContent()}
      {renderSolution()}
    </div>
  );
}
