import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

// cn("p-2", condition && "bg-red-500")
export function cn(...inputs) {
  return twMerge(clsx(inputs))
}
