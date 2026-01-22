"use client"

import { useToast } from "@/hooks/use-toast"
import {
  Toast,
  ToastProvider,
  ToastTitle,
  ToastViewport,
} from "@/app/components/ui/toast"

export function Toaster() {
  const { toasts } = useToast()

  return (
    <ToastProvider>
      {toasts.map(function ({ id, title, description, action, ...props }) {
        return (
          <Toast key={id} {...props}>
            {/* 
              Requirement: Render ONLY ONE LINE OF TEXT
              Requirement: The text must come directly from the toast message
              Requirement: Do NOT render description, icons, actions, or close button
            */}
            <div className="flex w-full items-center justify-between">
                {title && <ToastTitle>{title}</ToastTitle>}
            </div>
            {/* Excluded: description, action, close */}
          </Toast>
        )
      })}
      <ToastViewport />
    </ToastProvider>
  )
}
