import { Link } from "wouter";
import { Button } from "@/components/ui/button";

interface GettingStartedStepProps {
  number: number;
  title: string;
  description: string;
  learnMoreLink?: string;
}

function GettingStartedStep({ number, title, description, learnMoreLink }: GettingStartedStepProps) {
  return (
    <div className="p-4 rounded-lg border border-neutral-200 bg-neutral-50">
      <div className="flex items-center mb-2">
        <div className="h-8 w-8 rounded-full bg-primary-100 flex items-center justify-center text-primary-600 font-semibold">
          {number}
        </div>
        <h4 className="ml-2 text-sm font-semibold text-neutral-900">{title}</h4>
      </div>
      <p className="text-sm text-neutral-600">{description}</p>
      {learnMoreLink && (
        <Link href={learnMoreLink}>
          <span className="mt-3 text-sm text-primary-600 hover:text-primary-500 inline-flex items-center cursor-pointer">
            Learn more
            <svg className="ml-1 h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
            </svg>
          </span>
        </Link>
      )}
    </div>
  );
}

interface GettingStartedGuideProps {
  tutorialVideoLink?: string;
}

export function GettingStartedGuide({ tutorialVideoLink }: GettingStartedGuideProps) {
  return (
    <div className="rounded-lg bg-white overflow-hidden shadow">
      <div className="px-6 py-5 border-b border-neutral-200">
        <div className="flex items-center">
          <h3 className="text-lg leading-6 font-medium text-neutral-900">Getting Started Guide</h3>
          <span className="ml-2 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-primary-100 text-primary-800">
            New User
          </span>
        </div>
      </div>
      <div className="px-6 py-5">
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
          <GettingStartedStep
            number={1}
            title="Build Your Question Bank"
            description="Add questions by subject, category, and difficulty level."
            learnMoreLink="/question-bank"
          />
          
          <GettingStartedStep
            number={2}
            title="Set Paper Parameters"
            description="Configure marks distribution, difficulty levels, and timing."
            learnMoreLink="/paper-generator/create"
          />
          
          <GettingStartedStep
            number={3}
            title="Generate Papers"
            description="Create exam papers with automatic answer keys."
            learnMoreLink="/paper-generator"
          />
          
          <GettingStartedStep
            number={4}
            title="Export & Share"
            description="Download papers as PDF or share them with reviewers."
            learnMoreLink="/templates"
          />
        </div>
        
        {tutorialVideoLink && (
          <div className="mt-6 flex justify-center">
            <Button
              variant="default"
              onClick={() => window.open(tutorialVideoLink, '_blank')}
            >
              Watch tutorial video
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
