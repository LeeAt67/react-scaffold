import { forwardRef, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { cn } from '@yes/shared'

interface WelcomeClassNames {
  root?: string
  heading?: string
}

export interface WelcomeProps {
  className?: string
  classNames?: WelcomeClassNames
}

/**
 * Chat 欢迎组件 — 根据时段显示问候语。
 */
const Welcome = forwardRef<HTMLDivElement, WelcomeProps>(
  ({ className, classNames }, ref) => {
    const { t } = useTranslation()

    const greeting = useMemo(() => {
      const hour = new Date().getHours()
      if (hour < 12) return t('welcome.morning')
      if (hour < 18) return t('welcome.afternoon')
      return t('welcome.evening')
    }, [t])

    return (
      <div
        ref={ref}
        className={cn('mb-8 text-center', classNames?.root, className)}
      >
        <h1 className={cn('text-2xl font-semibold tracking-tight', classNames?.heading)}>
          {t('welcome.greeting', { greeting })}
        </h1>
      </div>
    )
  },
)

Welcome.displayName = 'Welcome'
export default Welcome
