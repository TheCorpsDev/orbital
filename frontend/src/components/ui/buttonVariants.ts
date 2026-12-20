import { cva } from 'class-variance-authority'

/** Varianti dei bottoni del design A Cristallo (classi `.btn` in styles/glass.css). */
export const buttonVariants = cva('btn', {
  variants: {
    variant: {
      primary: 'btn-p',
      secondary: '',
      ok: 'btn-ok',
      danger: 'btn-danger',
      dangerSoft: 'btn-d',
      ghost: 'btn-q',
      inverse: 'btn-inv',
    },
    size: {
      lg: 'btn-lg',
      md: '',
      sm: 'btn-sm',
      xs: 'btn-sm',
    },
  },
  defaultVariants: { variant: 'secondary', size: 'md' },
})
