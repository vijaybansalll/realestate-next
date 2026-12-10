"use client";

import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

interface FormProgressStepsProps {
  steps: string[];
  currentStep: number;
  isCompleted?: boolean;
  className?: string;
}

export function FormProgressSteps({
  steps,
  currentStep,
  isCompleted = false,
  className,
}: FormProgressStepsProps) {
  const effectiveStep = isCompleted ? steps.length + 1 : currentStep;

  return (
    <div
      aria-label="Form progress"
      className={cn("py-2", className)}
    >
      <div
        className={cn(
          "grid gap-2",
          steps.length <= 2 ? "grid-cols-2" : "grid-cols-3"
        )}
      >
        {steps.map((label, idx) => {
          const stepNumber = idx + 1;
          const done = effectiveStep > stepNumber;
          const active = effectiveStep === stepNumber;
          return (
            <div key={label} className="flex flex-col gap-1.5">
              <div className="flex items-center gap-1.5">
                <span
                  className={cn(
                    "flex size-5 shrink-0 items-center justify-center rounded-full text-[10px] font-medium transition-colors",
                    done
                      ? "bg-accent text-accent-foreground"
                      : active
                        ? "bg-primary text-primary-foreground"
                        : "bg-secondary text-muted-foreground"
                  )}
                >
                  {done ? <Check className="size-3" /> : stepNumber}
                </span>
                <span
                  className={cn(
                    "truncate text-[11px] font-medium",
                    done || active ? "text-foreground" : "text-muted-foreground"
                  )}
                >
                  {label}
                </span>
              </div>
              <div className="h-0.5 w-full overflow-hidden bg-border">
                <div
                  className={cn(
                    "h-full transition-all duration-300",
                    done
                      ? "w-full bg-accent"
                      : active
                        ? "w-1/2 bg-foreground"
                        : "w-0 bg-transparent"
                  )}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
