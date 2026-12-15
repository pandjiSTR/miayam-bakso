import type { ComponentProps } from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

export const buttonVariants = cva(
  'inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-lg px-5 py-3 text-base font-bold disabled:cursor-not-allowed disabled:opacity-55 motion-safe:transition-colors [&_svg]:size-5',
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground hover:bg-primary/90',
        ghost: 'text-primary hover:bg-accent',
      },
    },
    defaultVariants: { variant: 'default' },
  },
)

export function Button({ className, type = 'button', variant, ...props }: ComponentProps<'button'> & VariantProps<typeof buttonVariants>) {
  return (
    <button
      data-slot="button"
      type={type}
      className={cn(buttonVariants({ variant }), className)}
      {...props}
    />
  )
}
