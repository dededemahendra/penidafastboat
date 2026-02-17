import * as React from "react"

import { cn } from "@/lib/utils"

type SwitchProps = Omit<React.ComponentProps<"input">, "type">

function Switch({ className, ...props }: SwitchProps) {
  return (
    <label className="inline-flex items-center">
      <input
        type="checkbox"
        className="peer sr-only"
        {...props}
      />
      <span
        className={cn(
          "relative inline-flex h-5 w-9 items-center rounded-full border border-border bg-muted/60 transition-colors",
          "peer-checked:bg-primary peer-checked:border-primary",
          className
        )}
      >
        <span
          className={cn(
            "absolute left-0.5 top-0.5 h-4 w-4 rounded-full bg-background shadow-sm transition-transform",
            "peer-checked:translate-x-4"
          )}
        />
      </span>
    </label>
  )
}

export { Switch }
